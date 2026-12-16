const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const vm = require('node:vm');
const http = require('node:http');

function load(entry, mocks = {}) {
  const output = buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', write: false, packages: 'external' }).outputFiles[0].text;
  const module = { exports: {} };
  vm.runInNewContext(output, { module, exports: module.exports, require: name => mocks[name] ?? require(name), Buffer, console, setTimeout, clearTimeout, URL });
  return module.exports;
}

test('companion rejects cross-origin stop requests, wrong paths and rebound hosts', async () => {
  const { startCompanion } = load('src/companion.ts');
  let stops = 0;
  const server = await startCompanion('<html>client-token-only</html>', async () => { stops++; });
  try {
    const origin = new URL(server.url).origin;
    const page = await fetch(server.url);
    assert.equal(await page.text(), '<html>client-token-only</html>');
    assert.equal(page.headers.get('cache-control'), 'no-store');
    assert.equal(page.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(await new Promise((resolve, reject) => {
      http.get(server.url, { headers: { Host: 'attacker.test' } }, response => { response.resume(); resolve(response.statusCode); }).on('error', reject);
    }), 403);
    assert.equal((await fetch(server.url + '/stop', { method: 'POST', headers: { Origin: 'https://attacker.test' } })).status, 403);
    assert.equal((await fetch(server.url + '/stop', { method: 'POST' })).status, 403);
    assert.equal((await fetch(origin + '/stop', { method: 'POST', headers: { Origin: origin } })).status, 403);
    assert.equal(stops, 0);
    assert.equal((await fetch(server.url + '/stop', { method: 'POST', headers: { Origin: origin } })).status, 204);
    assert.equal(stops, 1);
  } finally { server.close(); }
});

test('backend exposes only client tokens and retries failed stops on the original session', async () => {
  let stopCalls = 0;
  let auth;
  class Agent {
    withStt() { return this; } withLlm() { return this; } withTts() { return this; }
    createSession() { return { start: async () => 'agent-id', stop: async () => { if (++stopCalls === 1) throw Error('retry'); } }; }
  }
  const sdk = { AgoraClient: class { constructor(config) { auth = config; } }, Agent, Area: { US: 'us' }, DeepgramSTT: class {}, MiniMaxTTS: class {}, OpenAI: class {}, ExpiresIn: { seconds: x => x } };
  const tokens = { RtcTokenBuilder: { buildTokenWithRtm: () => 'rtc-client-token' }, RtmTokenBuilder: { buildToken: () => 'rtm-client-token' }, RtcRole: { PUBLISHER: 1 } };
  const { AgoraBackendClient } = load('src/backend.ts', { 'agora-agents': sdk, 'agora-token': tokens });
  const client = new AgoraBackendClient({ appId: 'a'.repeat(32), appCertificate: 'b'.repeat(32), customerId: 'customer-id-private', customerSecret: 'customer-secret-private', geofence: 'us', agentUid: '123' });
  const result = await client.startSession('Explain', { fileName: 'app.ts' });
  assert.equal(auth.customerSecret, 'customer-secret-private');
  const serialized = JSON.stringify(result);
  for (const secret of ['b'.repeat(32), 'customer-id-private', 'customer-secret-private', 'stopAuth', 'stopUrl', Buffer.from('customer-id-private:customer-secret-private').toString('base64')]) assert.ok(!serialized.includes(secret));
  assert.equal(result.session.clientToken, 'rtc-client-token');
  await assert.rejects(client.stopSession(), /retry/);
  await client.stopSession();
  assert.equal(stopCalls, 2);
});

test('credential prompts use SecretStorage and clearing removes stored credentials', async () => {
  const commands = new Map();
  const saved = new Map();
  const entered = ['b'.repeat(32), 'customer-id-private', 'customer-secret-private'];
  const vscode = {
    commands: { registerCommand: (name, callback) => { commands.set(name, callback); return { dispose() {} }; } },
    window: { showInputBox: async options => { assert.equal(options.password, true); return entered.shift(); } },
  };
  const extension = load('src/extension.ts', { vscode });
  extension.activate({ subscriptions: [], secrets: { get: async key => saved.get(key), store: async (key, value) => saved.set(key, value), delete: async key => saved.delete(key) } });
  await commands.get('agoraMentor.configureCredentials')();
  assert.equal(saved.get('agoraMentor.appCertificate'), 'b'.repeat(32));
  assert.equal(saved.get('agoraMentor.customerSecret'), 'customer-secret-private');
  saved.set('agoraMentor.providerKeys', JSON.stringify(['agoraMentor.provider.llm.openai.apiKey']));
  saved.set('agoraMentor.provider.llm.openai.apiKey', 'private-provider-key');
  await commands.get('agoraMentor.clearCredentials')();
  assert.equal(saved.size, 0);
});
