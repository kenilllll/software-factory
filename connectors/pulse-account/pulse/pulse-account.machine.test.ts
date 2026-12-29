/** Proves the pulseAccount port fetches projects and people from Pulse. */
import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { PulseRefused } from '#contracts/ports/accounts/pulse-account.ts';
import { pulseAccount } from './pulse-account.ts';
import { serve } from './pulse-account-rig.ts';

function mockPulse(
  t: TestContext,
  handler: (method: string, url: string, auth: string | undefined) => object,
): Promise<{ url: string }> {
  return serve(t, (req, res) => {
    const result = handler(req.method ?? 'GET', req.url ?? '/', req.headers.authorization);
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(result));
  });
}

test('projects() returns list of projects from GET /api/projects', async (t) => {
  const { url } = await mockPulse(t, (method, path) => {
    assert.equal(method, 'GET');
    assert.equal(path, '/api/projects');
    return { projects: [{ id: 'p1', name: 'Project One', budget: 9 }] };
  });
  const projects = await pulseAccount().projects({ url, token: 'secret' });
  assert.deepEqual(projects, [{ id: 'p1', name: 'Project One' }]);
});

test('people() returns members from GET /api/projects/{id}/members', async (t) => {
  const { url } = await mockPulse(t, (method, path) => {
    assert.equal(method, 'GET');
    assert.equal(path, '/api/projects/p1/members');
    return { members: [{ id: 'u1', name: 'Ana' }] };
  });
  const people = await pulseAccount().people({ url, token: 'secret' }, 'p1');
  assert.deepEqual(people, [{ id: 'u1', name: 'Ana' }]);
});

test('people() accepts member with { user: { id, name } }', async (t) => {
  const { url } = await mockPulse(t, () => ({
    members: [{ user: { id: 'u2', name: 'Bo' } }],
  }));
  const people = await pulseAccount().people({ url, token: 'x' }, 'p1');
  assert.deepEqual(people, [{ id: 'u2', name: 'Bo' }]);
});

test('people() accepts member with { userId, name }', async (t) => {
  const { url } = await mockPulse(t, () => ({
    members: [{ userId: 'u3', name: 'Cid' }],
  }));
  const people = await pulseAccount().people({ url, token: 'x' }, 'p1');
  assert.deepEqual(people, [{ id: 'u3', name: 'Cid' }]);
});

test('people() refuses when member has no matching shape', async (t) => {
  const { url } = await mockPulse(t, () => ({ members: [{ email: 'x@y.z' }] }));
  await assert.rejects(pulseAccount().people({ url, token: 'x' }, 'p1'), PulseRefused);
});
