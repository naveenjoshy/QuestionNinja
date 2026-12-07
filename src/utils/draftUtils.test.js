import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readDraft } from './draftUtils.js';
import schoolLogo from '../assets/school_logo.png';

test('a valid draft gives back branding, metadata and sections', () => {
  const draft = readDraft(JSON.stringify({
    branding: { schoolName: 'Test School' },
    metadata: { title: 'Mid-term' },
    sections: [{ id: 's1', questions: [{ id: 'q1' }] }]
  }));
  assert.equal(draft.branding.schoolName, 'Test School');
  assert.equal(draft.metadata.title, 'Mid-term');
  assert.equal(draft.sections[0].questions.length, 1);
});

test('a draft with malformed sections is rejected', () => {
  assert.equal(readDraft(JSON.stringify({ sections: [{ id: 'x' }] })), null);
  assert.equal(readDraft(JSON.stringify({ sections: 'oops' })), null);
});

test('a missing sections key is fine and gives undefined sections', () => {
  assert.equal(readDraft(JSON.stringify({ metadata: { title: 'T' } })).sections, undefined);
});

test('an unsafe logo link in a draft falls back to the school logo', () => {
  const draft = readDraft(JSON.stringify({ branding: { logo: 'javascript:alert(1)' } }));
  assert.equal(draft.branding.logo, schoolLogo);
});
