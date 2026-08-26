/**
 * Mark-25 Block Studio — school-admin student roster API (Phase 3).
 *
 * DOCUMENTATION.md Section 3.2 + Section 6: school admins see their school's
 * student roster. The URL schoolCode is compared against the JWT's schoolCode;
 * queries always use request.user.schoolCode from the verified token, never the
 * URL alone — so editing the path cannot expose another school's data.
 *
 * Online status, activity, runs, and program columns are stubbed until later phases.
 */

import { findScoped } from '../../../../../lib/db.js';
import { withAuth } from '../../../../../lib/withAuth.js';
import { jsonError } from '../../../../../lib/apiResponse.js';

export const GET = withAuth(async (request, { params }) => {
  const urlSchoolCode =
    typeof params.schoolCode === 'string' ? params.schoolCode.trim() : '';

  if (!urlSchoolCode) {
    return jsonError('schoolCode path parameter is required.', 400);
  }

  if (urlSchoolCode !== request.user.schoolCode) {
    return jsonError('Access denied for this school.', 403);
  }

  const tokenSchoolCode = request.user.schoolCode;
  const students = await findScoped('students', tokenSchoolCode);
  
  const allCalibrationLogs = await findScoped('calibrationLog', tokenSchoolCode);
  const allRunLogs = await findScoped('runLogs', tokenSchoolCode);
  const allPrograms = await findScoped('programs', tokenSchoolCode);

  const { isOnline } = await import('../../../../../lib/sessionTracker.js');

  const roster = students.map((student) => {
    const row = /** @type {{
      name?: string;
      studentId?: string;
      loginCount?: number;
      lastLogin?: string | null;
    }} */ (student);

    const sId = row.studentId ?? '';
    const activityCount = allCalibrationLogs.filter(c => c.studentId === sId).length;
    const runsCount = allRunLogs.filter(r => r.studentId === sId).length;
    const hasProgram = allPrograms.some(p => p.studentId === sId);
    
    return {
      name: row.name ?? '',
      studentId: sId,
      status: isOnline(tokenSchoolCode, sId) ? 'Online' : 'Offline',
      loginCount: typeof row.loginCount === 'number' ? row.loginCount : 0,
      lastLogin: row.lastLogin ?? null,
      activity: activityCount,
      runs: runsCount,
      hasProgram: hasProgram,
    };
  });

  return Response.json(roster);
}, { allowedRoles: ['schoolAdmin'] });
