/** Proves an assigned card is ready whether NOT_STARTED or IN_PROGRESS. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANA, card } from '../fake-card.ts';
import { connect } from '../fake-pulse.ts';

test('assigned card with NOT_STARTED status is ready', async (t) => {
  const { source } = await connect(t, [
    card('A-1', {}, { assigneeId: ANA, status: 'NOT_STARTED' }),
  ]);
  const ticket = await source.get('A-1');
  assert.equal(ticket.status, 'ready');
});

test('assigned card with IN_PROGRESS status is ready', async (t) => {
  const { source } = await connect(t, [
    card('A-1', {}, { assigneeId: ANA, status: 'IN_PROGRESS' }),
  ]);
  const ticket = await source.get('A-1');
  assert.equal(ticket.status, 'ready');
});

test('unassigned card with IN_PROGRESS status is todo', async (t) => {
  const { source } = await connect(t, [card('A-1', {}, { status: 'IN_PROGRESS' })]);
  const ticket = await source.get('A-1');
  assert.equal(ticket.status, 'todo');
});
