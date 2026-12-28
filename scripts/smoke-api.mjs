#!/usr/bin/env node
/**
 * End-to-end API smoke test.
 * Usage: SMOKE_BASE_URL=http://127.0.0.1:8080 node scripts/smoke-api.mjs
 */

const base = (process.env.SMOKE_BASE_URL || 'http://127.0.0.1:8080').replace(
  /\/+$/,
  '',
);

let passed = 0;
const failures = [];

function check(condition, message, details = '') {
  if (condition) {
    passed += 1;
    console.log(`  ok  ${message}`);
    return;
  }
  failures.push(`${message}${details ? ` — ${details}` : ''}`);
  console.error(`FAIL  ${message}${details ? ` — ${details}` : ''}`);
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.cookie) headers.Cookie = options.cookie;
  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${base}${path}`, {
      body:
        options.body === undefined
          ? undefined
          : typeof options.body === 'string'
            ? options.body
            : JSON.stringify(options.body),
      headers,
      method: options.method || 'GET',
      redirect: 'manual',
    });
  } catch (error) {
    throw new Error(`Cannot reach ${base}${path}: ${error.message}`);
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  return { data, headers: response.headers, response, text };
}

function sessionCookie(response) {
  const raw = response.headers.get('set-cookie') || '';
  const match = /rainzen_session=([^;]+)/.exec(raw);
  return match ? `rainzen_session=${match[1]}` : null;
}

const suffix = `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
const alice = { password: 'password-alice-123', username: `smoke_a_${suffix}` };
const bob = { password: 'password-bob-123', username: `smoke_b_${suffix}` };
const validSnapshot = {
  sounds: {
    'light-rain': { oscillate: true, volume: 0.5 },
    wind: { volume: 0.35 },
  },
  version: 1,
};

console.log(`Smoke testing ${base}`);

// --- Pages & health -------------------------------------------------------
const health = await request('/api/health');
check(
  health.response.status === 200 && health.data?.ok === true,
  'GET /api/health returns 200 {ok:true}',
);

const pageEn = await request('/en');
check(
  pageEn.response.status === 200 &&
    pageEn.text.includes('<html lang="en"') &&
    pageEn.text.includes('Sott'),
  'English page is prerendered at /en with lang="en"',
);

const pageZh = await request('/');
check(
  pageZh.response.status === 200 &&
    pageZh.text.includes('<html lang="zh-CN"') &&
    pageZh.text.includes('Sott · Tuned To Quiet'),
  'Chinese default page is prerendered at / with lang="zh-CN"',
);

const pageZhAlias = await request('/zh');
check(
  pageZhAlias.response.status === 200 &&
    pageZhAlias.text.includes('<html lang="zh-CN"'),
  'Chinese alias page is prerendered at /zh',
);

// --- Registration validation ---------------------------------------------
const badUsername = await request('/api/auth/register', {
  body: { password: 'password123', username: 'ab' },
  method: 'POST',
});
check(
  badUsername.response.status === 400 &&
    badUsername.data?.error === 'INVALID_USERNAME',
  'register rejects short usernames',
);

const badPassword = await request('/api/auth/register', {
  body: { password: 'short', username: `u_${suffix}` },
  method: 'POST',
});
check(
  badPassword.response.status === 400 &&
    badPassword.data?.error === 'INVALID_PASSWORD',
  'register rejects short passwords',
);

const wrongType = await request('/api/auth/register', {
  body: 'not json',
  headers: { 'Content-Type': 'text/plain' },
  method: 'POST',
});
check(
  wrongType.response.status === 415 &&
    wrongType.data?.error === 'UNSUPPORTED_MEDIA_TYPE',
  'non-JSON content type is rejected with 415',
);

const crossOrigin = await request('/api/auth/register', {
  body: alice,
  headers: { Origin: 'https://evil.example' },
  method: 'POST',
});
check(
  crossOrigin.response.status === 403 &&
    crossOrigin.data?.error === 'FORBIDDEN_ORIGIN',
  'cross-origin POST is rejected with 403',
);

// --- Register / session ---------------------------------------------------
const registered = await request('/api/auth/register', {
  body: alice,
  method: 'POST',
});
const aliceCookie = sessionCookie(registered.response);
const setCookie = registered.response.headers.get('set-cookie') || '';
check(
  registered.response.status === 201 &&
    registered.data?.user?.username === alice.username &&
    Boolean(aliceCookie),
  'register returns 201 and sets a session cookie',
);
check(
  /HttpOnly/i.test(setCookie) && /SameSite=Lax/i.test(setCookie),
  'session cookie is HttpOnly and SameSite=Lax',
  setCookie,
);
check(
  typeof registered.data?.token === 'undefined' &&
    typeof registered.data?.user?.password_hash === 'undefined',
  'register response does not expose tokens or password hashes',
);

const duplicate = await request('/api/auth/register', {
  body: alice,
  method: 'POST',
});
check(
  duplicate.response.status === 409 &&
    duplicate.data?.error === 'USERNAME_TAKEN',
  'duplicate username is rejected with 409',
);

const me = await request('/api/auth/me', { cookie: aliceCookie });
check(
  me.response.status === 200 && me.data?.user?.username === alice.username,
  'GET /api/auth/me returns the signed-in user',
);

const meAnon = await request('/api/auth/me');
check(
  meAnon.response.status === 401 && meAnon.data?.error === 'UNAUTHENTICATED',
  'GET /api/auth/me without cookie returns 401',
);

// Bob registers for ownership tests.
const bobReg = await request('/api/auth/register', {
  body: bob,
  method: 'POST',
});
const bobCookie = sessionCookie(bobReg.response);
check(Boolean(bobCookie), 'second user registered');

// --- Login ---------------------------------------------------------------
const wrongLogin = await request('/api/auth/login', {
  body: { password: 'definitely-wrong', username: alice.username },
  method: 'POST',
});
check(
  wrongLogin.response.status === 401 &&
    wrongLogin.data?.error === 'INVALID_CREDENTIALS',
  'login with wrong password returns 401 INVALID_CREDENTIALS',
);

const login = await request('/api/auth/login', {
  body: alice,
  method: 'POST',
});
const freshAliceCookie = sessionCookie(login.response);
check(
  login.response.status === 200 && Boolean(freshAliceCookie),
  'login succeeds and sets a fresh session cookie',
);

// --- Mix CRUD & validation ------------------------------------------------
const anonCreate = await request('/api/mixes', {
  body: { name: 'No auth', snapshot: validSnapshot },
  method: 'POST',
});
check(
  anonCreate.response.status === 401,
  'creating a mix without a session returns 401',
);

const badSnapshot = await request('/api/mixes', {
  body: {
    name: 'Bad',
    snapshot: { sounds: { 'not-a-sound': { volume: 0.5 } }, version: 1 },
  },
  cookie: freshAliceCookie,
  method: 'POST',
});
check(
  badSnapshot.response.status === 400 &&
    badSnapshot.data?.error === 'INVALID_SNAPSHOT',
  'invalid snapshot is rejected with 400 INVALID_SNAPSHOT',
);

const badName = await request('/api/mixes', {
  body: { name: '   ', snapshot: validSnapshot },
  cookie: freshAliceCookie,
  method: 'POST',
});
check(
  badName.response.status === 400 && badName.data?.error === 'INVALID_NAME',
  'blank mix name is rejected with 400 INVALID_NAME',
);

const tooLarge = await request('/api/mixes', {
  body: JSON.stringify({ name: 'x', snapshot: { pad: 'x'.repeat(70 * 1024) } }),
  cookie: freshAliceCookie,
  method: 'POST',
});
check(
  tooLarge.response.status === 413 &&
    tooLarge.data?.error === 'PAYLOAD_TOO_LARGE',
  'oversized request body is rejected with 413',
);

const created = await request('/api/mixes', {
  body: { name: 'Rainy focus', snapshot: validSnapshot },
  cookie: freshAliceCookie,
  method: 'POST',
});
const mixId = created.data?.mix?.id;
check(
  created.response.status === 201 &&
    typeof mixId === 'string' &&
    created.data?.mix?.name === 'Rainy focus' &&
    created.data.mix.snapshot.sounds['light-rain'].oscillate === true,
  'authenticated user creates a cloud mix',
);

const listA = await request('/api/mixes', { cookie: freshAliceCookie });
check(
  listA.response.status === 200 &&
    listA.data?.mixes?.length === 1 &&
    listA.data.mixes[0].id === mixId,
  'owner lists their cloud mixes',
);

const listB = await request('/api/mixes', { cookie: bobCookie });
check(
  listB.response.status === 200 && listB.data?.mixes?.length === 0,
  "another user's mix list does not include the mix",
);

const foreignPatch = await request(`/api/mixes/${mixId}`, {
  body: { name: 'Stolen' },
  cookie: bobCookie,
  method: 'PATCH',
});
check(
  foreignPatch.response.status === 404 &&
    foreignPatch.data?.error === 'MIX_NOT_FOUND',
  'another user cannot rename the mix (404)',
);

const foreignDelete = await request(`/api/mixes/${mixId}`, {
  cookie: bobCookie,
  method: 'DELETE',
});
check(
  foreignDelete.response.status === 404,
  'another user cannot delete the mix (404)',
);

const renamed = await request(`/api/mixes/${mixId}`, {
  body: {
    name: 'Renamed focus',
    snapshot: { sounds: { wind: { volume: 0.3 } }, version: 1 },
  },
  cookie: freshAliceCookie,
  method: 'PATCH',
});
check(
  renamed.response.status === 200 &&
    renamed.data?.mix?.name === 'Renamed focus' &&
    renamed.data.mix.snapshot.sounds.wind.volume === 0.3,
  'owner can rename and replace a cloud mix',
);

const remove = await request(`/api/mixes/${mixId}`, {
  cookie: freshAliceCookie,
  method: 'DELETE',
});
check(remove.response.status === 204, 'owner can delete a cloud mix');

const listAfter = await request('/api/mixes', { cookie: freshAliceCookie });
check(
  listAfter.response.status === 200 && listAfter.data?.mixes?.length === 0,
  'deleted mix no longer appears in the list',
);

// --- Synced settings ------------------------------------------------------
const settingsAnon = await request('/api/settings');
check(
  settingsAnon.response.status === 401,
  'GET /api/settings requires a session',
);

const settingsEmpty = await request('/api/settings', { cookie: aliceCookie });
check(
  settingsEmpty.response.status === 200 &&
    settingsEmpty.data?.settings === null,
  'new accounts have no synced settings yet',
);

const settingsPut = await request('/api/settings', {
  body: {
    settings: {
      alarmVolume: 0.6,
      artStyle: 'clay',
      globalVolume: 0.8,
      language: 'en',
      theme: 'light',
    },
  },
  cookie: aliceCookie,
  method: 'PUT',
});
check(
  settingsPut.response.status === 200 &&
    settingsPut.data?.settings?.artStyle === 'clay' &&
    settingsPut.data.settings.theme === 'light' &&
    settingsPut.data.settings.language === 'en',
  'owner can save synced settings',
);

const settingsGet = await request('/api/settings', { cookie: aliceCookie });
check(
  settingsGet.data?.settings?.globalVolume === 0.8 &&
    settingsGet.data.settings.artStyle === 'clay' &&
    settingsGet.data.settings.language === 'en',
  'saved settings are returned to the owner',
);

const settingsBad = await request('/api/settings', {
  body: { settings: { artStyle: 'pixel' } },
  cookie: aliceCookie,
  method: 'PUT',
});
check(
  settingsBad.response.status === 400 &&
    settingsBad.data?.error === 'INVALID_INPUT',
  'invalid settings payloads are rejected with 400',
);

const settingsBob = await request('/api/settings', { cookie: bobCookie });
check(
  settingsBob.response.status === 200 && settingsBob.data?.settings === null,
  "another user's settings stay isolated",
);

// --- Logout ---------------------------------------------------------------
const logout = await request('/api/auth/logout', {
  cookie: freshAliceCookie,
  method: 'POST',
});
check(logout.response.status === 204, 'logout returns 204');

const meAfterLogout = await request('/api/auth/me', {
  cookie: freshAliceCookie,
});
check(
  meAfterLogout.response.status === 401,
  'the session cookie is invalidated by logout',
);

const meStillLoggedIn = await request('/api/auth/me', { cookie: aliceCookie });
check(
  meStillLoggedIn.response.status === 200,
  'other sessions for the same user stay valid',
);

console.log(`\n${passed} checks passed, ${failures.length} failed.`);
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
