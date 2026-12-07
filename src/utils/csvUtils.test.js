import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanOptionText, importCsvData, parseCSV } from './csvUtils.js';

test('option text keeps numbers that start with a digit and a dot', () => {
  assert.equal(cleanOptionText('1.5 kg'), '1.5 kg');
  assert.equal(cleanOptionText('9.8 m/s2'), '9.8 m/s2');
});

test('option text drops a real label like "1." or "(b)"', () => {
  assert.equal(cleanOptionText('2) Paris'), 'Paris');
  assert.equal(cleanOptionText('a. Rome'), 'Rome');
  assert.equal(cleanOptionText('(b) Oslo'), 'Oslo');
  assert.equal(cleanOptionText('A. U.S. Army'), 'U.S. Army');
});

test('option text keeps a name that starts with an initial', () => {
  assert.equal(cleanOptionText('B. F. Skinner'), 'B. F. Skinner');
});

test('parseCSV handles quoted commas and escaped quotes', () => {
  assert.deepEqual(parseCSV('a,"b,c","say ""hi"""\r\nx,y,z'), [
    ['a', 'b,c', 'say "hi"'],
    ['x', 'y', 'z']
  ]);
});

const typedRows = [
  'School Name,Exam Title,Subject,Class Div,Max Marks,Duration,Section Title,Section Marks,Question Type,Question Text,Question Marks,Options,Match Pairs,Table Data,Sub Questions,Blank Lines,Shuffle Column B',
  'Test School,Unit Test,Maths,5A,50,60,Section A,20,mcq,"Pick one",2,"1) 3; 2) 4",,,,,',
  ',,,,,,,,essay,"Explain photosynthesis",5,,,,,,',
  ',,,,,,,,short,"Name the capital",3,,,,,,',
].join('\n');

test('essay and short-answer rows keep their type after a multiple-choice row', () => {
  const sec = importCsvData(typedRows).sections[0];
  assert.deepEqual(sec.questions.map(q => q.type), ['mcq', 'essay', 'essay']);
});
