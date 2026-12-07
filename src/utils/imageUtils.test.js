import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeImageURI } from './imageUtils.js';

test('blocks script and file schemes from CSV imports', () => {
  assert.equal(sanitizeImageURI('javascript:alert(1)'), '');
  assert.equal(sanitizeImageURI('  JavaScript:alert(1)'), '');
  assert.equal(sanitizeImageURI('vbscript:msgbox'), '');
  assert.equal(sanitizeImageURI('data:text/html,<script>x</script>'), '');
  assert.equal(sanitizeImageURI('file:///etc/passwd'), '');
});

test('keeps image data URIs, blob URLs, local images and https URLs', () => {
  assert.equal(sanitizeImageURI('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
  assert.equal(sanitizeImageURI('blob:https://x.test/abc'), 'blob:https://x.test/abc');
  assert.equal(sanitizeImageURI('diagram.png'), 'diagram.png');
  assert.equal(sanitizeImageURI('https://example.com/a.png'), 'https://example.com/a.png');
});

test('returns empty string for missing or non-string input', () => {
  assert.equal(sanitizeImageURI(undefined), '');
  assert.equal(sanitizeImageURI(null), '');
  assert.equal(sanitizeImageURI(42), '');
  assert.equal(sanitizeImageURI('   '), '');
});
