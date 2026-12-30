// Zusatz: Google-Anmeldung im Browser per Fenster statt Weiterleitung.
// Handy-Chrome blockiert die Weiterleitung zwischen github.io und firebaseapp.com, die Anmeldung kam nicht zurueck.
// Android-App (native Anmeldung) und firebase-sync.js bleiben unveraendert.
// Rueckgaengig machen: die Zeile mit login-popup.js in index.html entfernen.
import { getApp, getApps } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { GoogleAuthProvider, getAuth, signInWithPopup, signInWithRedirect } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';

function nativ() {
  const c = window.Capacitor;
  return !!(c && c.isNativePlatform && c.isNativePlatform());
}
function meldung(text) {
  const s = document.getElementById('fb-sync-status');
  if (s) { s.textContent = text; s.dataset.error = 'true'; }
}

document.addEventListener('click', async event => {
  const knopf = event.target.closest && event.target.closest('#fb-login');
  if (!knopf || nativ() || !getApps().length) return;
  event.stopPropagation();
  event.preventDefault();
  const auth = getAuth(getApp());
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    const code = error && error.code;
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      try { await signInWithRedirect(auth, provider); return; } catch (e) { error = e; }
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
    meldung((error && error.message) || 'Anmeldung fehlgeschlagen.');
  }
}, true);
