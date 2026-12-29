/** Proves assignedTo() returns open cards for a person, reading fresh each time. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANA, card } from '../fake-card.ts';
import { connect } from '../fake-pulse.ts';

test('assignedTo() returns cards where assigneeId matches the person', async (t) => {
  const { source } = await connect(t, [
    card('A-1', {}, { assigneeId: ANA }),
    card('A-2', {}, { assigneeId: 'user-bo' }),
  ]);
  const assigned = await source.assignedTo(ANA);
  assert.deepEqual(
    assigned.map((c) => c.ticketId),
    ['A-1'],
  );
});

test('assignedTo() returns cards where assignees[] contains the person', async (t) => {
  const { source } = await connect(t, [
    card('A-1', {}, { assignees: [{ id: ANA }, { id: 'user-bo' }] }),
  ]);
  const assigned = await source.assignedTo(ANA);
  assert.deepEqual(
    assigned.map((c) => c.ticketId),
    ['A-1'],
  );
});

test('assignedTo() skips COMPLETED cards', async (t) => {
  const { source } = await connect(t, [
    card('A-1', {}, { assigneeId: ANA, status: 'COMPLETED' }),
    card('A-2', {}, { assigneeId: ANA }),
  ]);
  const assigned = await source.assignedTo(ANA);
  assert.deepEqual(
    assigned.map((c) => c.ticketId),
    ['A-2'],
  );
});

test('assignedTo() skips the 5-second memory and reads fresh', async (t) => {
  const { source, asked, state } = await connect(t, [card('A-1')]);
  await source.list();
  assert.equal(asked.length, 1);
  await source.assignedTo(ANA);
  assert.equal(asked.length, 2);
  state.now += 3_000;
  await source.list();
  assert.equal(asked.length, 2);
  await source.assignedTo(ANA);
  assert.equal(asked.length, 3);
});

test('assignedTo() names the problem of a card that cannot be read', async (t) => {
  const plain = { id: 'abc12345xyz', title: 'Buy milk', description: null, assigneeId: ANA };
  const { source } = await connect(t, [card('A-1', {}, plain)]);
  const [assigned, ...more] = await source.assignedTo(ANA);
  assert.equal(more.length, 0);
  assert.equal(assigned?.ticketId, 'P-abc12345');
  assert.equal(assigned?.title, 'Buy milk');
  assert.match(
    assigned?.problem ?? '',
    /This card has no description, so there is nothing to build from\.$/,
  );
});
