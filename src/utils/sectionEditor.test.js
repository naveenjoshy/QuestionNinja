import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSectionEditor } from './sectionEditor.js';

// Runs one editor action against a starting list and returns the list it wrote
const run = (sections, action) => {
  let next = sections;
  action(createSectionEditor(sections, (value) => { next = value; }));
  return next;
};

const base = () => [
  { id: 's1', type: 'essay', questions: [{ id: 'q1', text: 'First', marks: 1 }, { id: 'q2', text: 'Second', marks: 2 }] },
  { id: 's2', type: 'essay', questions: [{ id: 'q3', text: 'Other', marks: 3 }] }
];

test('addQuestion adds one question to that section only', () => {
  const out = run(base(), (e) => e.addQuestion('s1'));
  assert.equal(out[0].questions.length, 3);
  assert.equal(out[0].questions[2].type, 'essay');
  assert.equal(out[1].questions.length, 1);
});

test('moveQuestion swaps neighbours and ignores a move past the edge', () => {
  const down = run(base(), (e) => e.moveQuestion('s1', 0, 'down'));
  assert.deepEqual(down[0].questions.map(q => q.id), ['q2', 'q1']);
  const top = run(base(), (e) => e.moveQuestion('s1', 0, 'up'));
  assert.deepEqual(top[0].questions.map(q => q.id), ['q1', 'q2']);
});

test('updateQuestion changes only the given fields', () => {
  const out = run(base(), (e) => e.updateQuestion('s1', 'q2', { marks: 5 }));
  assert.equal(out[0].questions[1].marks, 5);
  assert.equal(out[0].questions[1].text, 'Second');
  assert.equal(out[0].questions[0].marks, 1);
});

test('deleteQuestion and deleteSection remove only their target', () => {
  const noQ = run(base(), (e) => e.deleteQuestion('s1', 'q1'));
  assert.deepEqual(noQ[0].questions.map(q => q.id), ['q2']);
  const noS = run(base(), (e) => e.deleteSection('s2'));
  assert.deepEqual(noS.map(s => s.id), ['s1']);
});
