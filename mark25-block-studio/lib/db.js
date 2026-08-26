/**
 * Mark-25 Block Studio — file-backed JSON database (Phase 1).
 *
 * All platform data lives in a single file, `data/mark25-data.json`, as described
 * in DOCUMENTATION.md Section 8 (Data & Persistence). Writes are atomic: data is
 * written to a temp file in the same directory, then renamed over the real file,
 * so a crash mid-write can never corrupt the database.
 *
 * Collections: superAdmins, schools, schoolAdmins, students, calibrationLog,
 * runLogs, programs. Student IDs and admin IDs are unique only within a school;
 * the real identity is always the pair (schoolCode, id) — see Section 3.2.
 *
 * Framework-agnostic (Node.js fs only); intended for use from API routes in later phases.
 */

import fs from 'fs/promises';
import path from 'path';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'mark25-data.json');
const TEMP_PREFIX = 'mark25-data.json.tmp.';

/** @type {readonly string[]} */
export const COLLECTION_NAMES = Object.freeze([
  'superAdmins',
  'schools',
  'schoolAdmins',
  'students',
  'calibrationLog',
  'runLogs',
  'programs',
]);

const SCOPED_COLLECTIONS = new Set([
  'schoolAdmins',
  'students',
  'calibrationLog',
  'runLogs',
  'programs',
]);

/** Serializes read-modify-write operations within this process. */
let writeLock = Promise.resolve();

/**
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 * @template T
 */
function withLock(fn) {
  const run = writeLock.then(fn, fn);
  writeLock = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export class DbError extends Error {
  /**
   * @param {string} message
   * @param {unknown} [cause]
   */
  constructor(message, cause) {
    super(message);
    this.name = 'DbError';
    this.cause = cause;
  }
}

/** @returns {Record<string, unknown[]>} */
function emptyDb() {
  return Object.fromEntries(COLLECTION_NAMES.map((name) => [name, []]));
}

/**
 * @param {string} name
 */
function assertValidCollection(name) {
  if (!COLLECTION_NAMES.includes(name)) {
    throw new DbError(
      `Unknown collection "${name}". Valid collections: ${COLLECTION_NAMES.join(', ')}`,
    );
  }
}

/**
 * @returns {Promise<Record<string, unknown[]>>}
 */
async function readFullDb() {
  let raw;
  try {
    raw = await fs.readFile(DB_PATH, 'utf8');
  } catch (err) {
    if (/** @type {NodeJS.ErrnoException} */ (err).code === 'ENOENT') {
      throw new DbError(
        'Database file not found. Call initDb() before reading or writing.',
        err,
      );
    }
    throw new DbError(`Failed to read database file: ${/** @type {Error} */ (err).message}`, err);
  }

  if (!raw.trim()) {
    throw new DbError(
      'Database file is empty. Restore from backup or delete data/mark25-data.json and call initDb().',
    );
  }

  /** @type {unknown} */
  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    throw new DbError(
      'Database file contains invalid JSON and cannot be loaded. ' +
        'Restore from backup or delete data/mark25-data.json to recreate an empty database.',
      err,
    );
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new DbError('Database file must contain a JSON object at the root.');
  }

  for (const name of COLLECTION_NAMES) {
    if (!(name in data)) {
      throw new DbError(`Database file is missing required collection "${name}".`);
    }
    if (!Array.isArray(/** @type {Record<string, unknown>} */ (data)[name])) {
      throw new DbError(`Collection "${name}" must be an array.`);
    }
  }

  return /** @type {Record<string, unknown[]>} */ (data);
}

/**
 * @param {Record<string, unknown[]>} data
 */
async function atomicWriteDb(data) {
  await fs.mkdir(DB_DIR, { recursive: true });

  const tempPath = path.join(DB_DIR, `${TEMP_PREFIX}${process.pid}.${Date.now()}`);
  const payload = `${JSON.stringify(data, null, 2)}\n`;

  try {
    await fs.writeFile(tempPath, payload, 'utf8');
    await fs.rename(tempPath, DB_PATH);
  } catch (err) {
    await fs.unlink(tempPath).catch(() => undefined);
    throw new DbError(`Failed to write database file: ${/** @type {Error} */ (err).message}`, err);
  }
}

/**
 * Creates `data/mark25-data.json` with empty collections if it does not exist.
 * Validates structure when the file is already present.
 */
export async function initDb() {
  return withLock(async () => {
    await fs.mkdir(DB_DIR, { recursive: true });

    try {
      await fs.access(DB_PATH);
      await readFullDb();
    } catch (err) {
      if (/** @type {NodeJS.ErrnoException} */ (err).code === 'ENOENT') {
        await atomicWriteDb(emptyDb());
        return;
      }
      throw err;
    }
  });
}

/**
 * @param {string} name
 * @returns {Promise<unknown[]>}
 */
export async function readCollection(name) {
  assertValidCollection(name);
  const db = await readFullDb();
  return db[name];
}

/**
 * Replaces an entire collection and persists atomically.
 *
 * @param {string} name
 * @param {unknown[]} data
 */
export async function writeCollection(name, data) {
  assertValidCollection(name);
  if (!Array.isArray(data)) {
    throw new DbError('Collection data must be an array.');
  }

  return withLock(async () => {
    const db = await readFullDb();
    db[name] = data;
    await atomicWriteDb(db);
  });
}

/**
 * @param {string} collectionName
 * @param {(record: unknown, index: number, collection: unknown[]) => boolean} predicateFn
 * @returns {Promise<unknown | null>}
 */
export async function findOne(collectionName, predicateFn) {
  assertValidCollection(collectionName);
  if (typeof predicateFn !== 'function') {
    throw new DbError('predicateFn must be a function.');
  }

  const collection = await readCollection(collectionName);
  const match = collection.find((record, index, arr) => predicateFn(record, index, arr));
  return match ?? null;
}

/**
 * Returns records scoped to a school. Requires collections that store a `schoolCode` field.
 *
 * @param {string} collectionName
 * @param {string} schoolCode
 * @param {(record: unknown) => boolean} [extraPredicateFn]
 * @returns {Promise<unknown[]>}
 */
export async function findScoped(collectionName, schoolCode, extraPredicateFn) {
  assertValidCollection(collectionName);

  if (!SCOPED_COLLECTIONS.has(collectionName)) {
    throw new DbError(
      `Collection "${collectionName}" is not scoped by schoolCode. Use readCollection or findOne instead.`,
    );
  }

  if (typeof schoolCode !== 'string' || !schoolCode.trim()) {
    throw new DbError('schoolCode must be a non-empty string.');
  }

  if (extraPredicateFn != null && typeof extraPredicateFn !== 'function') {
    throw new DbError('extraPredicateFn must be a function when provided.');
  }

  const collection = await readCollection(collectionName);

  return collection.filter((record) => {
    if (!record || typeof record !== 'object') {
      return false;
    }

    if (/** @type {{ schoolCode?: string }} */ (record).schoolCode !== schoolCode) {
      return false;
    }

    return extraPredicateFn ? extraPredicateFn(record) : true;
  });
}

/**
 * @param {string} collectionName
 * @param {Record<string, unknown>} record
 * @returns {Promise<Record<string, unknown>>}
 */
export async function insert(collectionName, record) {
  assertValidCollection(collectionName);

  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new DbError('Record must be a plain object.');
  }

  const copy = { ...record };

  return withLock(async () => {
    const db = await readFullDb();
    db[collectionName].push(copy);
    await atomicWriteDb(db);
    return copy;
  });
}

/**
 * @param {string} collectionName
 * @param {(record: unknown, index: number, collection: unknown[]) => boolean} predicateFn
 * @param {Record<string, unknown>} updates
 * @returns {Promise<unknown[]>}
 */
export async function update(collectionName, predicateFn, updates) {
  assertValidCollection(collectionName);

  if (typeof predicateFn !== 'function') {
    throw new DbError('predicateFn must be a function.');
  }

  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    throw new DbError('updates must be a plain object.');
  }

  return withLock(async () => {
    const db = await readFullDb();
    const collection = db[collectionName];
    /** @type {unknown[]} */
    const updated = [];

    for (let i = 0; i < collection.length; i++) {
      if (predicateFn(collection[i], i, collection)) {
        collection[i] = { .../** @type {Record<string, unknown>} */ (collection[i]), ...updates };
        updated.push(collection[i]);
      }
    }

    if (updated.length > 0) {
      await atomicWriteDb(db);
    }

    return updated;
  });
}
