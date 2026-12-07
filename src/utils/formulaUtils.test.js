import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toInlineMath } from './formulaUtils.js';

test('wraps a formula in one pair of dollar signs', () => {
  assert.equal(toInlineMath('x^{2}'), '$x^{2}$');
});

test('joins a formula that spans lines onto one line', () => {
  assert.equal(toInlineMath('a +\n  b'), '$a + b$');
});

test('drops dollar signs so the paper does not see $$', () => {
  assert.equal(toInlineMath('$x$'), '$x$');
});
