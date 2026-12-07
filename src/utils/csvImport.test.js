import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importCsvData } from './csvUtils.js';

// Snapshot of the import result before the refactor. IDs are timestamps, so they are masked.
test('importCsvData keeps the same output for a sample paper', () => {
  const csv = readFileSync(new URL('./__fixtures__/import-sample.csv', import.meta.url), 'utf8');
  const expected = readFileSync(new URL('./__fixtures__/import-sample.expected.json', import.meta.url), 'utf8');
  const actual = JSON.stringify(importCsvData(csv), null, 2).replace(/"id": "[^"]*"/g, '"id": "<id>"') + '\n';
  assert.equal(actual, expected);
});
