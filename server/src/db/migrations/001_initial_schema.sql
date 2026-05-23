-- ============================================================
-- Adhikara — Initial Database Schema
-- Multi-tenant Role-Based Access Control
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- Custom ENUM types
-- ============================================================
DO $$ BEGIN
  CREATE TYPE user_status AS ENUM ('active', 'suspended', 'pending');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================
-- 1. Tenants
-- ============================================================
CREATE TABLE IF NOT EXISTS tenants (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(255)    NOT NULL,
  slug          VARCHAR(100)    NOT NULL UNIQUE,
  domain        VARCHAR(255),
  logo_url      VARCHAR(500),
  plan          VARCHAR(50)     NOT NULL DEFAULT 'free',
  is_active     BOOLEAN         NOT NULL DEFAULT true,
  settings      JSONB           NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tenants_slug ON tenants(slug);

-- ============================================================
-- 2. Users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id             UUID            NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email                 VARCHAR(255)    NOT NULL,
  password_hash         VARCHAR(255)    NOT NULL,
  first_name            VARCHAR(100)    NOT NULL,
  last_name             VARCHAR(100)    NOT NULL,
  avatar_url            VARCHAR(500),
  status                user_status     NOT NULL DEFAULT 'active',
  last_login_at         TIMESTAMPTZ,
  password_changed_at   TIMESTAMPTZ,
  failed_login_attempts INTEGER         NOT NULL DEFAULT 0,
  locked_until          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_users_tenant_email UNIQUE (tenant_id, email)
);

CREATE INDEX IF NOT EXISTS idx_users_tenant_id ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_email      ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status     ON users(status);

-- ============================================================
-- 3. Roles (self-referencing hierarchy)
-- ============================================================
CREATE TABLE IF NOT EXISTS roles (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id       UUID            NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name            VARCHAR(100)    NOT NULL,
  display_name    VARCHAR(255)    NOT NULL,
  description     TEXT,
  parent_role_id  UUID            REFERENCES roles(id) ON DELETE SET NULL,
  is_system       BOOLEAN         NOT NULL DEFAULT false,
  is_default      BOOLEAN         NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_roles_tenant_name UNIQUE (tenant_id, name)
);

CREATE INDEX IF NOT EXISTS idx_roles_tenant_id      ON roles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_roles_parent_role_id  ON roles(parent_role_id);

-- ============================================================
-- 4. Permissions (shared across tenants)
-- ============================================================
CREATE TABLE IF NOT EXISTS permissions (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource    VARCHAR(100)    NOT NULL,
  action      VARCHAR(100)    NOT NULL,
  description TEXT,

  CONSTRAINT uq_permissions_resource_action UNIQUE (resource, action)
);

CREATE INDEX IF NOT EXISTS idx_permissions_resource ON permissions(resource);

-- ============================================================
-- 5. Role ↔ Permission mapping
-- ============================================================
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,

  PRIMARY KEY (role_id, permission_id)
);

CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON role_permissions(permission_id);

-- ============================================================
-- 6. User ↔ Role mapping
-- ============================================================
CREATE TABLE IF NOT EXISTS user_roles (
  user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id     UUID        NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by UUID        REFERENCES users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  PRIMARY KEY (user_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);

-- ============================================================
-- 7. Audit Logs
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id     UUID            NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  actor_id      UUID            REFERENCES users(id) ON DELETE SET NULL,
  action        VARCHAR(100)    NOT NULL,
  resource_type VARCHAR(100)    NOT NULL,
  resource_id   UUID,
  details       JSONB           DEFAULT '{}',
  ip_address    INET,
  user_agent    TEXT,
  status        VARCHAR(50)     NOT NULL DEFAULT 'success',
  created_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created  ON audit_logs(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id        ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action          ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at      ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource        ON audit_logs(resource_type, resource_id);

-- ============================================================
-- 8. Refresh Tokens
-- ============================================================
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(255)    NOT NULL,
  expires_at  TIMESTAMPTZ     NOT NULL,
  revoked     BOOLEAN         NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id    ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);

-- ============================================================
-- 9. Sessions
-- ============================================================
CREATE TABLE IF NOT EXISTS sessions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tenant_id       UUID            NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  ip_address      INET,
  user_agent      TEXT,
  last_active_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id   ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_tenant_id ON sessions(tenant_id);

-- ============================================================
-- Trigger function: auto-update updated_at column
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply the trigger to tables with updated_at
DO $$ BEGIN
  CREATE TRIGGER set_tenants_updated_at
    BEFORE UPDATE ON tenants
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TRIGGER set_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TRIGGER set_roles_updated_at
    BEFORE UPDATE ON roles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
