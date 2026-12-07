import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateDocxBlob, imageToUint8Array } from './exportUtils.js';

test('Word export builds a non-empty .docx file (a zip, starts with PK)', async () => {
  const sections = [{
    id: 's1', title: 'SECTION A', marks: 10, instructions: '', type: 'essay',
    questions: [{ id: 'q1', type: 'essay', text: 'Explain photosynthesis.', marks: 5, blankLines: 2 }]
  }];
  const blob = await generateDocxBlob({ schoolName: 'Test School' }, { title: 'Unit Test', subject: 'Maths', maxMarks: 50 }, sections);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  assert.ok(bytes.length > 1000, 'file is too small');
  assert.equal(String.fromCharCode(bytes[0], bytes[1]), 'PK');
});

test('an image the browser will not read is reported, not dropped silently', async () => {
  const oldImage = globalThis.Image;
  const oldDocument = globalThis.document;
  // Loads fine, but reading its pixels back fails (as with a cross-site image without CORS)
  globalThis.Image = class { set src(_) { queueMicrotask(() => this.onload()); } };
  globalThis.document = { createElement: () => ({
    getContext: () => ({ drawImage() {} }),
    toDataURL() { throw new Error('SecurityError'); }
  }) };
  const failed = [];
  try {
    const bytes = await imageToUint8Array('https://example.com/a.png', failed);
    assert.equal(bytes, null);
    assert.deepEqual(failed, ['https://example.com/a.png']);
  } finally {
    globalThis.Image = oldImage;
    globalThis.document = oldDocument;
  }
});
