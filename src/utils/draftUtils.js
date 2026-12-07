import schoolLogo from '../assets/school_logo.png';
import { DEFAULT_BRANDING, DEFAULT_METADATA } from '../config/constants';
import { normalizeLogo } from './formatUtils';

// Reads a saved draft into the state to restore. Returns null when the sections are malformed.
export function readDraft(savedDraft) {
  const parsed = JSON.parse(savedDraft);
  const sectionsOk = parsed.sections === undefined || (Array.isArray(parsed.sections) && parsed.sections.every(s => s && Array.isArray(s.questions)));
  if (!sectionsOk) return null;
  return {
    branding: parsed.branding ? {
      ...DEFAULT_BRANDING,
      ...parsed.branding,
      logo: parsed.branding.logo === null ? null : (normalizeLogo(parsed.branding.logo) || schoolLogo)
    } : undefined,
    metadata: parsed.metadata ? { ...DEFAULT_METADATA, ...parsed.metadata } : undefined,
    sections: parsed.sections
  };
}
