import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('./v2/sync.js', import.meta.url), 'utf8');
const values = new Map([
  ['sync-anbieter', 'google'],
  ['sync-g-id', 'test-client-id'],
  ['planer-db', JSON.stringify({ fach: [], ereignis: [] })]
]);
const timeouts = [];
const listeners = {};
const overlayListeners = {};
let intervalCallback;
let tokenRequests = 0;
let reloads = 0;

const localStorage = {
  get length() { return values.size; },
  key(i) { return [...values.keys()][i] ?? null; },
  getItem(k) { return values.get(k) ?? null; },
  setItem(k, v) { values.set(k, String(v)); },
  removeItem(k) { values.delete(k); }
};
const overlay = {
  dataset: { mode: 'home' },
  querySelector() { return null; },
  querySelectorAll() { return []; },
  addEventListener(type, fn) { overlayListeners[type] = fn; },
  appendChild() {}
};
const google = { accounts: { oauth2: {
  initTokenClient(config) {
    return { requestAccessToken() {
      tokenRequests++;
      config.callback({ error: 'test_cancelled' });
    }};
  }
}}};
const document = {
  getElementById(id) { return id === 'ov' ? overlay : null; },
  createElement() { return { textContent: '', addEventListener() {} }; },
  addEventListener(type, fn) { listeners[type] = fn; },
  head: { appendChild() {} }
};
class MutationObserver { observe() {} }

const context = {
  window: { google }, google, document, localStorage,
  location: { origin: 'https://example.test', pathname: '/pwa/v2/', search: '', reload() { reloads++; } },
  sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  MutationObserver,
  setTimeout(fn) { timeouts.push(fn); return timeouts.length; },
  setInterval(fn) { intervalCallback = fn; return 1; },
  clearInterval() {},
  fetch: async () => { throw new Error('Unexpected network request in this test'); },
  URLSearchParams, Date, Math, JSON, String, Number, Object, Array, Promise, Error,
  console
};

vm.runInNewContext(source, context, { filename: 'sync.js' });
assert.equal(timeouts.length, 1, 'Google provider schedules one background startup sync');
timeouts[0]();
await new Promise(resolve => setImmediate(resolve));
assert.equal(tokenRequests, 0, 'background sync must not start Google OAuth');
assert.equal(reloads, 0, 'background auth failure must not reload the page');

intervalCallback();
await new Promise(resolve => setImmediate(resolve));
assert.equal(tokenRequests, 0, 'background retries remain paused until user action');

overlayListeners.click({ target: { closest: selector => selector === '#syab' ? {} : null } });
await new Promise(resolve => setImmediate(resolve));
assert.equal(tokenRequests, 1, 'explicit “Jetzt abgleichen” starts Google OAuth');
assert.equal(reloads, 0, 'manual auth attempt does not itself reload the page');
console.log('OK  Google OAuth starts only after explicit user action; background sync does not redirect or reload.');
