import React from 'react';
import schoolLogo from '../assets/school_logo.png';
import { formatMarks, getQuestionMarks, getOptionText, getOptionImage, getOptionImageWidth, getOptionImageHeight, canFitSingleLine } from '../utils/formatUtils';
import { renderTextWithMath } from '../utils/mathUtils';

function getShuffledList(q) {
  if (!q.matchPairs) return [];
  if (!q._shuffledB || q._shuffledB.length !== q.matchPairs.length) {
    const list = q.matchPairs.map(p => (
      typeof p === 'string'
        ? { response: p, responseImage: '' }
        : { response: p.response || '', responseImage: p.responseImage || '' }
    ));
    if (q.shuffleB) {
      list.sort(() => 0.5 - Math.random());
    }
    q._shuffledB = list;
  }
  return q._shuffledB;
}

// The A4 exam paper. Used by the side live preview and the Preview overlay.
export default function ExamPaper({ ref, branding, metadata, sections, logoRef, isDragging, setBranding, handleLogoPointerDown, handleLogoPointerMove, handleLogoPointerUp }) {
  return (
    <div ref={ref} className={`paper-sheet lang-${metadata.language || 'english'}`}>

      {/* Header Layout */}
      <div className={`paper-header font-${branding.fontFamily}`}>
        {branding.logo && !branding.hideSchoolLogo && (
          <div
            ref={logoRef}
            className={`brand-logo-container ${isDragging ? 'dragging' : ''} ${branding.headerLogoOnly ? 'centered' : ''}`}
            style={branding.headerLogoOnly ? {
              width: `${branding.logoWidth || 100}px`,
              height: `${branding.logoHeight || 100}px`
            } : {
              width: `${branding.logoWidth || 100}px`,
              height: `${branding.logoHeight || 100}px`,
              left: `${branding.logoPos.x}px`,
              top: `${branding.logoPos.y}px`
            }}
            onPointerDown={branding.headerLogoOnly ? undefined : handleLogoPointerDown}
            onPointerMove={branding.headerLogoOnly ? undefined : handleLogoPointerMove}
            onPointerUp={branding.headerLogoOnly ? undefined : handleLogoPointerUp}
          >
            {!branding.headerLogoOnly && <div className="drag-indicator">Drag to move</div>}
            <img
              src={branding.logo}
              className="brand-logo-img"
              alt="School Logo"
              onError={(e) => {
                e.currentTarget.onerror = null;
                if (branding.logo !== schoolLogo) {
                  setBranding(prev => ({ ...prev, logo: schoolLogo }));
                }
              }}
            />
          </div>
        )}

        {!branding.headerLogoOnly && (
          <div className="school-details">
            {branding.schoolName && <h1 className="school-name-render">{branding.schoolName}</h1>}
            {branding.schoolAddress && <p className="school-address-render">{branding.schoolAddress}</p>}
          </div>
        )}
      </div>

      {/* Exam Specs Row */}
      <div className="exam-meta-grid">
        <div className="exam-meta-item full-width">
          <span className="exam-meta-label">Examination:</span>
          <span>{metadata.title || '_______________________'}</span>
        </div>
        <div className="exam-meta-item full-width">
          <span className="exam-meta-label">Subject:</span>
          <span>{metadata.subject || '_______________________'}</span>
        </div>
        <div className="exam-meta-item full-width">
          <span className="exam-meta-label">Class:</span>
          <span>{metadata.classDiv || '_______________________'}</span>
        </div>
        <div className="exam-meta-item full-width">
          <span className="exam-meta-label">Max Marks:</span>
          <span>{formatMarks(metadata.maxMarks)}</span>
        </div>
        <div className="exam-meta-item full-width">
          <span className="exam-meta-label">Duration:</span>
          <span>{metadata.duration || '_______________________'}</span>
        </div>
        {metadata.instructions && (
          <div className="exam-meta-item full-width" style={{ marginTop: '8px', display: 'block', fontSize: '15px', fontWeight: 'normal', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>General Instructions:</div>
            <div className="general-instructions-render" style={{ whiteSpace: 'pre-wrap' }}>
              {(metadata.instructions || '').split('\n').map((line, idx) => (
                <span key={idx} className="paper-text-line" style={{ display: 'block', minHeight: '1.2rem' }}>{line || ' '}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Render Sections & Questions */}
      <div className="paper-sections-container">
        {sections.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#999', padding: '40px 0', fontSize: '14px', fontStyle: 'italic' }}>
            No sections added yet. Use the "Questions" tab in the editor to create sections and populate questions.
          </div>
        ) : (
          sections.map((sec, sIdx) => {
            const firstQHasBreak = sec.questions && sec.questions[0] && sec.questions[0].pageBreakBefore;
            const hasSecBreak = sec.pageBreakBefore || firstQHasBreak;
            return (
              <React.Fragment key={sec.id}>
                {hasSecBreak && (
                  <div className="preview-page-break-indicator print-hide" style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    margin: '20px 0 14px 0',
                    padding: '6px 12px',
                    borderTop: '2px dashed var(--accent)',
                    borderBottom: '2px dashed var(--accent)',
                    backgroundColor: 'rgba(99, 102, 241, 0.12)',
                    color: 'var(--accent)',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    borderRadius: '4px',
                    letterSpacing: '0.5px'
                  }}>
                    <span>✂ PAGE BREAK BEFORE SECTION {String.fromCharCode(65 + sIdx)} ✂</span>
                  </div>
                )}
                <div className={`paper-section ${hasSecBreak ? 'page-break-before' : ''}`}>
                  <div className="paper-section-header">
                    <div className="paper-section-title-row">
                      <h2 className="paper-section-title">{(sec.title || '').toUpperCase()}</h2>
                      <span className="paper-section-marks">[{formatMarks(sec.marks)} Marks]</span>
                    </div>
                    {sec.instructions && (
                      <div className="paper-section-instructions" style={{ whiteSpace: 'pre-wrap' }}>
                        {(sec.instructions || '').split('\n').map((line, idx) => (
                          <span key={idx} className="paper-text-line" style={{ display: 'block', minHeight: '1.2rem' }}>{line || ' '}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="paper-questions-list">
                    {sec.questions.map((q, qIdx) => {
                      let previousQuestionsCount = 0;
                      for (let i = 0; i < sIdx; i++) {
                        previousQuestionsCount += sections[i].questions.length;
                      }
                      const globalNum = previousQuestionsCount + qIdx + 1;
                      const showQBreak = q.pageBreakBefore && qIdx > 0;

                      return (
                        <React.Fragment key={q.id}>
                          {showQBreak && (
                            <div className="preview-page-break-indicator print-hide" style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '8px',
                              margin: '16px 0 12px 0',
                              padding: '6px 12px',
                              borderTop: '2px dashed var(--accent)',
                              borderBottom: '2px dashed var(--accent)',
                              backgroundColor: 'rgba(99, 102, 241, 0.08)',
                              color: 'var(--accent)',
                              fontSize: '11px',
                              fontWeight: 'bold',
                              borderRadius: '4px',
                              letterSpacing: '0.5px'
                            }}>
                              <span>✂ PAGE BREAK BEFORE QUESTION Q{globalNum} ✂</span>
                            </div>
                          )}
                          <div className={`paper-question-item ${showQBreak ? 'page-break-before' : ''}`}>
                            <span className="paper-question-number">Q{globalNum}.</span>
                            <div className="paper-question-body">
                              <p style={{ fontWeight: '500', textAlign: 'justify', textAlignLast: 'left' }} dangerouslySetInnerHTML={{ __html: renderTextWithMath(q.text) }} />

                              {/* Question Image render */}
                              {q.image && sec.type !== 'match_following' && (
                                <div className="paper-image-container" style={{ marginTop: '8px', marginBottom: '8px', display: 'flex', justifyContent: 'flex-start' }}>
                                  <img
                                    src={q.image}
                                    alt={`Question ${globalNum}`}
                                    style={{
                                      width: `${q.imageWidth || 300}px`,
                                      height: `${q.imageHeight || 200}px`,
                                      objectFit: 'contain',
                                      maxWidth: '100%'
                                    }}
                                  />
                                </div>
                              )}

                              {/* MCQ Options */}
                              {(sec.type === 'mcq' || q.type === 'mcq' || (Array.isArray(q.options) && q.options.some(opt => getOptionText(opt).trim() !== '' || getOptionImage(opt)))) && Array.isArray(q.options) && q.options.length > 0 && (
                                <div className={`paper-mcq-options ${canFitSingleLine(q.options) ? 'single-line' : ''}`}>
                                  {q.options.map((opt, oIdx) => (
                                    <div key={oIdx} className="paper-mcq-option" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                      <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                                        <span style={{ fontWeight: '600', flexShrink: 0 }}>({String.fromCharCode(65 + oIdx)})</span>
                                        {getOptionText(opt) !== '' && (
                                          <span className="paper-mcq-option-text" dangerouslySetInnerHTML={{ __html: renderTextWithMath(getOptionText(opt)) }} />
                                        )}
                                      </div>
                                      {getOptionImage(opt) && (
                                        <div style={{ marginTop: '4px', marginLeft: '22px' }}>
                                          <img
                                            src={getOptionImage(opt)}
                                            alt={`Option ${String.fromCharCode(65 + oIdx)}`}
                                            style={{
                                              width: getOptionImageWidth(opt) ? `${getOptionImageWidth(opt)}px` : 'auto',
                                              height: getOptionImageHeight(opt) ? `${getOptionImageHeight(opt)}px` : 'auto',
                                              maxWidth: '100%',
                                              maxHeight: '180px',
                                              objectFit: 'contain'
                                            }}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Essay spaces and Sub-Questions */}
                              {sec.type === 'essay' && q.type !== 'mcq' && (!Array.isArray(q.options) || !q.options.some(opt => getOptionText(opt).trim() !== '' || getOptionImage(opt))) && (
                                <>
                                  {q.subQuestions && q.subQuestions.length > 0 ? (
                                    <div className="paper-subquestions-list" style={{ marginTop: '4px', paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                      {q.subQuestions.map((sq, sqIdx) => (
                                        <div key={sq.id} className="paper-subquestion-item" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                                            <div style={{ display: 'flex', gap: '6px', flex: 1 }}>
                                              <span style={{ fontWeight: '600', flexShrink: 0 }}>{sq.label || `(${String.fromCharCode(97 + (sqIdx % 26))})`}</span>
                                              <span style={{ flex: 1, textAlign: 'justify', textAlignLast: 'left' }} dangerouslySetInnerHTML={{ __html: renderTextWithMath(sq.text) }} />
                                            </div>
                                            <span className="paper-question-marks" style={{ fontStyle: 'italic', fontSize: '11px' }}>({formatMarks(sq.marks)} M)</span>
                                          </div>
                                          {sq.image && (
                                            <div className="paper-subquestion-image-container" style={{ marginTop: '4px', paddingLeft: '18px' }}>
                                              <img
                                                src={sq.image}
                                                alt={`Sub-question ${sq.label || sqIdx + 1}`}
                                                style={{
                                                  width: `${sq.imageWidth || 300}px`,
                                                  height: `${sq.imageHeight || 200}px`,
                                                  objectFit: 'contain',
                                                  maxWidth: '100%'
                                                }}
                                              />
                                            </div>
                                          )}
                                          {!metadata.separateAnswerSheet && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '2px', paddingLeft: '20px' }}>
                                              {Array.from({ length: (sq.blankLines !== undefined && sq.blankLines !== '') ? sq.blankLines : 2 }).map((_, lineIdx) => (
                                                <div key={lineIdx} className="paper-answer-line"></div>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    !metadata.separateAnswerSheet && (
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '3px' }}>
                                        {Array.from({ length: (q.blankLines !== undefined && q.blankLines !== '') ? q.blankLines : 2 }).map((_, lineIdx) => (
                                          <div key={lineIdx} className="paper-answer-line"></div>
                                        ))}
                                      </div>
                                    )
                                  )}
                                </>
                              )}

                              {/* True/False selection */}
                              {sec.type === 'true_false' && !metadata.separateAnswerSheet && (
                                <div className="paper-tf-options">
                                  <span>[   ] True</span>
                                  <span>[   ] False</span>
                                </div>
                              )}

                              {/* Match the Following columns */}
                              {sec.type === 'match_following' && q.matchPairs && (
                                <table className="paper-match-table">
                                  <thead>
                                    <tr>
                                      <th>Column A</th>
                                      <th style={{ paddingLeft: '20px' }}>Column B</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {q.matchPairs.map((pair, pIdx) => {
                                      const shuffledList = getShuffledList(q);
                                      const roman = (idx) => {
                                        const r = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
                                        return r[idx] || (idx + 1).toString();
                                      };
                                      const premiseText = typeof pair === 'string' ? pair : ((pair && pair.premise) || '');
                                      const premiseImg = typeof pair === 'object' && pair !== null ? (pair.premiseImage || '') : '';
                                      const itemB = shuffledList[pIdx] || (typeof pair === 'string' ? { response: pair } : pair);
                                      const respText = typeof itemB === 'string' ? itemB : ((itemB && itemB.response) || '');
                                      const respImg = typeof itemB === 'object' && itemB !== null ? (itemB.responseImage || '') : '';

                                      return (
                                        <tr key={pIdx}>
                                          <td style={{ padding: '6px 0', verticalAlign: 'top' }}>
                                            <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                                              <span style={{ fontWeight: '600', flexShrink: 0 }}>{pIdx + 1}.</span>
                                              <div>
                                                {premiseText && <span dangerouslySetInnerHTML={{ __html: renderTextWithMath(premiseText) }} />}
                                                {premiseImg && (
                                                  <img
                                                    src={premiseImg}
                                                    alt={`Col A ${pIdx + 1}`}
                                                    style={{ maxHeight: '90px', maxWidth: '140px', objectFit: 'contain', display: 'block', marginTop: '4px', borderRadius: '4px' }}
                                                  />
                                                )}
                                              </div>
                                            </div>
                                          </td>
                                          <td style={{ padding: '6px 0', paddingLeft: '20px', verticalAlign: 'top' }}>
                                            <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                                              <span style={{ fontWeight: '600', flexShrink: 0 }}>{roman(pIdx)}.</span>
                                              <div>
                                                {respText && <span dangerouslySetInnerHTML={{ __html: renderTextWithMath(respText) }} />}
                                                {respImg && (
                                                  <img
                                                    src={respImg}
                                                    alt={`Col B ${pIdx + 1}`}
                                                    style={{ maxHeight: '90px', maxWidth: '140px', objectFit: 'contain', display: 'block', marginTop: '4px', borderRadius: '4px' }}
                                                  />
                                                )}
                                              </div>
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              )}

                              {/* Table question render */}
                              {sec.type === 'table' && q.tableData && (
                                <table className="paper-table-question">
                                  <thead>
                                    <tr>
                                      {q.tableData.headers.map((h, hIdx) => (
                                        <th key={hIdx} dangerouslySetInnerHTML={{ __html: renderTextWithMath(h) }} />
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {q.tableData.rows.map((row, rIdx) => (
                                      <tr key={rIdx}>
                                        {row.map((cell, cIdx) => (
                                          <td key={cIdx} dangerouslySetInnerHTML={{ __html: renderTextWithMath(cell) }} />
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </div>
                            <span className="paper-question-marks">({formatMarks(getQuestionMarks(q))} M)</span>
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
      </div>

      {/* Page number footer */}
      <div className="paper-footer print-hide"></div>
    </div>
  );
}
