/** Proves ordinary cards have no blockers, may change anywhere, and proper requester. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { connect } from '../fake-pulse.ts';
import { ordinary } from './ordinary-rig.ts';

test('ordinary card has no blockers', async (t) => {
  const { source } = await connect(t, [ordinary('Do something')]);
  const tickets = await source.list();
  assert.deepEqual(tickets[0]?.blockedBy, []);
});

test('ordinary card may change anywhere', async (t) => {
  const { source } = await connect(t, [ordinary('Do something')]);
  const tickets = await source.list();
  assert.deepEqual(tickets[0]?.allowedPaths, ['**']);
});

test('ordinary card body is the card text', async (t) => {
  const { source } = await connect(t, [ordinary('Task')]);
  const tickets = await source.list();
  assert.equal(tickets[0]?.body, 'Just a task');
});

test('ordinary card requester is creator email from people map', async (t) => {
  const { source } = await connect(t, [ordinary('Task')]);
  const tickets = await source.list();
  assert.equal(tickets[0]?.requester, 'ana@factory.local');
});

test('ordinary card requester is pulse:creator name when unknown', async (t) => {
  const { source } = await connect(t, [
    ordinary('Task', { creator: { id: 'user-bo', name: 'Bo' } }),
  ]);
  const tickets = await source.list();
  assert.equal(tickets[0]?.requester, 'pulse:Bo');
});
