import test from 'node:test';
import assert from 'node:assert/strict';
import { ipaErrorDiagnostic, createSingleFlight, ipaErrorMessage, uploadIpa } from '../../src/features/ipa/request-policy.ts';

const makeError = (message, status, code) => Object.assign(new Error(message), { status, code });

test('Chivox upload uses its own authenticated mode without changing contrast default',async()=>{
  let sent;
  const response=await uploadIpa('http://example.test/',new FormData(),'unit-token',makeError,async(url,options)=>{
    sent={url,options};return {ok:true,status:200,json:async()=>({provider:'CHIVOX'})};
  },'chivox');
  assert.equal(sent.url,'http://example.test/api/v1/ipa/reference?mode=chivox');
  assert.equal(sent.options.headers.Authorization,'Bearer unit-token');
  assert.equal(response.provider,'CHIVOX');
  assert.match(ipaErrorMessage(makeError('failed',503,'CHIVOX_AUTH_REJECTED')),/Chivox/);
  assert.match(ipaErrorMessage(makeError('failed',503,'CHIVOX_QUOTA_EXHAUSTED')),/hết lượt/);
});

test('multipart upload sends JWT and lets fetch set boundary; preserves engine error codes', async () => {
  let sent;
  const form = new FormData();
  form.append('targetText', 'ship');
  await assert.rejects(uploadIpa('http://example.test/', form, 'fixture-token', makeError, async (url, options) => {
    sent = { url, options };
    return new Response(JSON.stringify({ code: 'IPA_ENGINE_BUSY', message: 'IPA_ENGINE_BUSY' }), { status: 503 });
  }), error => error.status === 503 && error.code === 'IPA_ENGINE_BUSY');
  assert.equal(sent.url, 'http://example.test/api/v1/ipa/reference?mode=contrast');
  assert.equal(sent.options.body, form);
  assert.equal(sent.options.headers.Authorization, 'Bearer fixture-token');
  assert.equal(sent.options.headers['Content-Type'], undefined);
});

test('malformed successful JSON is not mislabeled as a Wi-Fi/network failure', async () => {
  await assert.rejects(uploadIpa('http://example.test', new FormData(), 'fixture', makeError,
    async () => new Response('<html>wrong server</html>', { status: 200 })),
    error => error.code === 'IPA_ENGINE_INVALID_RESPONSE');
  await assert.rejects(uploadIpa('http://example.test', new FormData(), 'fixture', makeError,
    async () => { throw new TypeError('Network request failed'); }), error => error.code === 'NETWORK_ERROR');
});

test('same authenticated recording shares one in-flight operation across effect replays', async () => {
  const run = createSingleFlight();
  let resolve, calls = 0;
  const operation = () => { calls++; return new Promise(done => { resolve = done; }); };
  const first = run('user1/ship/take1', operation);
  const second = run('user1/ship/take1', operation);
  assert.equal(first, second);
  await Promise.resolve();
  assert.equal(calls, 1);
  resolve('real-response-placeholder');
  assert.equal(await second, 'real-response-placeholder');
  assert.equal(await run('user1/ship/take1', async () => 'retry'), 'retry');
});

test('failures are not cached and a different user/word/recording is not merged', async () => {
  const run = createSingleFlight();
  await assert.rejects(run('a', async () => { throw new Error('offline'); }));
  assert.equal(await run('a', async () => 2), 2);
  const values = await Promise.all([run('b', async () => 3), run('c', async () => 4)]);
  assert.deepEqual(values, [3, 4]);
});

test('auth, disabled route, busy engine, decoder and network give different actionable messages', () => {
  assert.match(ipaErrorMessage({ status: 401 }), /đăng nhập lại/);
  assert.match(ipaErrorMessage({ status: 404 }), /chưa bật/);
  assert.match(ipaErrorMessage({ status: 503, message: 'IPA_ENGINE_BUSY' }), /bản ghi khác/);
  assert.match(ipaErrorMessage({ status: 503, message: 'IPA_ENGINE_OFFLINE' }), /bật engine/);
  assert.match(ipaErrorMessage({ status: 503, message: 'IPA_DECODER_UNAVAILABLE' }), /FFmpeg/);
  assert.match(ipaErrorMessage({ code: 'NETWORK_ERROR' }), /Wi-Fi/);
  assert.match(ipaErrorMessage({ code: 'TIMEOUT' }), /quá lâu/);
  assert.match(ipaErrorMessage({ status: 413 }), /quá lớn/);
  assert.doesNotMatch(ipaErrorMessage(new Error('private-token')), /private-token/);
});

test('diagnostics distinguish response failures without exposing arbitrary exception text', () => {
  assert.equal(ipaErrorDiagnostic({code:'CHIVOX_INVALID_RESPONSE',status:503}), 'CHIVOX_INVALID_RESPONSE · HTTP 503');
  assert.equal(ipaErrorDiagnostic({code:'private-token@example.test',message:'secret',status:NaN}), 'UNKNOWN');
  assert.match(ipaErrorMessage({code:'IPA_SCORING_VERSION_MISMATCH'}), /khác phiên bản/);
  assert.doesNotMatch(ipaErrorMessage({code:'CHIVOX_INVALID_RESPONSE'}), /khởi động lại Backend/);
});
