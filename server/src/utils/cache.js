/**
 * In-memory permission cache with TTL support.
 * Avoids hitting the database on every RBAC check.
 * In a production cluster you would replace this with Redis.
 */
class PermissionCache {
  constructor() {
    /** @type {Map<string, { value: any, expiresAt: number }>} */
    this._store = new Map();
  }

  /**
   * Retrieve a cached value.
   *
   * @param {string} key
   * @returns {any|null} Cached value or null if missing / expired
   */
  get(key) {
    const entry = this._store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this._store.delete(key);
      return null;
    }
    return entry.value;
  }

  /**
   * Store a value with an optional TTL.
   *
   * @param {string} key
   * @param {any}    value
   * @param {number} ttlMs - Time-to-live in milliseconds (default 5 min)
   */
  set(key, value, ttlMs = 300_000) {
    this._store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  /**
   * Delete a single key.
   *
   * @param {string} key
   * @returns {boolean} true if the key existed
   */
  delete(key) {
    return this._store.delete(key);
  }

  /**
   * Invalidate all cache entries for a specific user.
   *
   * @param {string} userId
   */
  invalidateUser(userId) {
    for (const key of this._store.keys()) {
      if (key.includes(userId)) {
        this._store.delete(key);
      }
    }
  }

  /**
   * Invalidate all cache entries for a specific tenant.
   *
   * @param {string} tenantId
   */
  invalidateTenant(tenantId) {
    for (const key of this._store.keys()) {
      if (key.includes(tenantId)) {
        this._store.delete(key);
      }
    }
  }

  /**
   * Purge the entire cache.
   */
  clear() {
    this._store.clear();
  }

  /**
   * Current number of entries (including potentially expired ones).
   * @returns {number}
   */
  get size() {
    return this._store.size;
  }
}

// Export a singleton instance
const permissionCache = new PermissionCache();
export { PermissionCache };
export default permissionCache;
