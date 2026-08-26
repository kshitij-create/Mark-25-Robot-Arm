/**
 * Effector controller — centralizes end-effector changes from all sources.
 *
 * Responsibilities (Phase 7):
 * - Provide setEndEffector(id, source) which validates id, updates the 3D
 *   viewer, shows a toast, updates the UI badge, and logs the event server-side.
 * - Export handleHardwareEffectorFrame(id) as the Phase 10 integration point
 *   (serial parsing/receiving code should import and call this when it sees `EE:<id>`).
 *
 * IMPORTANT: All trigger paths MUST call setEndEffector so these side-effects
 * stay in sync. Do not perform viewer/toast/badge/db updates outside this file.
 */

let deps = {
  armViewerRef: null,
  onBadgeChange: null,
  showToast: null,
};

const EFFECTOR_NAMES = [
  'None',
  'Suction Cup',
  '2-Finger Gripper',
  'Screwdriver Bit',
  'Vacuum Nozzle',
];

let currentEffector = 0;

export function initEffectorController({ armViewerRef, onBadgeChange, showToast }) {
  deps.armViewerRef = armViewerRef;
  deps.onBadgeChange = onBadgeChange;
  deps.showToast = showToast;

  // Ensure UI reflects initial state
  try {
    deps.onBadgeChange?.(EFFECTOR_NAMES[currentEffector], currentEffector);
  } catch (e) {
    // swallow - UI may not be mounted yet
  }
}

/**
 * Validate id is integer 0..4
 */
function validateId(id) {
  const n = Number(id);
  if (!Number.isInteger(n) || n < 0 || n > 4) {
    throw new Error('End effector ID must be an integer between 0 and 4.');
  }
  return n;
}

/**
 * Centralized effector change. Performs these side effects:
 *  - update 3D model via armViewerRef.setEffector(id)
 *  - show a short toast describing the change
 *  - update the on-screen badge via onBadgeChange(name, id)
 *  - POST a calibration record to the server (async, server will scope by token)
 *
 * Source must be one of 'block' | 'manual' | 'hardware'.
 */
export async function setEndEffector(id, source = 'manual') {
  const validSources = new Set(['block', 'manual', 'hardware']);
  if (!validSources.has(source)) {
    throw new Error('Invalid source for setEndEffector');
  }

  const effId = validateId(id);

  currentEffector = effId;

  // 1) Update 3D viewer immediately (if available)
  try {
    deps.armViewerRef?.current?.setEffector?.(effId);
  } catch (err) {
    // don't let viewer failures block the rest
    // console.error('Failed to update 3D viewer effector', err);
  }

  const name = EFFECTOR_NAMES[effId] ?? `Effector ${effId}`;

  // 2) Show toast (non-blocking)
  try {
    deps.showToast?.(`Effector changed: ${name} (${source})`);
  } catch (err) {
    // ignore
  }

  // 3) Update badge UI
  try {
    deps.onBadgeChange?.(name, effId);
  } catch (err) {
    // ignore
  }

  // 4) Log to calibration collection server-side
  try {
    // Fire-and-forget; return value not required by callers. The server will
    // record timestamp and scope by token. The POST expects JSON { effectorId, source }.
    void fetch('/api/calibration', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ effectorId: effId, source }),
    });
  } catch (err) {
    // ignore logging failures
  }

  return { id: effId, name, source };
}

/**
 * Phase 10 integration point:
 * Serial/Hardware parsing code should call this when an incoming `EE:<id>`
 * frame is received from the ESP32-S3. Do NOT implement serial parsing here.
 */
export function handleHardwareEffectorFrame(id) {
  return setEndEffector(id, 'hardware');
}

export function getCurrentEffector() {
  return currentEffector;
}
