/**
 * Mark-25 Block Studio — super-admin authentication API (Phase 3).
 *
 * DOCUMENTATION.md Section 3.1: super-admins sign in with username + password.
 */

import { readCollection } from '../../../../lib/db.js';
import { verifyPassword, signToken } from '../../../../lib/auth.js';
import { jsonError, parseJsonBody } from '../../../../lib/apiResponse.js';

export async function POST(request) {
  const body = await parseJsonBody(request);
  if (body instanceof Response) {
    return body;
  }

  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username || !password) {
    return jsonError('username and password are required.', 400);
  }

  const superAdmins = await readCollection('superAdmins');
  const admin = superAdmins.find(
    (record) => /** @type {{ username?: string }} */ (record).username === username,
  );

  if (!admin) {
    return jsonError('Invalid username or password.', 401);
  }

  const passwordHash = /** @type {{ passwordHash?: string }} */ (admin).passwordHash;
  if (!passwordHash || !(await verifyPassword(password, passwordHash))) {
    return jsonError('Invalid username or password.', 401);
  }

  const token = signToken({ role: 'superAdmin', id: username });

  return Response.json({ token });
}

