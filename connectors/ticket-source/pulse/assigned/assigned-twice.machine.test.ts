/** Proves two cards with one ticket id are a problem for whoever they are assigned to. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANA, card } from '../fake-card.ts';
import { connect } from '../fake-pulse.ts';

test('two assigned cards with one ticket id are both a problem', async (t) => {
  const { source } = await connect(t, [
    card('A-1', {}, { assigneeId: ANA }),
    card('A-1', {}, { id: 'other', assigneeId: ANA }),
    card('A-2', {}, { assigneeId: ANA }),
  ]);
  const assigned = await source.assignedTo(ANA);
  assert.equal(assigned.length, 3);
  assert.match(assigned[0]?.problem ?? '', /2 cards have this ticket id/);
  assert.match(assigned[1]?.problem ?? '', /2 cards have this ticket id/);
  assert.equal(assigned[2]?.problem, null);
});

test('an assigned card shares its id with a card of someone else', async (t) => {
  const { source } = await connect(t, [card('A-1', {}, { assigneeId: ANA }), card('A-1')]);
  const [assigned] = await source.assignedTo(ANA);
  assert.match(assigned?.problem ?? '', /2 cards have this ticket id/);
});
