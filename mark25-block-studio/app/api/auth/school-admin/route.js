/**
 * Mark-25 Block Studio — school-admin authentication API (Phase 3).
 *
 * DOCUMENTATION.md Section 3.2: school admins sign in with School Code + Admin ID +
 * password. Identity is always the pair (schoolCode, adminId) — never look up
 * adminId alone.
 */

import { findScoped } from '../../../../lib/db.js';
import { verifyPassword, signToken } from '../../../../lib/auth.js';
import { jsonError, parseJsonBody } from '../../../../lib/apiResponse.js';

export async function POST(request) {
  const body = await parseJsonBody(request);
  if (body instanceof Response) {
    return body;
  }

  const schoolCode = typeof body.schoolCode === 'string' ? body.schoolCode.trim() : '';
  const adminId = typeof body.adminId === 'string' ? body.adminId.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!schoolCode || !adminId || !password) {
    return jsonError('schoolCode, adminId, and password are required.', 400);
  }

  const matches = await findScoped('schoolAdmins', schoolCode, (record) => {
    return /** @type {{ adminId?: string }} */ (record).adminId === adminId;
  });

  const admin = matches[0];
  if (!admin) {
    return jsonError('Invalid school code or admin credentials.', 401);
  }

  const passwordHash = /** @type {{ passwordHash?: string }} */ (admin).passwordHash;
  if (!passwordHash || !(await verifyPassword(password, passwordHash))) {
    return jsonError('Invalid school code or admin credentials.', 401);
  }

  const token = signToken({ role: 'schoolAdmin', schoolCode, id: adminId });

  return Response.json({ token });
}
