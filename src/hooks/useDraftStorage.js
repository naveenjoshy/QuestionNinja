import { useEffect, useRef } from 'react';
import schoolLogo from '../assets/school_logo.png';
import { DEFAULT_BRANDING, DEFAULT_METADATA } from '../config/constants';
import { normalizeLogo } from '../utils/formatUtils';

// Restores the saved draft on mount and autosaves it after changes settle
export function useDraftStorage({ branding, metadata, sections, setBranding, setMetadata, setSections }) {
  // Load from local storage on mount
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem('question_ninja_draft');
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        const sectionsOk = parsed.sections === undefined || (Array.isArray(parsed.sections) && parsed.sections.every(s => s && Array.isArray(s.questions)));
        if (!sectionsOk) {
          // Keep the unreadable draft: the next save would overwrite it
          localStorage.setItem('question_ninja_draft_unreadable', savedDraft);
          console.warn('Saved draft has an unexpected format; a copy was kept under question_ninja_draft_unreadable.');
        }
        if (sectionsOk && parsed.branding) {
          setBranding(() => ({
            ...DEFAULT_BRANDING,
            ...parsed.branding,
            logo: parsed.branding.logo === null ? null : (normalizeLogo(parsed.branding.logo) || schoolLogo)
          }));
        }
        if (sectionsOk && parsed.metadata) setMetadata(() => ({ ...DEFAULT_METADATA, ...parsed.metadata }));
        if (sectionsOk && parsed.sections) setSections(parsed.sections);
      }
    } catch (e) {
      console.error('Error loading saved draft from localStorage', e);
    }
  }, []);

  // Save to local storage after changes settle (500 ms), warn once if the browser refuses
  const draftSaveWarned = useRef(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('question_ninja_draft', JSON.stringify({ branding, metadata, sections }));
        draftSaveWarned.current = false;
      } catch (err) {
        console.warn('Unable to auto-save draft to localStorage (quota exceeded or storage restricted):', err);
        if (!draftSaveWarned.current) {
          draftSaveWarned.current = true;
          alert('Your draft could not be saved because browser storage is full. Export a CSV to keep your work.');
        }
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [branding, metadata, sections]);
}
