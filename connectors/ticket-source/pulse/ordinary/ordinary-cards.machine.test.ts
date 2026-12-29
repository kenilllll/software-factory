/** Proves ordinary cards without Facts become tickets with generated ids and types. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { connect } from '../fake-pulse.ts';
import { ordinary } from './ordinary-rig.ts';

test('ordinary card id is P- plus first 8 chars of Pulse card id', async (t) => {
  const { source } = await connect(t, [ordinary('Buy milk', { id: 'abc12345xyz' })]);
  const tickets = await source.list();
  assert.equal(tickets[0]?.id, 'P-abc12345');
});

test('ordinary card title starting V1-074 uses that as ticket id', async (t) => {
  const { source } = await connect(t, [ordinary('V1-074 Some feature')]);
  const tickets = await source.list();
  assert.equal(tickets[0]?.id, 'V1-074');
});

test('ordinary card type is bug-fix when title contains bug', async (t) => {
  const { source } = await connect(t, [ordinary('Fix the bug in login')]);
  const tickets = await source.list();
  assert.equal(tickets[0]?.type, 'bug-fix');
});

test('ordinary card type is bug-fix when title contains fix', async (t) => {
  const { source } = await connect(t, [ordinary('Fix the login')]);
  const tickets = await source.list();
  assert.equal(tickets[0]?.type, 'bug-fix');
});

test('ordinary card type is bug-fix when tag says bug', async (t) => {
  const { source } = await connect(t, [ordinary('Login issue', { tags: ['bug'] })]);
  const tickets = await source.list();
  assert.equal(tickets[0]?.type, 'bug-fix');
});

test('ordinary card type is small-feature when no bug or fix', async (t) => {
  const { source } = await connect(t, [ordinary('Add new feature')]);
  const tickets = await source.list();
  assert.equal(tickets[0]?.type, 'small-feature');
});

test('an ordinary first word is not a ticket id, and the title stays whole', async (t) => {
  const { source } = await connect(t, [ordinary('Buy milk', { id: '11112222-x' })]);
  const [ticket] = await source.list();
  assert.equal(ticket?.id, 'P-11112222');
  assert.equal(ticket?.title, 'Buy milk');
});

for (const title of ['Add a prefix', 'Show debug output']) {
  test(`"${title}" is not a bug fix`, async (t) => {
    const { source } = await connect(t, [ordinary(title)]);
    assert.equal((await source.list())[0]?.type, 'small-feature');
  });
}

test('a card with two Facts sections is still refused', async (t) => {
  const description = 'Do it\n\n## Facts\n\n## Facts\n';
  const { source, logged } = await connect(t, [ordinary('A-9 Two', { description })]);
  assert.deepEqual(await source.list(), []);
  assert.match(logged.join('\n'), /it needs exactly one Facts section/);
});
