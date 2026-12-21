export const FIREBASE_SYNC_APP = 'studienplaner-v2';
export const FIREBASE_SYNC_SCHEMA = 1;
export const FIRESTORE_DOCUMENT_LIMIT_BYTES = 900 * 1024;
export const FIREBASE_SYNC_BACKUP_KEY = 'bak-sp2-vor-firebase-sync';
export const PROTECTED_STORAGE_KEYS = Object.freeze(['planer-cloud', 'sp2-cloud-url']);

export function isPlannerStorageKey(key) {
  return key === 'planer-db' || (key.startsWith('sp2-') && !PROTECTED_STORAGE_KEYS.includes(key));
}

export function collectPlannerSnapshot(storage = globalThis.localStorage) {
  const snapshot = {};
  const keys = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isPlannerStorageKey(key)) keys.push(key);
  }
  keys.sort();
  for (const key of keys) {
    const raw = storage.getItem(key);
    try {
      snapshot[key] = JSON.parse(raw);
    } catch {
      snapshot[key] = raw;
    }
  }
  return snapshot;
}

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}

// Change detector only; access control is enforced by Firebase Authentication and Firestore Rules.
export function hashPlannerSnapshot(snapshot) {
  const text = canonical(snapshot);
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(16).padStart(8, '0') + ':' + text.length;
}

export function createPlannerEnvelope(snapshot) {
  return {
    app: FIREBASE_SYNC_APP,
    schemaVersion: FIREBASE_SYNC_SCHEMA,
    data: snapshot,
    hash: hashPlannerSnapshot(snapshot)
  };
}

function validPlannerDb(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Array.isArray(value.fach) && Array.isArray(value.ereignis)
    && (value.erledigung === undefined || Array.isArray(value.erledigung));
}

function byteLength(value) {
  const text = JSON.stringify(value);
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).length;
  return text.length * 2;
}

export function validatePlannerEnvelope(envelope) {
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) return { ok: false, reason: 'Cloud-Daten sind kein gültiges Objekt.' };
  if (envelope.app !== FIREBASE_SYNC_APP || envelope.schemaVersion !== FIREBASE_SYNC_SCHEMA) return { ok: false, reason: 'Cloud-Daten stammen nicht aus dieser App-Version.' };
  const data = envelope.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, reason: 'Cloud-Daten enthalten keinen gültigen Datensatz.' };
  if (Object.keys(data).some(key => !isPlannerStorageKey(key))) return { ok: false, reason: 'Cloud-Daten enthalten einen nicht erlaubten Speicher-Schlüssel.' };
  if (!validPlannerDb(data['planer-db'])) return { ok: false, reason: 'Die erforderliche Planner-Datenbank fehlt oder ist ungültig.' };
  for (const key of Object.keys(data).filter(key => key.startsWith('sp2-db-'))) {
    if (!validPlannerDb(data[key])) return { ok: false, reason: 'Ein Profil-Datensatz ist ungültig.' };
  }
  if (typeof envelope.hash !== 'string' || envelope.hash !== hashPlannerSnapshot(data)) return { ok: false, reason: 'Die Prüfsumme der Cloud-Daten stimmt nicht.' };
  if (byteLength(envelope) > FIRESTORE_DOCUMENT_LIMIT_BYTES) return { ok: false, reason: 'Der Planner-Datensatz ist zu groß für die Firestore-Sicherung (maximal 900 KiB).' };
  return { ok: true, reason: '' };
}

export function plannerSyncDecision(localHash, baselineHash, cloudHash) {
  if (cloudHash == null) return baselineHash == null ? 'cloud-empty' : 'cloud-missing';
  if (localHash === cloudHash) return 'same';
  if (baselineHash == null) return 'choose';
  const localChanged = localHash !== baselineHash;
  const cloudChanged = cloudHash !== baselineHash;
  if (localChanged && cloudChanged) return 'conflict';
  if (localChanged) return 'upload';
  if (cloudChanged) return 'download';
  return 'same';
}

export function backupAndRestorePlannerSnapshot(storage, envelope, now = new Date()) {
  const validation = validatePlannerEnvelope(envelope);
  if (!validation.ok) throw new Error(validation.reason);
  const before = collectPlannerSnapshot(storage);
  storage.setItem(FIREBASE_SYNC_BACKUP_KEY, JSON.stringify({ am: now.toISOString(), daten: before }));

  const currentKeys = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isPlannerStorageKey(key)) currentKeys.push(key);
  }
  for (const key of currentKeys) storage.removeItem(key);
  for (const key of Object.keys(envelope.data).sort()) {
    const value = envelope.data[key];
    storage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  }
  return before;
}
