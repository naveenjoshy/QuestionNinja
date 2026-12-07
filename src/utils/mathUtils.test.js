import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMathHtml } from './mathUtils.js';

test('plain "<" and ">" in question text stay as typed, not read as tags', () => {
  const html = buildMathHtml('Find x if x<y and y>z');
  assert.match(html, /x&lt;y and y&gt;z/);
  assert.doesNotMatch(html, /<y/);
});

test('"<" inside a square root is escaped too', () => {
  assert.match(buildMathHtml('\\sqrt{x<2}'), /x&lt;2/);
});

test('$...$ formulas still become KaTeX markup', () => {
  assert.match(buildMathHtml('Solve $x^2$ now'), /class="katex"/);
});
