/** Proves 401 and 403 become PulseRefused, and the token is never in the error. */
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { PulseRefused } from '#contracts/ports/accounts/pulse-account.ts';
import { pulseAccount } from './pulse-account.ts';
import { serve } from './pulse-account-rig.ts';

for (const status of [401, 403]) {
  test(`${status} becomes PulseRefused without the token`, async (t) => {
    const { url } = await mockPulse(t, status, 'secret refused');
    const error = await pulseAccount()
      .people({ url, token: 'secret' }, 'p1')
      .catch((e: unknown) => e);
    assert.ok(error instanceof PulseRefused);
    assert.equal(error.message, 'Pulse did not accept this token');
  });
}

test('another failure is not blamed on the token', async (t) => {
  const error = await refusal(t, 500, 'secret broke');
  assert.equal(error.message, 'Pulse failed with status 500');
});

test('an answer that is not what we expect says so', async (t) => {
  const text = 'Pulse sent an answer the factory cannot read';
  assert.equal((await refusal(t, 200, 'not json')).message, text);
  assert.equal((await refusal(t, 200, '{"items":[]}')).message, text);
  assert.equal((await refusal(t, 200, '{"projects":[{"id":1}]}')).message, text);
});

for (const cause of [
  new TypeError('connect failed with secret'),
  new DOMException('took too long, secret', 'TimeoutError'),
]) {
  test(`a server that does not answer says so (${cause.name})`, async () => {
    const error = await pulseAccount({ fetch: () => Promise.reject(cause) })
      .projects({ url: 'http://127.0.0.1:9', token: 'secret' })
      .catch((e: unknown) => e);
    assert.ok(error instanceof PulseRefused);
    assert.equal(error.message, 'Pulse did not answer');
  });
}

async function refusal(t: TestContext, status: number, body: string): Promise<Error> {
  const { url } = await mockPulse(t, status, body);
  const error = await pulseAccount()
    .projects({ url, token: 'secret' })
    .catch((e: unknown) => e);
  assert.ok(error instanceof PulseRefused);
  assert.ok(!error.message.includes('secret'));
  return error;
}

function mockPulse(t: TestContext, status: number, body: string): Promise<{ url: string }> {
  return serve(t, (_, res) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(body);
  });
}
