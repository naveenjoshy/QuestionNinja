import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logoFileError } from './useLogoEditor.js';

test('a logo must be an image file', () => {
  assert.match(logoFileError({ type: 'application/pdf', size: 10 }), /valid image file/);
  assert.equal(logoFileError({ type: 'image/png', size: 10 }), null);
});

test('a logo must be 3 MB or less', () => {
  const limit = 3 * 1024 * 1024;
  assert.equal(logoFileError({ type: 'image/png', size: limit }), null);
  assert.match(logoFileError({ type: 'image/png', size: limit + 1 }), /3MB size limit/);
});
