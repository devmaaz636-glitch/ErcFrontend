const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const babel = require('@babel/core');
const fs = require('node:fs');
const path = require('node:path');

// The app files are ES modules; load this one as CommonJS for the test.
const source = fs.readFileSync(path.join(__dirname, '../src/lib/secureStorage.js'), 'utf8');
const { code } = babel.transformSync(source, {
  plugins: ['@babel/plugin-transform-modules-commonjs'],
  babelrc: false,
  configFile: false,
});
const mod = { exports: {} };
new Function('module', 'exports', code)(mod, mod.exports);
const { createSecureStorage } = mod.exports;

function fakeSecure({ failWrites = false } = {}) {
  const data = new Map();
  return {
    data,
    getItemAsync: async (k) => (data.has(k) ? data.get(k) : null),
    setItemAsync: async (k, v) => {
      if (failWrites) throw new Error('keychain unavailable');
      if (!/^[A-Za-z0-9._-]+$/.test(k)) throw new Error(`bad key ${k}`);
      if (v.length > 2048) throw new Error('value too large');
      data.set(k, v);
    },
    deleteItemAsync: async (k) => void data.delete(k),
  };
}
function fakeLegacy(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: async (k) => (data.has(k) ? data.get(k) : null),
    setItem: async (k, v) => void data.set(k, v),
    removeItem: async (k) => void data.delete(k),
  };
}
const KEY = 'firebase:authUser:AIza:[DEFAULT]';

describe('secure login storage', () => {
  it('stores a value bigger than the 2 KB limit and reads it back', async () => {
    const secure = fakeSecure();
    const legacy = fakeLegacy();
    const store = createSecureStorage(secure, legacy);
    const big = 'x'.repeat(5000) + '{"token":"abc"}';
    await store.setItem(KEY, big);
    assert.equal(await store.getItem(KEY), big);
    assert.equal(legacy.data.size, 0, 'nothing left in plain storage');
    assert.ok([...secure.data.keys()].every((k) => /^[A-Za-z0-9._-]+$/.test(k)));
  });

  it('shrinks cleanly when a shorter value replaces a longer one', async () => {
    const secure = fakeSecure();
    const store = createSecureStorage(secure, fakeLegacy());
    await store.setItem(KEY, 'y'.repeat(6000));
    await store.setItem(KEY, 'short');
    assert.equal(await store.getItem(KEY), 'short');
    assert.equal(secure.data.size, 2, 'one chunk plus the count');
  });

  it('moves an existing plain-storage login into secure storage once', async () => {
    const secure = fakeSecure();
    const legacy = fakeLegacy({ [KEY]: 'old-session' });
    const store = createSecureStorage(secure, legacy);
    assert.equal(await store.getItem(KEY), 'old-session');
    assert.equal(legacy.data.has(KEY), false);
    assert.equal(await store.getItem(KEY), 'old-session');
  });

  it('removes everything on sign-out', async () => {
    const secure = fakeSecure();
    const legacy = fakeLegacy();
    const store = createSecureStorage(secure, legacy);
    await store.setItem(KEY, 'z'.repeat(4000));
    await store.removeItem(KEY);
    assert.equal(await store.getItem(KEY), null);
    assert.equal(secure.data.size, 0);
  });

  it('keeps the login in plain storage if secure storage fails, so nobody is logged out', async () => {
    const legacy = fakeLegacy();
    const store = createSecureStorage(fakeSecure({ failWrites: true }), legacy);
    await store.setItem(KEY, 'session');
    assert.equal(await store.getItem(KEY), 'session');
  });

  it('treats a half-written value as signed out', async () => {
    const secure = fakeSecure();
    const store = createSecureStorage(secure, fakeLegacy());
    await store.setItem(KEY, 'w'.repeat(5000));
    await secure.deleteItemAsync([...secure.data.keys()].find((k) => k.endsWith('.1')));
    assert.equal(await store.getItem(KEY), null);
  });
});
