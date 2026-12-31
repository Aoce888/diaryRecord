import test from 'node:test';
import assert from 'node:assert/strict';
import { positiveInteger, pageFromInput, visiblePages } from '../src/lib/pagination.ts';

test('API pagination rejects invalid offsets and bounds requested page size', () => {
  for (const value of [null, '', '0', '-1', 'NaN', 'Infinity', '1.5', '1e4']) assert.equal(positiveInteger(value, 20, 100), 20);
  assert.equal(positiveInteger('9', 20, 100), 9);
  assert.equal(positiveInteger('999', 20, 100), 100);
  assert.equal(positiveInteger('9007199254740992', 20, 100), 20);
});

test('direct page entry handles boundaries, empty results and invalid input', () => {
  assert.equal(pageFromInput('2', 3), 2);
  assert.equal(pageFromInput('999', 3), 3);
  assert.equal(pageFromInput('0', 3), 1);
  assert.equal(pageFromInput('5', 0), 1);
  for (const value of ['', 'abc', '2.5', '-1']) assert.equal(pageFromInput(value, 10), null);
});

test('page navigation keeps both ends and selected page without duplicate page numbers', () => {
  assert.deepEqual(visiblePages(2, 3), [1, 2, 3]);
  assert.deepEqual(visiblePages(50, 100), [1, 'gap', 49, 50, 51, 'gap', 100]);
  assert.deepEqual(visiblePages(1, 0), [1]);
  for (const current of [1, 2, 3, 4, 50, 98, 99, 100]) {
    const pages = visiblePages(current, 100).filter(x => typeof x === 'number');
    assert.equal(pages[0], 1);
    assert.equal(pages.at(-1), 100);
    assert.ok(pages.includes(current));
    assert.equal(new Set(pages).size, pages.length);
  }
});
