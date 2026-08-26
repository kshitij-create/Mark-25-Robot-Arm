import { withAuth } from '../../../lib/withAuth.js';
import { parseJsonBody, jsonError } from '../../../lib/apiResponse.js';
import { insert, findScoped } from '../../../lib/db.js';

/**
 * POST: create a calibration record. Authenticated users may post; student tokens
 * are scoped to their own student id and schoolCode server-side (we ignore any
 * schoolCode/studentId values supplied by the client).
 */
export const POST = withAuth(async (request) => {
  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const rawId = body.effectorId ?? body.effector ?? null;
  const source = typeof body.source === 'string' ? body.source : 'manual';

  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 0 || id > 4) {
    return jsonError('effectorId must be an integer between 0 and 4.', 400);
  }

  const allowedSources = new Set(['block', 'manual', 'hardware']);
  if (!allowedSources.has(source)) {
    return jsonError('Invalid source value.', 400);
  }

  const record = {
    schoolCode: request.user.schoolCode,
    studentId: request.user.id,
    effectorId: id,
    source,
    timestamp: new Date().toISOString(),
  };

  try {
    await insert('calibrationLog', record);
    return new Response(JSON.stringify({ success: true }), { status: 201 });
  } catch (err) {
    return jsonError('Failed to write calibration record.', 500);
  }
}, { allowedRoles: ['student', 'schoolAdmin', 'superAdmin'] });

/**
 * GET: admins can read calibration events scoped to their school. Optionally
 * filter by ?studentId=<id>.
 */
export const GET = withAuth(async (request) => {
  // only school admins and superAdmin may list
  if (!['schoolAdmin', 'superAdmin'].includes(request.user.role)) {
    return jsonError('Access denied.', 403);
  }

  const url = new URL(request.url);
  const studentId = url.searchParams.get('studentId');

  try {
    const rows = await findScoped('calibrationLog', request.user.schoolCode, (rec) => {
      if (!studentId) return true;
      return String(rec.studentId) === String(studentId);
    });

    return Response.json(rows);
  } catch (err) {
    return jsonError('Failed to read calibration records.', 500);
  }
}, { allowedRoles: ['schoolAdmin', 'superAdmin'] });
