/**
 * Mark-25 Block Studio — API route auth wrapper (Phase 2).
 *
 * Section 3.2 requires every school-admin and student API request to be scoped
 * server-side to the authenticated user's schoolCode — enforced in request
 * handling code, not in the UI. withAuth verifies the JWT and attaches the
 * decoded { role, schoolCode, id } payload to the request as `request.user`.
 *
 * Phase 3 route handlers MUST filter every DB query with req.user.schoolCode for
 * schoolAdmin and student roles. Never trust a schoolCode (or student/admin id)
 * supplied in the request body, query string, or URL path alone.
 */

import { verifyToken } from './auth.js';

/**
 * @param {Request} request
 * @returns {string | null}
 */
function extractBearerToken(request) {
  const header = request.headers.get('authorization') ?? request.headers.get('Authorization');
  if (!header?.startsWith('Bearer ')) {
    return null;
  }

  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

/**
 * Wrap a Next.js App Router handler with JWT verification and role checks.
 *
 * @example
 * export const GET = withAuth(async (request) => {
 *   const rows = await findScoped('students', request.user.schoolCode);
 *   return Response.json(rows);
 * }, { allowedRoles: ['schoolAdmin'] });
 *
 * @param {(request: Request & { user: import('./auth.js').verifyToken extends (...args: any) => infer R ? R : never }, context: unknown) => Response | Promise<Response>} handler
 * @param {{ allowedRoles?: Array<'superAdmin' | 'schoolAdmin' | 'student'> }} [options]
 */
export function withAuth(handler, { allowedRoles } = {}) {
  return async (request, context) => {
    const token = extractBearerToken(request);

    if (!token) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let user;
    try {
      user = verifyToken(token);
    } catch {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (allowedRoles?.length && !allowedRoles.includes(user.role)) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    /** @type {Request & { user: typeof user }} */
    const authedRequest = request;
    authedRequest.user = user;

    return handler(authedRequest, context);
  };
}
