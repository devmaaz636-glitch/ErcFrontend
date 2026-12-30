const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { loadEsm } = require('./helpers/loadEsm');

// A fake server: the first N calls to a path can be forced to 401.
function setup({ currentUser = true, tokenError = null } = {}) {
  const calls = [];
  const state = { signOut: 0, cleared: 0, reset: [], tokenRequests: 0, fail401: new Set() };
  const auth = {
    currentUser: currentUser
      ? {
          getIdToken: async () => {
            state.tokenRequests += 1;
            if (tokenError) throw tokenError;
            return 'fresh-token';
          },
        }
      : null,
  };
  const { api } = loadEsm('src/lib/api.js', {
    'expo-constants': { default: { expoConfig: {} } },
    'firebase/auth': { signOut: async () => { state.signOut += 1; } },
    './firebase': { auth },
    './keepSignedIn': { clearKeepSignedIn: async () => { state.cleared += 1; } },
    './navigationRef': { resetToSignIn: (params) => state.reset.push(params) },
  });
  api.defaults.adapter = async (config) => {
    const token = config.headers.Authorization || (config.headers.get && config.headers.get('Authorization'));
    calls.push({ url: config.url, token });
    const unauthorised = state.fail401.has(config.url) && token !== 'Bearer fresh-token';
    const forced = state.fail401.has(`always:${config.url}`);
    if (unauthorised || forced) {
      const error = new Error('Request failed with status code 401');
      error.config = config;
      error.response = { status: 401, data: { error: 'UNAUTHORIZED' }, config };
      throw error;
    }
    return { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config };
  };
  return { api, calls, state };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

describe('API client session handling', () => {
  it('retries once with a fresh token after a 401 and succeeds', async () => {
    const { api, calls, state } = setup();
    state.fail401.add('/api/me');
    const res = await api.get('/api/me', { headers: { Authorization: 'Bearer old' } });
    assert.equal(res.data.ok, true);
    assert.equal(state.tokenRequests, 1);
    assert.deepEqual(calls.map((c) => c.token), ['Bearer old', 'Bearer fresh-token']);
    assert.equal(state.signOut, 0, 'the person stays signed in');
    assert.deepEqual(state.reset, []);
  });

  it('ends the session when the fresh token is refused too', async () => {
    const { api, calls, state } = setup();
    state.fail401.add('always:/api/me');
    await assert.rejects(api.get('/api/me', { headers: { Authorization: 'Bearer old' } }), (e) => e.response.status === 401);
    assert.equal(calls.length, 2, 'only one retry, no loop');
    assert.equal(state.signOut, 1);
    assert.equal(state.cleared, 1, 'the keep-me-signed-in flag is cleared');
    assert.deepEqual(state.reset, [{ sessionEnded: true }]);
  });

  it('ends the session when Firebase cannot issue a token (account removed)', async () => {
    const { api, state } = setup({ tokenError: Object.assign(new Error('gone'), { code: 'auth/user-token-expired' }) });
    state.fail401.add('/api/me');
    await assert.rejects(api.get('/api/me', { headers: { Authorization: 'Bearer old' } }));
    assert.equal(state.signOut, 1);
    assert.deepEqual(state.reset, [{ sessionEnded: true }]);
  });

  it('does not sign anyone out for a 401 on a request that sent no token', async () => {
    const { api, state } = setup();
    state.fail401.add('/api/auth/login');
    await assert.rejects(api.get('/api/auth/login'));
    assert.equal(state.signOut, 0);
    assert.equal(state.tokenRequests, 0);
  });

  it('does not sign out when nobody is signed in', async () => {
    const { api, state } = setup({ currentUser: false });
    state.fail401.add('/api/me');
    await assert.rejects(api.get('/api/me', { headers: { Authorization: 'Bearer old' } }));
    assert.equal(state.signOut, 0);
  });

  it('only signs out once when several requests fail together', async () => {
    const { api, state } = setup();
    state.fail401.add('always:/a');
    state.fail401.add('always:/b');
    state.fail401.add('always:/c');
    await Promise.allSettled(['/a', '/b', '/c'].map((u) => api.get(u, { headers: { Authorization: 'Bearer old' } })));
    await sleep(10);
    assert.equal(state.signOut, 1);
    assert.equal(state.reset.length, 1);
  });

  it('passes other errors through untouched', async () => {
    const { api, state } = setup();
    api.defaults.adapter = async (config) => {
      const error = new Error('Request failed with status code 403');
      error.config = config;
      error.response = { status: 403, data: { error: 'FORBIDDEN' }, config };
      throw error;
    };
    await assert.rejects(api.get('/api/x', { headers: { Authorization: 'Bearer old' } }), (e) => e.response.status === 403);
    assert.equal(state.signOut, 0);
    assert.equal(state.tokenRequests, 0);
  });
});
