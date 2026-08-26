/**
 * Mark-25 Block Studio — authentication core (Phase 2).
 *
 * Implements Section 3 (Account system) and Section 3.4 (Security notes) from
 * DOCUMENTATION.md: bcrypt password hashing, JWT sessions (12 h), and first-boot
 * super-admin provisioning. API routes and UI are Phase 3+.
 *
 * Token payload shape: { role, schoolCode, id }
 *   role       — 'superAdmin' | 'schoolAdmin' | 'student'
 *   schoolCode — null for superAdmin; required for school-scoped roles
 *   id         — super-admin username, school-admin ID, or student ID
 */

import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { readCollection, insert } from './db.js';

const BCRYPT_ROUNDS = 10;
const TOKEN_EXPIRY = '12h';
const DEV_JWT_SECRET = 'mark25-dev-only-jwt-secret-do-not-use-in-production';

/** @type {readonly ['superAdmin', 'schoolAdmin', 'student']} */
export const AUTH_ROLES = Object.freeze(['superAdmin', 'schoolAdmin', 'student']);

let devSecretWarningShown = false;

export class AuthError extends Error {
  /**
   * @param {string} message
   * @param {unknown} [cause]
   */
  constructor(message, cause) {
    super(message);
    this.name = 'AuthError';
    this.cause = cause;
  }
}

/**
 * @returns {string}
 */
function getJwtSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }

  if (!devSecretWarningShown) {
    devSecretWarningShown = true;
    console.warn(
      '[Mark25] WARNING: JWT_SECRET is not set. Using a dev-only default — not safe for production.',
    );
  }

  return DEV_JWT_SECRET;
}

/**
 * @param {string} plaintext
 * @returns {Promise<string>}
 */
export async function hashPassword(plaintext) {
  if (typeof plaintext !== 'string' || !plaintext) {
    throw new AuthError('Password must be a non-empty string.');
  }

  return bcrypt.hash(plaintext, BCRYPT_ROUNDS);
}

/**
 * @param {string} plaintext
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(plaintext, hash) {
  if (typeof plaintext !== 'string' || typeof hash !== 'string') {
    return false;
  }

  return bcrypt.compare(plaintext, hash);
}

/**
 * @param {{ role: 'superAdmin' | 'schoolAdmin' | 'student'; schoolCode?: string | null; id: string }} payload
 * @returns {string}
 */
export function signToken({ role, schoolCode, id }) {
  if (!AUTH_ROLES.includes(role)) {
    throw new AuthError(`Invalid role "${role}".`);
  }

  if (typeof id !== 'string' || !id.trim()) {
    throw new AuthError('Token id must be a non-empty string.');
  }

  if (role === 'superAdmin') {
    if (schoolCode != null && schoolCode !== '') {
      throw new AuthError('superAdmin tokens must not carry a schoolCode.');
    }
  } else if (typeof schoolCode !== 'string' || !schoolCode.trim()) {
    throw new AuthError(`${role} tokens require a non-empty schoolCode.`);
  }

  const tokenPayload = {
    role,
    schoolCode: role === 'superAdmin' ? null : schoolCode,
    id: id.trim(),
  };

  return jwt.sign(tokenPayload, getJwtSecret(), { expiresIn: TOKEN_EXPIRY });
}

/**
 * @param {string} token
 * @returns {{ role: 'superAdmin' | 'schoolAdmin' | 'student'; schoolCode: string | null; id: string }}
 */
export function verifyToken(token) {
  if (typeof token !== 'string' || !token.trim()) {
    throw new AuthError('Token is required.');
  }

  /** @type {jwt.JwtPayload & { role?: string; schoolCode?: string | null; id?: string }} */
  let decoded;
  try {
    decoded = jwt.verify(token.trim(), getJwtSecret());
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new AuthError('Token expired.', err);
    }
    throw new AuthError('Invalid token.', err);
  }

  if (!decoded || typeof decoded !== 'object') {
    throw new AuthError('Invalid token payload.');
  }

  const { role, schoolCode, id } = decoded;

  if (!role || !AUTH_ROLES.includes(/** @type {string} */ (role))) {
    throw new AuthError('Invalid token payload: unknown role.');
  }

  if (typeof id !== 'string' || !id.trim()) {
    throw new AuthError('Invalid token payload: missing id.');
  }

  if (role === 'superAdmin') {
    return { role: 'superAdmin', schoolCode: null, id: id.trim() };
  }

  if (typeof schoolCode !== 'string' || !schoolCode.trim()) {
    throw new AuthError('Invalid token payload: missing schoolCode.');
  }

  return {
    role: /** @type {'schoolAdmin' | 'student'} */ (role),
    schoolCode: schoolCode.trim(),
    id: id.trim(),
  };
}

/**
 * Creates the initial super-admin account when the collection is empty.
 * Idempotent — safe to call on every server startup.
 */
export async function ensureSuperAdminExists() {
  const admins = await readCollection('superAdmins');
  if (admins.length > 0) {
    return;
  }

  const username = 'superadmin';
  const password = crypto.randomBytes(18).toString('base64url');
  const passwordHash = await hashPassword(password);

  await insert('superAdmins', { username, passwordHash });

  console.log('');
  console.log('  ═══════════════════════════════════════════');
  console.log('  FIRST RUN — Super Admin credentials');
  console.log('  (shown once; save these now)');
  console.log('  ───────────────────────────────────────────');
  console.log(`  Username: ${username}`);
  console.log(`  Password: ${password}`);
  console.log('  ═══════════════════════════════════════════');
  console.log('');
}
