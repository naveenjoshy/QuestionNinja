import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateDocxBlob } from './exportUtils.js';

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
