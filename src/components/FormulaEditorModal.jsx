import { useRef } from 'react';
import { FORMULA_BUTTONS } from '../config/constants';
import { renderLatex } from '../utils/mathUtils';

// Modal to write a LaTeX formula, preview it, and insert it into a text box.
export default function FormulaEditorModal({ formulaModal, setFormulaModal }) {
  const formulaInputRef = useRef(null);
  if (!formulaModal.isOpen) return null;
  return (
          <div className="modal-overlay" onClick={() => setFormulaModal({ isOpen: false, latex: '', onSave: null })} style={{ zIndex: 10000 }}>
            <div className="modal-content formula-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px' }}>
              <div className="modal-header">
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontStyle: 'italic', fontWeight: 'bold', fontSize: '20px' }}>𝑓(x)</span> Formula Editor
                </h3>
              </div>

              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '70vh', overflowY: 'auto', padding: '16px' }}>
                {/* Toolbar */}
                <div className="formula-toolbar">
                  {FORMULA_BUTTONS.map((group) => (
                    <div key={group.label} className="formula-toolbar-group">
                      <span className="formula-toolbar-label">{group.label}</span>
                      <div className="formula-toolbar-buttons">
                        {group.buttons.map((btn, bIdx) => (
                          <button
                            key={bIdx}
                            type="button"
                            className="formula-btn"
                            title={btn.hint}
                            onClick={() => {
                              const valToInsert = btn.latex || btn.symbol;
                              if (btn.replace) {
                                setFormulaModal(prev => ({ ...prev, latex: valToInsert }));
                              } else {
                                setFormulaModal(prev => ({
                                  ...prev,
                                  latex: prev.latex ? `${prev.latex} ${valToInsert}` : valToInsert
                                }));
                              }
                              formulaInputRef.current?.focus();
                            }}
                          >
                            {btn.symbol}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* LaTeX Input */}
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '11px', fontWeight: 'bold' }}>LaTeX Formula</label>
                  <textarea
                    ref={formulaInputRef}
                    value={formulaModal.latex || ''}
                    onChange={(e) => setFormulaModal(prev => ({ ...prev, latex: e.target.value }))}
                    placeholder="Type LaTeX here, e.g. x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}"
                    style={{ minHeight: '80px', fontSize: '14px', fontFamily: 'monospace' }}
                  />
                </div>

                {/* Live Preview */}
                <div className="formula-live-preview">
                  <label style={{ fontSize: '11px', fontWeight: 'bold', marginBottom: '6px', display: 'block' }}>Live Preview</label>
                  <div className="formula-preview-box" style={{ minHeight: '50px', padding: '12px', background: 'var(--bg-input, rgba(0,0,0,0.2))', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {formulaModal.latex ? (
                      <div dangerouslySetInnerHTML={{ __html: renderLatex(formulaModal.latex) }} />
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '13px' }}>Formula preview will appear here...</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="modal-footer" style={{ gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setFormulaModal({ isOpen: false, latex: '', onSave: null })}
                >
                  Cancel
                </button>
                {formulaModal.latex?.includes('$') && (
                  <span style={{ color: '#e5484d', fontSize: '12px', alignSelf: 'center' }}>
                    Formulas cannot contain $ signs. Write the currency as words, e.g. USD.
                  </span>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!formulaModal.latex || formulaModal.latex.includes('$')}
                  onClick={() => {
                    if (formulaModal.onSave && formulaModal.latex) {
                      formulaModal.onSave(formulaModal.latex);
                    }
                    setFormulaModal({ isOpen: false, latex: '', onSave: null });
                  }}
                >
                  Insert Formula
                </button>
              </div>
            </div>
          </div>
  );
}
