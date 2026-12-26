import { getApp, getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  GoogleAuthProvider, browserLocalPersistence, getAuth, getRedirectResult,
  onAuthStateChanged, setPersistence, signInWithCredential, signInWithPopup, signInWithRedirect, signOut
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  doc, getDoc, getFirestore, onSnapshot, runTransaction, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js?v=1';
import {
  backupAndRestorePlannerSnapshot, collectPlannerSnapshot, createPlannerEnvelope,
  FIRESTORE_DOCUMENT_LIMIT_BYTES, hashPlannerSnapshot, plannerSyncDecision, validatePlannerEnvelope
} from './firebase-sync-core.js?v=1';

const KEY_UID = 'fb-sync-uid';
const KEY_ACTIVE = 'fb-sync-active';
const KEY_MANAGED = 'fb-sync-managed';
const KEY_BASELINE = 'fb-sync-hash';
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

let auth = null;
let firestore = null;
let currentUser = null;
let unsubscribeDocument = null;
let remoteEnvelope = null;
let remoteSignature = null;
let remoteExists = false;
let remoteChecking = false;
let remoteError = '';
let busy = false;
let conflict = false;
let pendingRemote = null;
let userMessage = '';
let firebaseReady = false;
let firebaseError = '';
let panelObserver = null;

function linkedToCurrentUser() {
  return !!currentUser
    && localStorage.getItem(KEY_UID) === currentUser.uid
    && localStorage.getItem(KEY_ACTIVE) === '1';
}

function plannerRef(uid = currentUser && currentUser.uid) {
  if (!uid) throw new Error('Nicht angemeldet.');
  return doc(firestore, 'users', uid, 'planner', 'state');
}

function snapshotSignature(snapshot) {
  const exists = snapshot.exists();
  const data = exists ? snapshot.data() : null;
  return {
    exists,
    hash: data && typeof data.hash === 'string' ? data.hash : null,
    version: data && typeof data.revision === 'string' ? data.revision : null
  };
}

function signaturesEqual(a, b) {
  return !!a && !!b && a.exists === b.exists && a.hash === b.hash && a.version === b.version;
}

function readableError(error) {
  const code = error && error.code || '';
  if (code === 'auth/unauthorized-domain') return 'Diese GitHub-Pages-Domain ist in Firebase Authentication nicht freigegeben.';
  if (code === 'auth/popup-blocked') return 'Das Anmeldefenster wurde blockiert. Erlaube Pop-ups oder versuche es erneut.';
  if (code === 'auth/popup-closed-by-user') return 'Die Google-Anmeldung wurde geschlossen.';
  if (code === 'permission-denied' || code === 'firestore/permission-denied') return 'Firestore hat den Zugriff abgelehnt. Prüfe, ob die UID-gebundenen Firestore-Regeln veröffentlicht sind.';
  if (code === 'unavailable' || code === 'firestore/unavailable') return 'Firebase ist gerade nicht erreichbar. Die lokalen Daten bleiben erhalten; der Sync versucht es später erneut.';
  if (code === 'resource-exhausted') return 'Das kostenlose Firestore-Kontingent oder die Dokumentgrenze wurde erreicht. Lokale Daten bleiben erhalten.';
  if (error && error.message === 'FIREBASE_REMOTE_CHANGED') return 'Der Cloud-Stand hat sich während des Speicherns geändert. Bitte den Konflikt prüfen.';
  return error && error.message || 'Unbekannter Firebase-Fehler.';
}

function setMessage(text, error = false) {
  userMessage = text;
  const status = $('#fb-sync-status');
  if (status) {
    status.textContent = text;
    status.dataset.error = error ? 'true' : 'false';
  }
}

function isEditingPlannerInput() {
  const element = document.activeElement;
  return !!element && /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName) && !element.closest('#fb-sync');
}

function localEnvelope() {
  return createPlannerEnvelope(collectPlannerSnapshot());
}

const FIRESTORE_DOCUMENT_FIELDS = Object.freeze(['app', 'schemaVersion', 'data', 'hash', 'revision', 'updatedAt']);

function validateFirestoreEnvelope(envelope) {
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) {
    return { ok: false, reason: 'Das Firestore-Dokument ist kein gültiges Objekt.' };
  }
  const keys = Object.keys(envelope);
  if (keys.length !== FIRESTORE_DOCUMENT_FIELDS.length || keys.some(key => !FIRESTORE_DOCUMENT_FIELDS.includes(key))) {
    return { ok: false, reason: 'Das Firestore-Dokument enthält nicht genau die erwarteten Felder.' };
  }
  if (typeof envelope.revision !== 'string' || !envelope.revision) {
    return { ok: false, reason: 'Die Firestore-Revision fehlt oder ist ungültig.' };
  }
  if (!envelope.updatedAt || typeof envelope.updatedAt.toDate !== 'function') {
    return { ok: false, reason: 'Der Firestore-Zeitstempel fehlt oder ist ungültig.' };
  }
  return validatePlannerEnvelope(envelope);
}

function currentRemoteData() {
  if (!remoteExists || !remoteEnvelope) return null;
  const result = validateFirestoreEnvelope(remoteEnvelope);
  return result.ok ? remoteEnvelope : null;
}

function button(id, label, extra = '') {
  return `<button type="button" id="${id}" ${extra}>${label}</button>`;
}

function renderPanel() {
  mountPanel();
  const status = $('#fb-sync-status');
  const actions = $('#fb-sync-actions');
  const account = $('#fb-sync-account');
  if (!status || !actions || !account) return;

  actions.innerHTML = '';
  status.dataset.error = 'false';
  account.textContent = currentUser ? (currentUser.email || 'Google-Konto angemeldet') : '';

  if (firebaseError) {
    status.textContent = firebaseError;
    status.dataset.error = 'true';
    actions.innerHTML = button('fb-retry-init', 'Erneut versuchen');
    return;
  }
  if (!firebaseReady) {
    status.textContent = 'Firebase wird geladen …';
    return;
  }
  if (busy) {
    status.textContent = userMessage || 'Synchronisiere …';
    return;
  }
  if (!currentUser) {
    status.textContent = userMessage || 'Noch nicht mit Firebase angemeldet. Melde dich auf jedem Gerät einmal mit Google an; danach läuft der Abgleich automatisch.';
    actions.innerHTML = button('fb-login', 'Mit Google verbinden');
    return;
  }
  if (localStorage.getItem(KEY_UID) && localStorage.getItem(KEY_UID) !== currentUser.uid) {
    status.textContent = 'Dieses Gerät ist mit einem anderen Google-Konto verknüpft. Es wurden keine lokalen oder Cloud-Daten übertragen.';
    actions.innerHTML = button('fb-signout', 'Abmelden / Konto wechseln');
    return;
  }
  if (linkedToCurrentUser()) {
    if (conflict && remoteEnvelope) {
      status.textContent = 'Konflikt: Dieses Gerät und Firebase wurden seit dem letzten Abgleich geändert. Wähle ausdrücklich, welcher Stand gelten soll.';
      status.dataset.error = 'true';
      actions.innerHTML = button('fb-conflict-cloud', 'Firebase-Stand übernehmen') + button('fb-conflict-local', 'Dieses Gerät in Firebase übernehmen');
      return;
    }
    status.textContent = userMessage || 'Automatische Live-Synchronisierung aktiv. Änderungen werden im Hintergrund abgeglichen; bei Konflikten wird nichts überschrieben.';
    actions.innerHTML = button('fb-signout', 'Google abmelden') + button('fb-unlink', 'Firebase auf diesem Gerät trennen');
    return;
  }

  if (remoteChecking) {
    status.textContent = 'Prüfe, ob in diesem Google-Konto bereits Planner-Daten liegen …';
    return;
  }
  if (remoteError) {
    status.textContent = remoteError;
    status.dataset.error = 'true';
  } else if (remoteExists && currentRemoteData()) {
    status.textContent = 'In diesem Google-Konto liegen bereits Planner-Daten. Für dieses Gerät musst du einmalig die Cloud oder die lokalen Daten als Ausgangsstand wählen.';
  } else if (remoteExists) {
    status.textContent = 'Das vorhandene Cloud-Dokument ist nicht als gültiger Planner-Stand lesbar. Du kannst nach ausdrücklicher Bestätigung die lokalen Daten als neuen Stand verwenden.';
    status.dataset.error = 'true';
  } else {
    status.textContent = 'Noch kein Planner-Datensatz in Firebase. Verbinde dieses Gerät einmalig, indem du die lokalen Daten in dein Google-Konto sicherst.';
  }

  if (remoteExists && currentRemoteData()) {
    actions.innerHTML = button('fb-start-cloud', 'Firebase-Daten auf dieses Gerät laden') + button('fb-start-local', 'Lokale Daten statt Cloud verwenden');
  } else {
    actions.innerHTML = button('fb-start-local', remoteExists ? 'Lokale Daten verwenden und Cloud-Dokument ersetzen' : 'Dieses Gerät mit Firebase verbinden');
  }
  actions.insertAdjacentHTML('beforeend', button('fb-signout', 'Abmelden'));
}

function mountPanel() {
  const overlay = $('#ov');
  if (!overlay || overlay.dataset.mode !== 'settings' || !$('#mx')) return;
  if ($('#fb-sync')) return;
  const panel = document.createElement('section');
  panel.id = 'fb-sync';
  panel.setAttribute('aria-labelledby', 'fb-sync-title');
  panel.innerHTML = '<h2 id="fb-sync-title">Firebase-Live-Sync</h2>'
    + '<p>Geräteübergreifender Abgleich mit deinem Google-Konto. Firebase speichert nur deine eigenen Planner-Daten; Dropbox ist dafür nicht erforderlich. Lokale Daten bleiben offline nutzbar.</p>'
    + '<p id="fb-sync-account" class="fb-sync-account"></p>'
    + '<p id="fb-sync-status" role="status" aria-live="polite"></p>'
    + '<div id="fb-sync-actions" class="fb-sync-actions"></div>'
    + '<p class="fb-sync-note">Beim ersten Verbinden wird nichts stillschweigend überschrieben. Cloud-Downloads sichern den aktuellen lokalen Stand zuvor im Browser. Änderungen beider Seiten zugleich werden angehalten und müssen ausgewählt werden.</p>';
  const legacyPanel = overlay.querySelector('#sy');
  if (legacyPanel) overlay.insertBefore(panel, legacyPanel);
  else overlay.appendChild(panel);
  panel.addEventListener('click', handlePanelClick);
  renderPanel();
}

function ensurePanelObserver() {
  const overlay = $('#ov');
  if (!overlay || panelObserver) return;
  panelObserver = new MutationObserver(mountPanel);
  panelObserver.observe(overlay, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-mode'] });
}

function updateRemoteState(snapshot) {
  remoteSignature = snapshotSignature(snapshot);
  remoteExists = remoteSignature.exists;
  if (!remoteExists) {
    remoteEnvelope = null;
    return;
  }
  remoteEnvelope = snapshot.data();
}

async function readRemote(uid = currentUser && currentUser.uid) {
  const result = await getDoc(plannerRef(uid));
  updateRemoteState(result);
  return { snapshot: result, envelope: remoteEnvelope, signature: remoteSignature };
}

async function checkUnlinkedAccount() {
  if (!currentUser || linkedToCurrentUser() || (localStorage.getItem(KEY_UID) && localStorage.getItem(KEY_UID) !== currentUser.uid)) return;
  remoteChecking = true;
  remoteError = '';
  renderPanel();
  try {
    const result = await readRemote(currentUser.uid);
    if (result.snapshot.exists()) {
      const valid = validateFirestoreEnvelope(result.envelope);
      if (!valid.ok) remoteError = valid.reason;
    }
  } catch (error) {
    remoteError = readableError(error);
  } finally {
    remoteChecking = false;
    renderPanel();
  }
}

async function restoreCloud(envelope, uid = currentUser && currentUser.uid) {
  const check = validateFirestoreEnvelope(envelope);
  if (!check.ok) throw new Error(check.reason);
  if (!currentUser || currentUser.uid !== uid) throw new Error('Das angemeldete Google-Konto hat sich geändert.');
  backupAndRestorePlannerSnapshot(localStorage, envelope);
  localStorage.setItem(KEY_UID, uid);
  localStorage.setItem(KEY_ACTIVE, '1');
  localStorage.setItem(KEY_MANAGED, '1');
  localStorage.setItem(KEY_BASELINE, envelope.hash);
  conflict = false;
  await window.SP?.reloadFromStorage?.();
}

async function writeLocalToCloud(expectedSignature, uid = currentUser && currentUser.uid) {
  if (!currentUser || currentUser.uid !== uid) throw new Error('Das angemeldete Google-Konto hat sich geändert.');
  const envelope = localEnvelope();
  const validation = validatePlannerEnvelope(envelope);
  if (!validation.ok) throw new Error(validation.reason);
  const revision = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  const serializedBytes = new TextEncoder().encode(JSON.stringify({ ...envelope, revision, updatedAt: null })).length;
  if (serializedBytes > FIRESTORE_DOCUMENT_LIMIT_BYTES) throw new Error('Der Planner-Datensatz ist größer als 900 KiB und kann nicht als ein Firestore-Dokument gespeichert werden.');

  await runTransaction(firestore, async transaction => {
    const latest = await transaction.get(plannerRef(uid));
    const latestSignature = snapshotSignature(latest);
    if (!signaturesEqual(latestSignature, expectedSignature)) throw new Error('FIREBASE_REMOTE_CHANGED');
    transaction.set(plannerRef(uid), { ...envelope, revision, updatedAt: serverTimestamp() });
  });
  localStorage.setItem(KEY_UID, uid);
  localStorage.setItem(KEY_ACTIVE, '1');
  localStorage.setItem(KEY_MANAGED, '1');
  localStorage.setItem(KEY_BASELINE, envelope.hash);
  remoteExists = true;
  remoteEnvelope = { ...envelope, revision };
  remoteSignature = { exists: true, hash: envelope.hash, version: revision };
  conflict = false;
  return remoteEnvelope;
}

function stopDocumentListener() {
  if (unsubscribeDocument) unsubscribeDocument();
  unsubscribeDocument = null;
}

function startLiveSync() {
  stopDocumentListener();
  if (!linkedToCurrentUser()) return;
  const uid = currentUser.uid;
  unsubscribeDocument = onSnapshot(plannerRef(uid), snapshot => {
    updateRemoteState(snapshot);
    if (!snapshot.exists()) {
      conflict = true;
      setMessage('Das verknüpfte Cloud-Dokument fehlt. Automatisches Überschreiben wurde angehalten.', true);
      renderPanel();
      return;
    }
    const validation = validateFirestoreEnvelope(remoteEnvelope);
    if (!validation.ok) {
      conflict = true;
      setMessage(validation.reason + ' Automatisches Überschreiben wurde angehalten.', true);
      renderPanel();
      return;
    }
    if (busy) {
      pendingRemote = { envelope: remoteEnvelope, signature: remoteSignature };
      return;
    }
    void reconcileRemote(remoteEnvelope, remoteSignature);
  }, error => {
    setMessage(readableError(error), true);
    renderPanel();
  });
}

async function reconcileRemote(envelope, signature) {
  if (!linkedToCurrentUser() || busy) return;
  const validation = validateFirestoreEnvelope(envelope);
  if (!validation.ok) {
    conflict = true;
    setMessage(validation.reason + ' Automatisches Überschreiben wurde angehalten.', true);
    renderPanel();
    return;
  }
  const localHash = hashPlannerSnapshot(collectPlannerSnapshot());
  const baseline = localStorage.getItem(KEY_BASELINE);
  const action = plannerSyncDecision(localHash, baseline, envelope.hash);

  if (action === 'same') {
    if (baseline !== envelope.hash) localStorage.setItem(KEY_BASELINE, envelope.hash);
    conflict = false;
    setMessage('Synchronisiert. Letzter Stand ist auf diesem Gerät und in Firebase gleich.');
    renderPanel();
    return;
  }
  if (action === 'download') {
    if (document.visibilityState !== 'visible' || isEditingPlannerInput()) {
      pendingRemote = { envelope, signature };
      setMessage('Eine Cloud-Änderung wartet, bis die App sichtbar ist und du nicht mehr in einem Eingabefeld arbeitest.');
      renderPanel();
      return;
    }
    busy = true;
    renderPanel();
    try {
      await restoreCloud(envelope);
      conflict = false;
      setMessage('Neue Cloud-Daten übernommen; der vorherige lokale Stand wurde im Browser gesichert.');
    } catch (error) {
      setMessage(readableError(error), true);
    } finally {
      busy = false;
      renderPanel();
    }
    return;
  }
  if (action === 'upload') {
    busy = true;
    renderPanel();
    try {
      await writeLocalToCloud(signature, currentUser.uid);
      setMessage('Lokale Änderungen automatisch in Firebase gesichert.');
      conflict = false;
    } catch (error) {
      conflict = true;
      setMessage(readableError(error), true);
    } finally {
      busy = false;
      renderPanel();
      if (pendingRemote) {
        const pending = pendingRemote;
        pendingRemote = null;
        queueMicrotask(() => reconcileRemote(pending.envelope, pending.signature));
      }
    }
    return;
  }
  if (action === 'conflict' || action === 'choose' || action === 'cloud-missing' || action === 'cloud-empty') {
    conflict = true;
    setMessage(action === 'cloud-missing' ? 'Das verknüpfte Cloud-Dokument ist verschwunden; bitte nicht automatisch überschreiben.' : 'Es gibt Änderungen auf beiden Seiten. Wähle im Sync-Menü ausdrücklich einen Stand aus.', true);
    renderPanel();
  }
}

async function pollLocalChanges() {
  if (!linkedToCurrentUser() || busy || document.visibilityState !== 'visible' || isEditingPlannerInput()) return;
  if (!remoteEnvelope || !remoteSignature) {
    try {
      const result = await readRemote();
      if (!result.snapshot.exists()) {
        conflict = true;
        setMessage('Das verknüpfte Cloud-Dokument ist nicht vorhanden. Automatisches Hochladen wurde angehalten.', true);
        renderPanel();
        return;
      }
      await reconcileRemote(result.envelope, result.signature);
    } catch (error) {
      setMessage(readableError(error), true);
      renderPanel();
    }
    return;
  }
  const localHash = hashPlannerSnapshot(collectPlannerSnapshot());
  if (localHash !== localStorage.getItem(KEY_BASELINE)) await reconcileRemote(remoteEnvelope, remoteSignature);
}

async function connectUsingCloud() {
  if (!currentUser || remoteChecking) return;
  const uid = currentUser.uid;
  busy = true;
  renderPanel();
  try {
    const latest = await readRemote(uid);
    if (!latest.snapshot.exists()) throw new Error('In der Cloud ist kein Planner-Datensatz mehr vorhanden. Prüfe die Auswahl erneut.');
    const valid = validateFirestoreEnvelope(latest.envelope);
    if (!valid.ok) throw new Error(valid.reason);
    if (!confirm('Firebase-Daten auf dieses Gerät laden? Der aktuelle lokale Planner-Stand wird vorher als Sicherung im Browser gespeichert.')) return;
    localStorage.setItem(KEY_MANAGED, '1');
    await restoreCloud(latest.envelope, uid);
    remoteEnvelope = latest.envelope;
    remoteSignature = latest.signature;
    setMessage('Dieses Gerät wurde mit den Firebase-Daten verbunden. Der weitere Abgleich läuft automatisch.');
    startLiveSync();
  } catch (error) {
    setMessage(readableError(error), true);
  } finally {
    busy = false;
    renderPanel();
  }
}

async function connectUsingLocal() {
  if (!currentUser || remoteChecking) return;
  const uid = currentUser.uid;
  busy = true;
  renderPanel();
  try {
    const latest = await readRemote(uid);
    const validExisting = latest.snapshot.exists() && validateFirestoreEnvelope(latest.envelope).ok;
    if (latest.snapshot.exists()) {
      const confirmText = validExisting
        ? 'Dieses Gerät als maßgeblichen Stand verwenden? Dadurch wird der vorhandene Firebase-Stand ersetzt. Die lokalen Daten bleiben erhalten.'
        : 'Das vorhandene, nicht lesbare Firebase-Dokument durch die lokalen Planner-Daten ersetzen? Die lokalen Daten bleiben erhalten.';
      if (!confirm(confirmText)) return;
    }
    localStorage.setItem(KEY_MANAGED, '1');
    const envelope = await writeLocalToCloud(latest.signature, uid);
    remoteEnvelope = envelope;
    remoteSignature = { exists: true, hash: envelope.hash, version: envelope.revision };
    setMessage('Dieses Gerät wurde mit Firebase verbunden. Änderungen werden ab jetzt automatisch abgeglichen.');
    startLiveSync();
  } catch (error) {
    setMessage(readableError(error), true);
    if (error && error.message === 'FIREBASE_REMOTE_CHANGED') {
      try { await checkUnlinkedAccount(); } catch { /* Status ist bereits gesetzt. */ }
    }
  } finally {
    busy = false;
    renderPanel();
  }
}

async function resolveConflict(useCloud) {
  if (!currentUser || !remoteEnvelope || busy) return;
  const uid = currentUser.uid;
  busy = true;
  renderPanel();
  try {
    const latest = await readRemote(uid);
    if (!latest.snapshot.exists()) throw new Error('Das Firebase-Dokument ist nicht mehr vorhanden.');
    const valid = validateFirestoreEnvelope(latest.envelope);
    if (!valid.ok) throw new Error(valid.reason);
    if (useCloud) {
      if (!confirm('Den aktuellen Firebase-Stand übernehmen? Der lokale Stand wird vorher gesichert.')) return;
      await restoreCloud(latest.envelope, uid);
      remoteEnvelope = latest.envelope;
      remoteSignature = latest.signature;
      setMessage('Firebase-Stand übernommen; der vorherige lokale Stand ist gesichert.');
    } else {
      if (!confirm('Den lokalen Stand in Firebase speichern und dortige Änderungen überschreiben?')) return;
      const envelope = await writeLocalToCloud(latest.signature, uid);
      remoteEnvelope = envelope;
      remoteSignature = { exists: true, hash: envelope.hash, version: envelope.revision };
      setMessage('Lokaler Stand ist jetzt der Firebase-Stand.');
    }
    conflict = false;
    startLiveSync();
  } catch (error) {
    conflict = true;
    setMessage(readableError(error), true);
  } finally {
    busy = false;
    renderPanel();
  }
}

async function disconnectThisDevice() {
  if (!confirm('Firebase-Sync auf diesem Gerät stoppen? Die lokalen Daten und der Firebase-Datensatz bleiben erhalten. Ältere Dropbox-/Drive-Synchronisierung wird nicht automatisch wieder aktiviert.')) return;
  stopDocumentListener();
  localStorage.setItem(KEY_ACTIVE, '0');
  localStorage.removeItem(KEY_UID);
  localStorage.removeItem(KEY_BASELINE);
  localStorage.setItem(KEY_MANAGED, '1');
  remoteEnvelope = null;
  remoteSignature = null;
  conflict = false;
  setMessage('Firebase-Sync auf diesem Gerät gestoppt. Lokale und Cloud-Daten bleiben bestehen.');
  if (currentUser) await signOut(auth).catch(() => {});
  renderPanel();
}

// In der Android-App (Capacitor) sperrt Google die Anmeldung in der WebView.
// Dort meldet das native Plugin an und gibt nur das ID-Token an Firebase im Web weiter.
function nativeAuth() {
  const cap = window.Capacitor;
  return cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.FirebaseAuthentication || null;
}

async function signIn() {
  if (!auth) return;
  const nat = nativeAuth();
  if (nat) {
    try {
      const result = await nat.signInWithGoogle({ skipNativeAuth: true });
      const idToken = result && result.credential && result.credential.idToken;
      if (!idToken) throw new Error('Keine Anmeldung erhalten.');
      await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    } catch (error) {
      setMessage(readableError(error), true);
      renderPanel();
    }
    return;
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    // Auch am Handy zuerst das Anmeldefenster: Die Weiterleitung kommt in aktuellen Browsern
    // nicht zurueck, weil github.io und firebaseapp.com verschiedene Adressen sind.
    await signInWithPopup(auth, provider);
  } catch (error) {
    const code = error && error.code;
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      try { await signInWithRedirect(auth, provider); return; } catch (e) { error = e; }
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') { renderPanel(); return; }
    setMessage(readableError(error), true);
    renderPanel();
  }
}

async function handlePanelClick(event) {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.id === 'fb-login') await signIn();
  else if (target.id === 'fb-signout') { const nat = nativeAuth(); if (nat) await nat.signOut().catch(() => {}); await signOut(auth).catch(error => setMessage(readableError(error), true)); }
  else if (target.id === 'fb-start-cloud') await connectUsingCloud();
  else if (target.id === 'fb-start-local') await connectUsingLocal();
  else if (target.id === 'fb-conflict-cloud') await resolveConflict(true);
  else if (target.id === 'fb-conflict-local') await resolveConflict(false);
  else if (target.id === 'fb-unlink') await disconnectThisDevice();
  else if (target.id === 'fb-retry-init') await initializeFirebase();
}

async function initializeFirebase() {
  firebaseError = '';
  firebaseReady = false;
  renderPanel();
  try {
    if (window.SP?.ready) await window.SP.ready;
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    firestore = getFirestore(app);
    await setPersistence(auth, browserLocalPersistence);
    await getRedirectResult(auth);
    onAuthStateChanged(auth, async user => {
      currentUser = user;
      conflict = false;
      remoteError = '';
      remoteEnvelope = null;
      remoteSignature = null;
      remoteExists = false;
      if (!user) {
        stopDocumentListener();
        userMessage = '';
        renderPanel();
        return;
      }
      const boundUid = localStorage.getItem(KEY_UID);
      if (boundUid && boundUid !== user.uid) {
        stopDocumentListener();
        userMessage = '';
        renderPanel();
        return;
      }
      if (linkedToCurrentUser()) {
        userMessage = 'Firebase-Konto erkannt; starte den automatischen Abgleich …';
        renderPanel();
        startLiveSync();
      } else {
        userMessage = '';
        renderPanel();
        await checkUnlinkedAccount();
      }
    }, error => {
      firebaseError = readableError(error);
      renderPanel();
    });
    firebaseReady = true;
    renderPanel();
  } catch (error) {
    firebaseError = readableError(error);
    renderPanel();
  }
}

function addStyles() {
  const style = document.createElement('style');
  style.textContent = '#fb-sync{margin:16px 0 20px;padding:14px;border:1px solid var(--bd,#bbb);border-radius:12px;background:var(--bg,#fff);color:var(--ink,#1b1b1b)}'
    + '#fb-sync h2{margin:4px 0 8px}#fb-sync p{margin:7px 0}#fb-sync-status{font-weight:600}#fb-sync-status[data-error="true"]{color:#b00020}'
    + '#fb-sync .fb-sync-account{font-size:.9rem;opacity:.8}#fb-sync .fb-sync-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}'
    + '#fb-sync .fb-sync-actions button{min-height:40px;padding:6px 12px;border-radius:9px}#fb-sync .fb-sync-note{font-size:.85rem;opacity:.82}';
  document.head.appendChild(style);
}

addStyles();
ensurePanelObserver();
mountPanel();
window.addEventListener('storage', () => void pollLocalChanges());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (pendingRemote && !isEditingPlannerInput()) {
      const pending = pendingRemote;
      pendingRemote = null;
      void reconcileRemote(pending.envelope, pending.signature);
    } else void pollLocalChanges();
  }
});
document.addEventListener('focusout', () => {
  if (pendingRemote) {
    const pending = pendingRemote;
    pendingRemote = null;
    setTimeout(() => void reconcileRemote(pending.envelope, pending.signature), 200);
  } else setTimeout(() => void pollLocalChanges(), 50);
});
setInterval(() => void pollLocalChanges(), 15000);

void initializeFirebase();
