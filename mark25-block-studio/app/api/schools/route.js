/**
 * Mark-25 Block Studio — school management API (Phase 3).
 *
 * DOCUMENTATION.md Section 3.1: super-admin creates schools, each with a unique
 * School Code and a first school-admin account handed off to that school's teacher.
 *
 * School Code generation: 4 random uppercase A–Z letters + current 4-digit year
 * (e.g. `XKMP2026`). Regenerated on collision against existing `schools.code` values.
 */

import crypto from 'crypto';
import { readCollection, insert } from '../../../lib/db.js';
import { hashPassword } from '../../../lib/auth.js';
import { withAuth } from '../../../lib/withAuth.js';
import { jsonError, parseJsonBody } from '../../../lib/apiResponse.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * @param {Set<string>} existingCodes
 * @returns {string}
 */
function generateSchoolCode(existingCodes) {
  const year = String(new Date().getFullYear());

  for (let attempt = 0; attempt < 100; attempt++) {
    const bytes = crypto.randomBytes(4);
    let prefix = '';
    for (let i = 0; i < 4; i++) {
      prefix += LETTERS[bytes[i] % 26];
    }
    const code = `${prefix}${year}`;
    if (!existingCodes.has(code)) {
      return code;
    }
  }

  throw new Error('Unable to generate a unique school code.');
}

export const GET = withAuth(async () => {
  const [schools, students] = await Promise.all([
    readCollection('schools'),
    readCollection('students'),
  ]);

  /** @type {Record<string, number>} */
  const countsBySchool = {};
  for (const student of students) {
    if (student && typeof student === 'object' && typeof student.schoolCode === 'string') {
      countsBySchool[student.schoolCode] = (countsBySchool[student.schoolCode] ?? 0) + 1;
    }
  }

  const result = schools.map((school) => {
    const row = /** @type {{ code?: string; name?: string; creationDate?: string }} */ (school);
    return {
      code: row.code,
      name: row.name,
      creationDate: row.creationDate,
      studentCount: countsBySchool[row.code ?? ''] ?? 0,
    };
  });

  return Response.json(result);
}, { allowedRoles: ['superAdmin'] });

export const POST = withAuth(async (request) => {
  const body = await parseJsonBody(request);
  if (body instanceof Response) {
    return body;
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const adminId = typeof body.adminId === 'string' ? body.adminId.trim() : '';
  const adminPassword = typeof body.adminPassword === 'string' ? body.adminPassword : '';

  if (!name) {
    return jsonError('School name is required.', 400);
  }
  if (!adminId) {
    return jsonError('adminId is required.', 400);
  }
  if (!adminPassword) {
    return jsonError('adminPassword is required.', 400);
  }

  const schools = await readCollection('schools');
  const existingCodes = new Set(
    schools
      .map((s) => /** @type {{ code?: string }} */ (s).code)
      .filter((code) => typeof code === 'string'),
  );

  const code = generateSchoolCode(existingCodes);
  const creationDate = new Date().toISOString();
  const passwordHash = await hashPassword(adminPassword);

  await insert('schools', { code, name, creationDate });
  await insert('schoolAdmins', { schoolCode: code, adminId, passwordHash });

  return Response.json(
    {
      schoolCode: code,
      name,
      creationDate,
      adminId,
      adminPassword,
    },
    { status: 201 },
  );
}, { allowedRoles: ['superAdmin'] });
