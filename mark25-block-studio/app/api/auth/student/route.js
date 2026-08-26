/**
 * Mark-25 Block Studio — student authentication API (Phase 3).
 *
 * DOCUMENTATION.md Section 3.3: students register and sign in with School Code +
 * Student ID + password. Student IDs are unique only within a school — identity
 * is the pair (schoolCode, studentId).
 *
 * Single POST route distinguished by `action`: `"register"` | `"login"`.
 */

import { readCollection, findScoped, insert, update } from '../../../../lib/db.js';
import { hashPassword, verifyPassword, signToken } from '../../../../lib/auth.js';
import { jsonError, parseJsonBody } from '../../../../lib/apiResponse.js';
import { setSession } from '../../../../lib/sessionTracker.js';

/**
 * @param {string} schoolCode
 * @returns {Promise<boolean>}
 */
async function schoolExists(schoolCode) {
  const schools = await readCollection('schools');
  return schools.some(
    (school) => /** @type {{ code?: string }} */ (school).code === schoolCode,
  );
}

/**
 * @param {Record<string, unknown>} body
 * @returns {Response | { schoolCode: string; studentId: string; password: string; name?: string }}
 */
function parseStudentCredentials(body) {
  const schoolCode = typeof body.schoolCode === 'string' ? body.schoolCode.trim() : '';
  const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const name = typeof body.name === 'string' ? body.name.trim() : undefined;

  if (!schoolCode || !studentId || !password) {
    return jsonError('schoolCode, studentId, and password are required.', 400);
  }

  return { schoolCode, studentId, password, name };
}

async function handleRegister(body) {
  const parsed = parseStudentCredentials(body);
  if (parsed instanceof Response) {
    return parsed;
  }

  const { schoolCode, studentId, password, name } = parsed;

  if (!name) {
    return jsonError('name is required for registration.', 400);
  }

  if (!(await schoolExists(schoolCode))) {
    return jsonError('School not found.', 404);
  }

  const existing = await findScoped('students', schoolCode, (record) => {
    return /** @type {{ studentId?: string }} */ (record).studentId === studentId;
  });

  if (existing.length > 0) {
    return jsonError('A student with this ID already exists at this school.', 409);
  }

  const passwordHash = await hashPassword(password);

  await insert('students', {
    schoolCode,
    studentId,
    name,
    passwordHash,
    loginCount: 0,
    lastLogin: null,
  });

  return Response.json({ message: 'Registration successful.' }, { status: 201 });
}

async function handleLogin(body) {
  const parsed = parseStudentCredentials(body);
  if (parsed instanceof Response) {
    return parsed;
  }

  const { schoolCode, studentId, password } = parsed;

  const matches = await findScoped('students', schoolCode, (record) => {
    return /** @type {{ studentId?: string }} */ (record).studentId === studentId;
  });

  const student = matches[0];
  if (!student) {
    return jsonError('Invalid school code or student credentials.', 401);
  }

  const row = /** @type {{ passwordHash?: string; loginCount?: number }} */ (student);
  if (!row.passwordHash || !(await verifyPassword(password, row.passwordHash))) {
    return jsonError('Invalid school code or student credentials.', 401);
  }

  const now = new Date().toISOString();
  const nextLoginCount = (typeof row.loginCount === 'number' ? row.loginCount : 0) + 1;

  await update(
    'students',
    (record) => {
      const r = /** @type {{ schoolCode?: string; studentId?: string }} */ (record);
      return r.schoolCode === schoolCode && r.studentId === studentId;
    },
    { loginCount: nextLoginCount, lastLogin: now },
  );

  const token = signToken({ role: 'student', schoolCode, id: studentId });

  // 12 hours from now
  const expiresAt = Date.now() + 12 * 60 * 60 * 1000;
  setSession(schoolCode, studentId, expiresAt);

  return Response.json({ token });
}

export async function POST(request) {
  const body = await parseJsonBody(request);
  if (body instanceof Response) {
    return body;
  }

  const action = typeof body.action === 'string' ? body.action.trim().toLowerCase() : '';

  if (action === 'register') {
    return handleRegister(body);
  }

  if (action === 'login') {
    return handleLogin(body);
  }

  return jsonError('action must be "register" or "login".', 400);
}
