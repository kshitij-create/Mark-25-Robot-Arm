// /api/runs — log and fetch program-run traces.

import { withAuth } from '../../../lib/withAuth.js';
import { parseJsonBody, jsonError } from '../../../lib/apiResponse.js';
import { insert, findScoped } from '../../../lib/db.js';

export const GET = withAuth(async (request) => {
  const { role, schoolCode, id } = request.user;
  
  if (role !== 'schoolAdmin') {
    return jsonError('Access denied.', 403);
  }

  const url = new URL(request.url);
  const studentId = url.searchParams.get('studentId');

  try {
    const rows = await findScoped('runLogs', schoolCode, (rec) => {
      if (!studentId) return true;
      return String(rec.studentId) === String(studentId);
    });

    // sort by timestamp descending
    rows.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return Response.json(rows);
  } catch (err) {
    return jsonError('Failed to read run records.', 500);
  }
}, { allowedRoles: ['schoolAdmin'] });

export const POST = withAuth(async (request) => {
  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const { steps, completed, stepsExecuted, totalSteps } = body;
  
  if (!Array.isArray(steps)) {
    return jsonError('steps must be an array.', 400);
  }

  const record = {
    schoolCode: request.user.schoolCode,
    studentId: request.user.id,
    timestamp: new Date().toISOString(),
    completed: !!completed,
    stepsExecuted: Number(stepsExecuted) || 0,
    totalSteps: Number(totalSteps) || 0,
    steps: steps // array of { type, params..., elapsedMs }
  };

  try {
    await insert('runLogs', record);
    return new Response(JSON.stringify({ success: true }), { status: 201 });
  } catch (err) {
    return jsonError('Failed to write run record.', 500);
  }
}, { allowedRoles: ['student'] });
