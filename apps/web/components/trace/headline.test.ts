import assert from 'node:assert/strict';
import test from 'node:test';
import { mmss } from './headline.ts';

test('formats seconds under a minute', () => {
  assert.equal(mmss(5), '0:05');
});

test('formats seconds under an hour', () => {
  assert.equal(mmss(3599), '59:59');
});

test('formats exactly one hour', () => {
  assert.equal(mmss(3600), '1:00:00');
});

test('formats hours, minutes and seconds', () => {
  assert.equal(mmss(3725.9), '1:02:05');
});

test('formats many hours', () => {
  assert.equal(mmss(43200), '12:00:00');
});

test('formats negative seconds as zero', () => {
  assert.equal(mmss(-3), '0:00');
});
