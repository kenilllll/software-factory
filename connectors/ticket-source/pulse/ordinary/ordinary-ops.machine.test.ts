/** Proves get, comment, close work for ordinary cards the same as Facts cards. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANA } from '../fake-card.ts';
import { connect } from '../fake-pulse.ts';

const ordinary = (title: string, changes = {}) => ({
  id: `card-${title.replace(/\s/g, '-')}`,
  title,
  description: 'Task',
  status: 'NOT_STARTED' as const,
  creator: { id: ANA, name: 'Ana' },
  ...changes,
});

test('get() finds ordinary card by its generated id', async (t) => {
  const { source } = await connect(t, [ordinary('Buy milk', { id: 'abc12345-77' })]);
  const ticket = await source.get('P-abc12345');
  assert.equal(ticket.id, 'P-abc12345');
  assert.equal(ticket.title, 'Buy milk');
});

test('comment() writes to ordinary card by its generated id', async (t) => {
  const { source, writes } = await connect(t, [ordinary('Buy milk', { id: 'abc12345-77' })]);
  await source.comment('P-abc12345', 'ana', 'note');
  assert.equal(writes().length, 1);
  assert.match(writes()[0]?.route ?? '', /abc12345-77/);
});

test('close() marks ordinary card as COMPLETED', async (t) => {
  const { source, writes } = await connect(t, [ordinary('Buy milk', { id: 'abc12345-77' })]);
  await source.close('P-abc12345');
  assert.equal(writes().length, 1);
  assert.deepEqual(writes()[0]?.body, { status: 'COMPLETED' });
});

test('ordinary card moved to COMPLETED leaves assignedTo at once', async (t) => {
  const c = ordinary('Buy milk', { id: 'abc12345-77' });
  const { source } = await connect(t, [{ ...c, assigneeId: ANA }]);
  assert.equal((await source.assignedTo(ANA)).length, 1);
  await source.close('P-abc12345');
  assert.equal((await source.assignedTo(ANA)).length, 0);
});
