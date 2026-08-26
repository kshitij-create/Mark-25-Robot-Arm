import { withAuth } from '../../../../lib/withAuth.js';
import { clearSession } from '../../../../lib/sessionTracker.js';

export const POST = withAuth(async (request) => {
  const { role, schoolCode, id } = request.user;
  
  if (role === 'student') {
    clearSession(schoolCode, id);
  }

  return Response.json({ success: true });
});
