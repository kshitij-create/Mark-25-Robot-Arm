/**
 * Shared JSON helpers for Mark-25 API routes (Phase 3+).
 */

/**
 * @param {string} message
 * @param {number} status
 */
export function jsonError(message, status) {
  return Response.json({ error: message }, { status });
}

/**
 * @param {Request} request
 * @returns {Promise<Record<string, unknown> | Response>}
 */
export async function parseJsonBody(request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonError('Request body must be a JSON object.', 400);
    }
    return /** @type {Record<string, unknown>} */ (body);
  } catch {
    return jsonError('Invalid JSON body.', 400);
  }
}
