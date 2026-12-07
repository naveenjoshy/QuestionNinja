import { BookOpen, Check, GraduationCap, School, Upload } from 'lucide-react';

// Dialog that asks which parts of an imported CSV to apply, then confirms the import.
export default function CsvImportModal({ csvImportModal, setCsvImportModal, confirmCsvImport }) {
  if (!csvImportModal.isOpen) return null;
  return (
          <div className="modal-overlay" style={{ zIndex: 1200 }} onClick={() => setCsvImportModal({ ...csvImportModal, isOpen: false })}>
            <div className="modal-content" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Upload size={18} style={{ color: 'var(--accent)' }} />
                  Import Options
                </h3>
              </div>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px' }}>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0, lineHeight: '1.5' }}>
                  Select which sections to import from the CSV file:
                </p>

                {/* School Details */}
                <label
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px',
                    backgroundColor: csvImportModal.importSchool ? 'var(--accent-glow)' : 'var(--bg-main)',
                    borderRadius: '10px', border: `1.5px solid ${csvImportModal.importSchool ? 'var(--accent)' : 'var(--border-color)'}`,
                    cursor: csvImportModal.branding ? 'pointer' : 'not-allowed', opacity: csvImportModal.branding ? 1 : 0.45,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={csvImportModal.importSchool}
                    disabled={!csvImportModal.branding}
                    onChange={(e) => setCsvImportModal({ ...csvImportModal, importSchool: e.target.checked })}
                    style={{ display: 'none' }}
                  />
                  <div style={{
                    width: '22px', height: '22px', borderRadius: '6px', flexShrink: 0,
                    border: `2px solid ${csvImportModal.importSchool ? 'var(--accent)' : 'var(--border-color)'}`,
                    backgroundColor: csvImportModal.importSchool ? 'var(--accent)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s ease'
                  }}>
                    {csvImportModal.importSchool && <Check size={14} style={{ color: '#fff' }} />}
                  </div>
                  <School size={18} style={{ color: csvImportModal.importSchool ? 'var(--accent)' : 'var(--text-muted)', flexShrink: 0 }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>School Details</span>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {csvImportModal.branding ? 'School name, address, logo & font' : 'Not found in CSV'}
                    </span>
                  </div>
                </label>

                {/* Exam Details */}
                <label
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px',
                    backgroundColor: csvImportModal.importExam ? 'var(--accent-glow)' : 'var(--bg-main)',
                    borderRadius: '10px', border: `1.5px solid ${csvImportModal.importExam ? 'var(--accent)' : 'var(--border-color)'}`,
                    cursor: csvImportModal.metadata ? 'pointer' : 'not-allowed', opacity: csvImportModal.metadata ? 1 : 0.45,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={csvImportModal.importExam}
                    disabled={!csvImportModal.metadata}
                    onChange={(e) => setCsvImportModal({ ...csvImportModal, importExam: e.target.checked })}
                    style={{ display: 'none' }}
                  />
                  <div style={{
                    width: '22px', height: '22px', borderRadius: '6px', flexShrink: 0,
                    border: `2px solid ${csvImportModal.importExam ? 'var(--accent)' : 'var(--border-color)'}`,
                    backgroundColor: csvImportModal.importExam ? 'var(--accent)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s ease'
                  }}>
                    {csvImportModal.importExam && <Check size={14} style={{ color: '#fff' }} />}
                  </div>
                  <GraduationCap size={18} style={{ color: csvImportModal.importExam ? 'var(--accent)' : 'var(--text-muted)', flexShrink: 0 }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>Exam Details</span>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {csvImportModal.metadata ? 'Title, subject, class, marks & duration' : 'Not found in CSV'}
                    </span>
                  </div>
                </label>

                {/* Questions */}
                <label
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px',
                    backgroundColor: csvImportModal.importQuestions ? 'var(--accent-glow)' : 'var(--bg-main)',
                    borderRadius: '10px', border: `1.5px solid ${csvImportModal.importQuestions ? 'var(--accent)' : 'var(--border-color)'}`,
                    cursor: csvImportModal.sections.length > 0 ? 'pointer' : 'not-allowed', opacity: csvImportModal.sections.length > 0 ? 1 : 0.45,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={csvImportModal.importQuestions}
                    disabled={csvImportModal.sections.length === 0}
                    onChange={(e) => setCsvImportModal({ ...csvImportModal, importQuestions: e.target.checked })}
                    style={{ display: 'none' }}
                  />
                  <div style={{
                    width: '22px', height: '22px', borderRadius: '6px', flexShrink: 0,
                    border: `2px solid ${csvImportModal.importQuestions ? 'var(--accent)' : 'var(--border-color)'}`,
                    backgroundColor: csvImportModal.importQuestions ? 'var(--accent)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s ease'
                  }}>
                    {csvImportModal.importQuestions && <Check size={14} style={{ color: '#fff' }} />}
                  </div>
                  <BookOpen size={18} style={{ color: csvImportModal.importQuestions ? 'var(--accent)' : 'var(--text-muted)', flexShrink: 0 }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>Questions</span>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {csvImportModal.sections.length > 0
                        ? `${csvImportModal.sections.length} section(s), ${csvImportModal.sections.reduce((sum, s) => sum + s.questions.length, 0)} question(s)`
                        : 'Not found in CSV'}
                    </span>
                  </div>
                </label>
              </div>
              <div className="modal-footer" style={{ display: 'flex', gap: '10px', padding: '16px 20px' }}>
                <button
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setCsvImportModal({ ...csvImportModal, isOpen: false })}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  onClick={confirmCsvImport}
                >
                  <Upload size={14} /> Import Selected
                </button>
              </div>
            </div>
          </div>
  );
}
