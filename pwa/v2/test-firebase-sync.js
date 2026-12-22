import assert from 'node:assert/strict';
import {
  FIREBASE_SYNC_BACKUP_KEY, collectPlannerSnapshot, createPlannerEnvelope,
  hashPlannerSnapshot, plannerSyncDecision, validatePlannerEnvelope,
  backupAndRestorePlannerSnapshot
} from './firebase-sync-core.js';

class MemoryStorage {
  constructor(entries = []) { this.values = new Map(entries); }
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(String(key), String(value)); }
  removeItem(key) { this.values.delete(key); }
}

const db = (extra = {}) => ({ fach: [], ereignis: [], erledigung: [], ...extra });
const initial = new MemoryStorage([
  ['planer-db', JSON.stringify(db({ fach: [{ id: 'F1', name: 'Mathe' }] }))],
  ['sp2-db-p1', JSON.stringify(db({ fach: [{ id: 'F2', name: 'Physik' }] }))],
  ['sp2-theme', '"dark"'],
  ['planer-cloud', '{"pw":"keep-me"}'],
  ['sp2-cloud-url', 'https://excel.example/file'],
  ['sync-dbx-rt', 'legacy-token'],
  ['fb-sync-uid', 'uid-1'],
  ['unrelated-key', 'leave-me']
]);

const snapshot = collectPlannerSnapshot(initial);
assert.deepEqual(Object.keys(snapshot), ['planer-db', 'sp2-db-p1', 'sp2-theme']);
assert.equal(snapshot['sp2-theme'], 'dark');
assert.equal(snapshot['planer-cloud'], undefined);
assert.equal(snapshot['sp2-cloud-url'], undefined);
assert.equal(snapshot['sync-dbx-rt'], undefined);
assert.equal(snapshot['fb-sync-uid'], undefined);

const base = createPlannerEnvelope(snapshot);
assert.equal(validatePlannerEnvelope(base).ok, true);
assert.equal(base.hash, hashPlannerSnapshot(base.data));
assert.equal(validatePlannerEnvelope({ ...base, hash: 'tampered' }).ok, false);
assert.equal(validatePlannerEnvelope(createPlannerEnvelope({ ...snapshot, 'planer-cloud': 'secret' })).ok, false);
assert.equal(validatePlannerEnvelope(createPlannerEnvelope({ ...snapshot, 'sp2-cloud-url': 'https://secret' })).ok, false);
assert.equal(validatePlannerEnvelope(createPlannerEnvelope({ ...snapshot, 'sp2-db-p2': { fach: {}, ereignis: [] } })).ok, false);

assert.equal(plannerSyncDecision('same', 'same', 'same'), 'same');
assert.equal(plannerSyncDecision('local-new', 'base', 'base'), 'upload');
assert.equal(plannerSyncDecision('base', 'base', 'cloud-new'), 'download');
assert.equal(plannerSyncDecision('local-new', 'base', 'cloud-new'), 'conflict');
assert.equal(plannerSyncDecision('local-new', null, 'cloud-new'), 'choose');
assert.equal(plannerSyncDecision('local-new', null, null), 'cloud-empty');
assert.equal(plannerSyncDecision('local-new', 'base', null), 'cloud-missing');

const tooLarge = createPlannerEnvelope({ ...snapshot, 'sp2-eigene-tabs-p0': 'x'.repeat(910 * 1024) });
assert.equal(validatePlannerEnvelope(tooLarge).ok, false, 'Oversize Firestore documents must be rejected before writes/restores.');

const replacement = createPlannerEnvelope({
  'planer-db': db({ fach: [{ id: 'F3', name: 'Chemie' }] }),
  'sp2-theme': 'light'
});
const beforeProtected = ['planer-cloud', 'sp2-cloud-url', 'sync-dbx-rt', 'fb-sync-uid', 'unrelated-key']
  .map(key => [key, initial.getItem(key)]);
backupAndRestorePlannerSnapshot(initial, replacement, new Date('2026-12-19T12:00:00Z'));
assert.deepEqual(JSON.parse(initial.getItem('planer-db')).fach, [{ id: 'F3', name: 'Chemie' }]);
assert.equal(initial.getItem('sp2-db-p1'), null, 'Keys absent from the selected cloud snapshot are removed from the planner allow-list only.');
assert.equal(initial.getItem('sp2-theme'), 'light');
for (const [key, value] of beforeProtected) assert.equal(initial.getItem(key), value, `${key} must not be changed by restore.`);
const backup = JSON.parse(initial.getItem(FIREBASE_SYNC_BACKUP_KEY));
assert.equal(backup.am, '2026-12-19T12:00:00.000Z');
assert.deepEqual(backup.daten, snapshot);
assert.equal(validatePlannerEnvelope(createPlannerEnvelope({ 'planer-db': { fach: [], ereignis: [] } })).ok, true, 'Older Planner records without an erledigung array remain compatible.');

console.log('Firebase sync core tests passed.');
