/**
 * Mark-25 Block Studio — in-memory session tracker (Phase 9).
 */

const sessions = new Map();

/**
 * @param {string} schoolCode
 * @param {string} studentId
 * @param {number} expiresAt - timestamp in ms
 */
export function setSession(schoolCode, studentId, expiresAt) {
  sessions.set(`${schoolCode}:${studentId}`, { loginAt: Date.now(), expiresAt });
}

export function clearSession(schoolCode, studentId) {
  sessions.delete(`${schoolCode}:${studentId}`);
}

export function isOnline(schoolCode, studentId) {
  const session = sessions.get(`${schoolCode}:${studentId}`);
  if (!session) return false;
  
  if (Date.now() > session.expiresAt) {
    sessions.delete(`${schoolCode}:${studentId}`);
    return false;
  }
  return true;
}
