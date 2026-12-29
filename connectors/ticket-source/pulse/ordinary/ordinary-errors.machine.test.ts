/** Proves duplicate ids and empty descriptions make cards unreadable. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { card } from '../fake-card.ts';
import { connect } from '../fake-pulse.ts';

const ordinary = (id: string, title: string, description = 'Task') => ({
  id,
  title,
  description,
  status: 'NOT_STARTED' as const,
  creator: { id: 'user-ana', name: 'Ana' },
});

test('two ordinary cards with same id are both refused and logged', async (t) => {
  const { source, logged } = await connect(t, [
    ordinary('abc12345-1', 'Buy milk'),
    ordinary('abc12345-2', 'Buy milk'),
  ]);
  const tickets = await source.list();
  assert.equal(tickets.length, 0);
  assert.match(logged.join('\n'), /P-abc12345.*2 cards/);
});

test('card with empty description is refused with exact message', async (t) => {
  const { source, logged } = await connect(t, [ordinary('card-x1', 'Do it', '')]);
  const tickets = await source.list();
  assert.equal(tickets.length, 0);
  assert.match(
    logged.join('\n'),
    /This card has no description, so there is nothing to build from/,
  );
});

test('card with null description is refused with exact message', async (t) => {
  const plain = { id: 'card-x2', title: 'Task', description: null, status: 'NOT_STARTED' };
  const { source, logged } = await connect(t, [card('A-1'), card('A-2', {}, plain)]);
  const tickets = await source.list();
  assert.equal(tickets.length, 1);
  assert.match(
    logged.join('\n'),
    /This card has no description, so there is nothing to build from/,
  );
});

test('a description of only spaces counts as no description', async (t) => {
  const { source, logged } = await connect(t, [ordinary('card-x3', 'Do it', '  \n ')]);
  assert.deepEqual(await source.list(), []);
  assert.match(logged.join('\n'), /This card has no description/);
});
