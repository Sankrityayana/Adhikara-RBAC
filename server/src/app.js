import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';

import config from './config/env.js';
import corsOptions from './config/cors.js';
import { defaultLimiter } from './middleware/rateLimiter.js';
import errorHandler from './middleware/errorHandler.js';
import logger from './utils/logger.js';

// Module routes
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import rolesRoutes from './modules/roles/roles.routes.js';
import permissionsRoutes from './modules/permissions/permissions.routes.js';
import tenantsRoutes from './modules/tenants/tenants.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';

/**
 * Express application setup.
 *
 * Middleware stack (order matters):
 *  1. Security headers (Helmet)
 *  2. CORS
 *  3. Compression
 *  4. Body parsers
 *  5. HTTP request logger (Morgan)
 *  6. Rate limiting
 *  7. API routes
 *  8. 404 handler
 *  9. Global error handler
 */
const app = express();

// ---------- Security ----------
app.use(helmet());
app.use(cors(corsOptions));

// ---------- Parsers & Compression ----------
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ---------- HTTP Request Logging ----------
const morganFormat = config.nodeEnv === 'production' ? 'combined' : 'dev';
app.use(
  morgan(morganFormat, {
    stream: { write: (msg) => logger.http(msg.trim()) },
    skip: (_req, res) => config.nodeEnv === 'test' || res.statusCode < 400,
  })
);

// ---------- Rate Limiting ----------
app.use('/api/', defaultLimiter);

// ---------- Trust proxy (for correct IP behind reverse proxy) ----------
app.set('trust proxy', 1);

// ---------- Health Check ----------
app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Adhikara API is running',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
  });
});

// ---------- API Routes ----------
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/roles', rolesRoutes);
app.use('/api/v1/permissions', permissionsRoutes);
app.use('/api/v1/tenants', tenantsRoutes);
app.use('/api/v1/audit', auditRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

// ---------- 404 handler ----------
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
  });
});

// ---------- Global Error Handler (must be last) ----------
app.use(errorHandler);

export default app;
