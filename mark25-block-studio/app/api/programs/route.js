import { withAuth } from '../../../lib/withAuth.js';
import { parseJsonBody, jsonError } from '../../../lib/apiResponse.js';
import { findOne, insert, update } from '../../../lib/db.js';

export const GET = withAuth(async (request) => {
  const { role, schoolCode, id } = request.user;
  
  let studentId = id;
  if (role === 'schoolAdmin') {
    const url = new URL(request.url);
    studentId = url.searchParams.get('studentId');
    if (!studentId) {
      return jsonError('studentId query parameter required for schoolAdmin', 400);
    }
  }

  const program = await findOne('programs', (p) => p.schoolCode === schoolCode && p.studentId === studentId);

  if (!program) {
    return Response.json(null);
  }

  return Response.json({ xml: program.xml, lastSavedAt: program.lastSavedAt });
}, { allowedRoles: ['student', 'schoolAdmin'] });

export const POST = withAuth(async (request) => {
  const { schoolCode, id: studentId } = request.user;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const { xml } = body;
  if (typeof xml !== 'string') {
    return jsonError('Invalid or missing xml field.', 400);
  }

  const lastSavedAt = new Date().toISOString();

  const existing = await findOne('programs', (p) => p.schoolCode === schoolCode && p.studentId === studentId);

  if (existing) {
    await update('programs', (p) => p.schoolCode === schoolCode && p.studentId === studentId, {
      xml,
      lastSavedAt,
    });
  } else {
    await insert('programs', {
      schoolCode,
      studentId,
      xml,
      lastSavedAt,
    });
  }

  return Response.json({ success: true, lastSavedAt });
}, { allowedRoles: ['student'] });
