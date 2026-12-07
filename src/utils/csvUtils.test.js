import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanOptionText, parseCSV } from './csvUtils.js';

test('option text keeps numbers that start with a digit and a dot', () => {
  assert.equal(cleanOptionText('1.5 kg'), '1.5 kg');
  assert.equal(cleanOptionText('9.8 m/s2'), '9.8 m/s2');
});

test('option text drops a real label like "1." or "(b)"', () => {
  assert.equal(cleanOptionText('2) Paris'), 'Paris');
  assert.equal(cleanOptionText('a. Rome'), 'Rome');
  assert.equal(cleanOptionText('(b) Oslo'), 'Oslo');
});

test('parseCSV handles quoted commas and escaped quotes', () => {
  assert.deepEqual(parseCSV('a,"b,c","say ""hi"""\r\nx,y,z'), [
    ['a', 'b,c', 'say "hi"'],
    ['x', 'y', 'z']
  ]);
});
