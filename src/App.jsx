import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import pageLogo from './assets/logo.png';
import schoolLogo from './assets/school_logo.png';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Download,
  FileText,
  Settings,
  Layers,
  Image as ImageIcon,
  CheckCircle,
  AlertTriangle,
  Move,
  Maximize2,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  Eye,
  ArrowLeft,
  ArrowRight,
  Loader2,
  X,
  Printer
} from 'lucide-react';
import {
  DEFAULT_BRANDING,
  DEFAULT_METADATA,
  DEFAULT_SECTIONS,
  _PRESET_TEMPLATES
} from './config/constants';
import {
  normalizeLogo,
  formatMarks,
  getQuestionMarks,
  getSectionTotalMarks,
  getExamCurrentTotalMarks,
  getExamTotalQuestionsCount,
  hasBlankQuestions,
  hasZeroMarkQuestions,
  getOptionText,
  getOptionImage,
  getOptionImageWidth,
  getOptionImageHeight,
  } from './utils/formatUtils';
import { exportToCSV, generateExportFilename, importCsvData } from './utils/csvUtils';
import { toInlineMath } from './utils/formulaUtils';
import FormulaEditorModal from './components/FormulaEditorModal';
import CsvImportModal from './components/CsvImportModal';
import AboutModal from './components/AboutModal';
import ExamPaper from './components/ExamPaper';
import { useDraftStorage } from './hooks/useDraftStorage';
import { useLogoEditor } from './hooks/useLogoEditor';
import { createSectionEditor } from './utils/sectionEditor';

export default function App() {
  // App states
  const [branding, setBranding] = useState(DEFAULT_BRANDING);
  const [metadata, setMetadata] = useState(DEFAULT_METADATA);
  const [sections, setSections] = useState([]);
  const [activeTab, setActiveTab] = useState('branding'); // branding, metadata, sections
  const [collapsedSections, setCollapsedSections] = useState({});
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [formulaModal, setFormulaModal] = useState({ isOpen: false, latex: '', onSave: null });
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [csvImportModal, setCsvImportModal] = useState({ isOpen: false, branding: null, metadata: null, sections: [], importSchool: false, importExam: true, importQuestions: true });
  const [isPdfExporting, setIsPdfExporting] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(0.85);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const paperSheetRef = useRef(null);

  // Helper to open formula editor and insert LaTeX wrapped in $...$ at current cursor position
  const handleInsertFormulaClick = (elementId, currentValue, onSave) => {
    const el = document.getElementById(elementId);
    const start = el ? el.selectionStart : (currentValue ? currentValue.length : 0);
    const end = el ? el.selectionEnd : (currentValue ? currentValue.length : 0);
    setFormulaModal({
      isOpen: true,
      latex: '',
      onSave: (latex) => {
        const formulaString = toInlineMath(latex);
        const val = currentValue || '';
        const newValue = val.substring(0, start) + formulaString + val.substring(end);
        onSave(newValue);
        // Focus back and place cursor after inserted math
        setTimeout(() => {
          const inputEl = document.getElementById(elementId);
          if (inputEl) {
            inputEl.focus();
            const newCursorPos = start + formulaString.length;
            if (typeof inputEl.setSelectionRange === 'function') {
              inputEl.setSelectionRange(newCursorPos, newCursorPos);
            }
          }
        }, 50);
      }
    });
  };

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('question_ninja_theme') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('question_ninja_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const toggleSectionCollapse = (secId) => {
    setCollapsedSections(prev => ({
      ...prev,
      [secId]: !prev[secId]
    }));
  };

  const { isDragging, handleLogoUpload, removeLogo, handleLogoPointerMove, handleLogoPointerDown, handleLogoPointerUp } = useLogoEditor(branding, setBranding);
  const logoRef = useRef(null);

  useDraftStorage({ branding, metadata, sections, setBranding, setMetadata, setSections });









  const hasQuestions = useCallback(() => {
    return sections.some(s => s.questions && s.questions.length > 0);
  }, [sections]);

  const examCurrentTotalMarks = useMemo(() => getExamCurrentTotalMarks(sections), [sections]);
  const examTotalQuestionsCount = useMemo(() => getExamTotalQuestionsCount(sections), [sections]);
  const hasBlank = useMemo(() => hasBlankQuestions(sections), [sections]);
  const hasZeroMark = useMemo(() => hasZeroMarkQuestions(sections), [sections]);





  const { updateOptionText, updateOptionImage, addSection, deleteSection, updateSectionMeta, updateSectionType, addQuestion, deleteQuestion, updateQuestion, addSubQuestion, updateSubQuestion, deleteSubQuestion, moveSubQuestion, handlePasteImage, handleDragOver, handleDragLeave, handleDropImage, moveSection, moveQuestion } = createSectionEditor(sections, setSections);

  // Reset demo
  const loadDemo = () => {
    if (window.confirm('This will overwrite your current progress with demo content. Proceed?')) {
      setBranding(DEFAULT_BRANDING);
      setMetadata(DEFAULT_METADATA);
      setSections(DEFAULT_SECTIONS);
    }
  };

  const resetAll = () => {
    if (window.confirm('Are you sure you want to clear all questions in the draft?')) {
      setSections([]);
    }
  };

  // Direct printing handler with validation and automatic title branding
  const handleDirectPrint = useCallback(() => {
    if (!hasQuestions()) {
      alert("No questions added to print. Please add questions first.");
      return;
    }
    if (hasBlank) {
      if (!window.confirm("Some questions have empty text. Are you sure you want to print?")) {
        return;
      }
    }

    const doPrint = () => {
      const originalTitle = document.title;
      try {
        const examName = generateExportFilename('', metadata).replace(/\.$/, '');
        if (examName) {
          document.title = examName;
        }
      } catch (err) {
        console.warn("Could not set document title for printing:", err);
      }

      window.print();

      setTimeout(() => {
        document.title = originalTitle;
      }, 1000);
    };

    if (!isPreviewOpen) {
      setIsPreviewOpen(true);
      setTimeout(doPrint, 250);
    } else {
      doPrint();
    }
  }, [hasQuestions, hasBlank, isPreviewOpen, metadata]);

  // Keyboard shortcuts: Ctrl+P / Cmd+P for direct printing, Escape to close preview modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        handleDirectPrint();
      } else if (e.key === 'Escape' && isPreviewOpen) {
        setIsPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDirectPrint, isPreviewOpen]);

  // CSV Export & Import Features

  const importFromCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        const { branding, metadata, sections } = importCsvData(text);

        if (!branding && !metadata && (!sections || sections.length === 0)) {
          alert('No valid sections, questions, or branding/exam details found in the CSV.');
          return;
        }

        setCsvImportModal({
          isOpen: true,
          branding: branding || null,
          metadata: metadata || null,
          sections: sections || [],
          importSchool: false,
          importExam: !!metadata,
          importQuestions: !!(sections && sections.length > 0)
        });
      } catch (err) {
        console.error(err);
        alert(err.message || 'Error parsing CSV file. Please make sure the format is correct.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmCsvImport = () => {
    const { importSchool, importExam, importQuestions, branding: iBranding, metadata: iMetadata, sections: iSections } = csvImportModal;
    if (!importSchool && !importExam && !importQuestions) {
      alert('Please select at least one category to import.');
      return;
    }
    if (importQuestions && iSections && iSections.length > 0) {
      setSections(iSections);
      setActiveTab('sections');
      setCollapsedSections({});
    }
    if (importSchool && iBranding && Object.keys(iBranding).length > 0) {
      setBranding(prev => ({
        ...prev,
        ...iBranding,
        logo: iBranding.logo !== undefined ? normalizeLogo(iBranding.logo) : prev.logo
      }));
    }
    if (importExam && iMetadata && Object.keys(iMetadata).length > 0) {
      setMetadata(prev => ({ ...prev, ...iMetadata }));
    }
    setCsvImportModal({ isOpen: false, branding: null, metadata: null, sections: [], importSchool: false, importExam: true, importQuestions: true });
  };

  // Dynamic DOCX Export Handler
  const handleDocxExport = async () => {
    try {
      const { triggerDocxExport } = await import("./utils/exportUtils");
      await triggerDocxExport(branding, metadata, sections, hasQuestions, () => hasBlankQuestions(sections));
    } catch (err) {
      console.error("Error importing or exporting DOCX:", err);
      alert("Failed to initialize Word export.");
    }
  };

  // Dynamic PDF Export Handler
  const handlePdfExport = async () => {
    try {
      const targetElement = paperSheetRef.current || document.querySelector(".exam-paper-container");
      const { triggerPdfExport } = await import("./utils/exportUtils");
      await triggerPdfExport(targetElement, metadata, hasQuestions, () => hasBlankQuestions(sections), setIsPdfExporting);
    } catch (err) {
      console.error("Error importing or exporting PDF:", err);
      alert("Failed to initialize PDF export.");
    }
  };


  return (
    <div className={`app-container studio-container theme-${theme}`}>
      {/* Studio Top Header Bar */}
      <div className="studio-header print-hide">
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.3) 0%, rgba(79, 70, 229, 0.2) 100%)',
            border: '1px solid rgba(99, 102, 241, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(99, 102, 241, 0.25)'
          }}>
            <img src={pageLogo} style={{ width: '26px', height: '26px', objectFit: 'contain' }} alt="Logo" />
          </div>
          <div>
            <h1 style={{
              fontSize: '18px',
              fontWeight: 800,
              margin: 0,
              letterSpacing: '-0.3px',
              background: theme === 'dark'
                ? 'linear-gradient(135deg, #ffffff 0%, #a5b4fc 100%)'
                : 'linear-gradient(135deg, #1e1b4b 0%, #4338ca 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              QuestionNinja Studio
            </h1>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0, fontWeight: 500 }}>
              Professional Question Paper Generator
            </p>
          </div>
        </div>

        {/* Action Controls & Responsive Toggle */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginLeft: 'auto' }}>
          {/* Side-by-side Live Preview Toggle (Desktop Only) */}
          <button
            className={`btn btn-sm side-preview-toggle-btn ${showLivePreview ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowLivePreview(!showLivePreview)}
            title={showLivePreview ? "Hide side preview to expand editor" : "Show side-by-side live paper preview"}
            style={{ alignItems: 'center', gap: '6px' }}
          >
            <Eye size={14} />
            <span>{showLivePreview ? 'Side Preview: ON' : 'Side Preview: OFF'}</span>
          </button>

          <button
            className="btn btn-secondary btn-sm"
            onClick={toggleTheme}
            title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label="Toggle Light/Dark Theme"
            style={{ padding: '6px 10px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button className="btn btn-primary btn-sm" onClick={() => setIsPreviewOpen(true)} title="Full Paper Preview Modal">
            <Maximize2 size={15} />
            <span>Preview</span>
          </button>
        </div>
      </div>

      {/* Main Studio Workspace */}
      <div className="studio-workspace">
        {/* Left Column: Question & Exam Builder */}
        <div className={`studio-editor-column ${!showLivePreview ? 'full-width' : ''}`}>
          {/* Marks & Status Validation Meter */}
          <div className="marks-meter-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Marks: <strong style={{ color: 'var(--text-primary)' }}>{metadata.maxMarks || 0} M</strong>
              </span>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Sections: <strong style={{ color: 'var(--text-primary)' }}>{sections ? sections.length : 0}</strong>
              </span>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                Questions: <strong style={{ color: 'var(--text-primary)' }}>{examTotalQuestionsCount}</strong>
              </span>
            </div>
            <div>
              {examCurrentTotalMarks === metadata.maxMarks ? (
                <span className="marks-meter-badge marks-meter-success">
                  <CheckCircle size={14} /> Allocated: {formatMarks(examCurrentTotalMarks)} M (Match!)
                </span>
              ) : (
                <span className="marks-meter-badge marks-meter-warning">
                  <AlertTriangle size={14} /> Allocated: {formatMarks(examCurrentTotalMarks)} / {metadata.maxMarks} M
                </span>
              )}
            </div>
          </div>



          {/* Tab Selection */}
          <div className="nav-tab-container">
            <button
              className={`nav-tab-btn ${activeTab === 'branding' ? 'active' : ''}`}
              onClick={() => setActiveTab('branding')}
            >
              <ImageIcon size={15} />
              <span>School Details</span>
            </button>
            <button
              className={`nav-tab-btn ${activeTab === 'metadata' ? 'active' : ''}`}
              onClick={() => setActiveTab('metadata')}
            >
              <Settings size={15} />
              <span>Exam Details</span>
            </button>
            <button
              className={`nav-tab-btn ${activeTab === 'sections' ? 'active' : ''}`}
              onClick={() => setActiveTab('sections')}
            >
              <Layers size={15} />
              <span>Questions ({examTotalQuestionsCount})</span>
            </button>
          </div>

          <div className="editor-content">
            {/* TAB 1: SCHOOL DETAILS */}
            {activeTab === 'branding' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className="editor-card">
                  <div className="editor-card-header">
                    <div className="editor-card-title">School Details</div>
                  </div>

                  <div className="form-group">
                    <label>Upload Logo</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      style={{ fontSize: '13px', color: 'var(--text-secondary)' }}
                    />
                    {branding.logo && (
                      <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '14px', background: 'var(--bg-card, #f8fafc)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)' }}>
                        <div style={{
                          width: '64px',
                          height: '64px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          padding: '4px',
                          background: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                        }}>
                          <img
                            src={branding.logo}
                            alt="Logo Preview"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              if (branding.logo !== schoolLogo) {
                                setBranding(prev => ({ ...prev, logo: schoolLogo }));
                              }
                            }}
                            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                          />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>Active Logo</span>
                          <button className="btn btn-sm btn-danger" onClick={removeLogo} style={{ alignSelf: 'flex-start' }}>
                            Remove Logo
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Institution Name</label>
                    <input
                      type="text"
                      value={branding.schoolName}
                      onChange={(e) => setBranding({ ...branding, schoolName: e.target.value })}
                      placeholder="e.g. Greenwood High School"
                    />
                  </div>

                  <div className="form-group">
                    <label>Address / Sub-header</label>
                    <textarea
                      value={branding.schoolAddress}
                      onChange={(e) => setBranding({ ...branding, schoolAddress: e.target.value })}
                      placeholder="Enter institution address and contacts..."
                    />
                  </div>




                </div>

                <div className="warning-badge" style={{ padding: '12px' }}>
                  <Move size={16} />
                  <span>Tip: You can click & drag the school logo directly on the A4 page preview to position it, or drag the bottom-right handle to scale it!</span>
                </div>
              </div>
            )}

            {/* TAB 2: EXAM DETAILS */}
            {activeTab === 'metadata' && (
              <div className="editor-card">
                <div className="editor-card-header">
                  <div className="editor-card-title">Exam Details</div>
                </div>

                <div className="form-group">
                  <label>Examination Title</label>
                  <input
                    type="text"
                    value={metadata.title}
                    onChange={(e) => setMetadata({ ...metadata, title: e.target.value })}
                    placeholder="e.g. Term 1 Summative Assessment"
                  />
                </div>

                <div className="form-group">
                  <label>Subject Name</label>
                  <input
                    type="text"
                    value={metadata.subject}
                    onChange={(e) => setMetadata({ ...metadata, subject: e.target.value })}
                    placeholder="e.g. Computer Science"
                  />
                </div>

                <div className="form-group">
                  <label>Class & Division</label>
                  <input
                    type="text"
                    value={metadata.classDiv}
                    onChange={(e) => setMetadata({ ...metadata, classDiv: e.target.value })}
                    placeholder="e.g. Class X - Div A"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Max Marks</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={metadata.maxMarks}
                      onChange={(e) => setMetadata({ ...metadata, maxMarks: Math.max(0, Number(e.target.value)) })}
                      onBlur={(e) => setMetadata({ ...metadata, maxMarks: Math.max(0, Math.round(Number(e.target.value) * 100) / 100) })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Time Duration</label>
                    <input
                      type="text"
                      value={metadata.duration}
                      onChange={(e) => setMetadata({ ...metadata, duration: e.target.value })}
                      placeholder="e.g. 2 Hours"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>General Instructions</label>
                  <textarea
                    value={metadata.instructions || ''}
                    onChange={(e) => setMetadata({ ...metadata, instructions: e.target.value })}
                    placeholder="e.g. Answer all questions. Each question carries 1 mark."
                  />
                </div>              {/* Validation Badges */}
                <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {examCurrentTotalMarks !== metadata.maxMarks ? (
                    <div className="warning-badge">
                      <AlertTriangle size={14} />
                      <span>Marks Mismatch: Current Questions = {formatMarks(examCurrentTotalMarks)} marks (Target = {formatMarks(metadata.maxMarks)} marks).</span>
                    </div>
                  ) : (
                    <div className="warning-badge" style={{ backgroundColor: 'rgba(16,185,129,0.15)', color: 'var(--success)', borderColor: 'rgba(16,185,129,0.3)' }}>
                      <CheckCircle size={14} />
                      <span>Perfect: Sum of all questions matches targets!</span>
                    </div>
                  )}
                  {hasZeroMark && (
                    <div className="warning-badge" style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.3)' }}>
                      <AlertTriangle size={14} />
                      <span>Warning: One or more questions have 0 marks.</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: SECTIONS & QUESTIONS MANAGEMENT */}
            {activeTab === 'sections' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {sections.map((sec, sIdx) => {
                  const secTotal = getSectionTotalMarks(sec);
                  const isOverProvisioned = secTotal > sec.marks;
                  const isUnderProvisioned = secTotal < sec.marks;

                  return (
                    <div key={sec.id} className="editor-card" style={{ borderLeft: `4px solid var(--accent)` }}>
                      <div className="editor-card-header" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                          <div
                            onClick={() => toggleSectionCollapse(sec.id)}
                            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
                          >
                            <Layers size={16} style={{ color: 'var(--accent)' }} />
                            <span style={{ fontSize: '15.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                              Section {String.fromCharCode(65 + sIdx)}
                            </span>
                            {sec.pageBreakBefore && (
                              <span style={{ fontSize: '10px', fontWeight: '600', backgroundColor: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent)', padding: '2px 6px', borderRadius: '4px', border: '1px solid rgba(99, 102, 241, 0.3)' }}>
                                ✂ Page Break
                              </span>
                            )}
                            {collapsedSections[sec.id] && (
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'normal', marginLeft: '6px' }}>
                                ({sec.questions.length} questions, {secTotal}M)
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                            <button className="btn-icon-only" onClick={() => toggleSectionCollapse(sec.id)} title={collapsedSections[sec.id] ? "Expand Section" : "Collapse Section"}>
                              {collapsedSections[sec.id] ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                            </button>
                            <button className="btn-icon-only" onClick={() => moveSection(sIdx, 'up')} disabled={sIdx === 0}>
                              <ArrowUp size={14} />
                            </button>
                            <button className="btn-icon-only" onClick={() => moveSection(sIdx, 'down')} disabled={sIdx === sections.length - 1}>
                              <ArrowDown size={14} />
                            </button>
                            <button className="btn-icon-only" style={{ color: 'var(--danger)' }} onClick={() => deleteSection(sec.id)}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <div
                          onClick={() => toggleSectionCollapse(sec.id)}
                          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}
                        >
                          {sec.title && (
                            <span style={{ fontWeight: '600', color: 'var(--text-primary)', letterSpacing: '0.2px' }}>{sec.title}</span>
                          )}
                          <span style={{ color: 'var(--accent)', fontSize: '11px', fontWeight: '500', backgroundColor: 'rgba(99, 102, 241, 0.08)', padding: '2px 8px', borderRadius: '12px', border: '1px solid rgba(99, 102, 241, 0.15)' }}>
                            {sec.type === 'mcq' ? 'Multiple Choice (MCQ)' :
                              sec.type === 'match_following' ? 'Match the Following' :
                                sec.type === 'true_false' ? 'True / False' :
                                  sec.type === 'table' ? 'Table Question' :
                                    'Short Answer / Essay'}
                          </span>
                        </div>
                      </div>

                      {!collapsedSections[sec.id] && (
                        <>
                          <div className="form-group">
                            <label>Section Title</label>
                            <input
                              type="text"
                              value={(sec.title || '').toUpperCase()}
                              onChange={(e) => updateSectionMeta(sec.id, 'title', e.target.value.toUpperCase())}
                              style={{ textTransform: 'uppercase' }}
                            />
                          </div>

                          <div className="form-row">
                            <div className="form-group">
                              <label>Declared Section Marks</label>
                              <input
                                type="number"
                                step="any"
                                min="0"
                                value={sec.marks}
                                onChange={(e) => updateSectionMeta(sec.id, 'marks', Math.max(0, Number(e.target.value)))}
                                onBlur={(e) => updateSectionMeta(sec.id, 'marks', Math.max(0, Math.round(Number(e.target.value) * 100) / 100))}
                              />
                            </div>
                            <div className="form-group">
                              <label>Current Questions Total</label>
                              <div style={{
                                padding: '10px 14px',
                                backgroundColor: 'rgba(0,0,0,0.2)',
                                borderRadius: 'var(--radius-sm)',
                                fontSize: '14px',
                                fontWeight: 'bold',
                                color: isOverProvisioned ? 'var(--warning)' : isUnderProvisioned ? 'var(--danger)' : 'var(--success)'
                              }}>
                                {formatMarks(secTotal)} / {formatMarks(sec.marks)} Marks
                              </div>
                            </div>
                          </div>

                          <div className="form-group">
                            <label>Notes / Section Instructions</label>
                            <textarea
                              value={sec.instructions}
                              onChange={(e) => updateSectionMeta(sec.id, 'instructions', e.target.value)}
                              placeholder="e.g. Answer any 5 of the following 7 questions&#10;Each question carries equal marks"
                              rows={3}
                              style={{ minHeight: '65px', resize: 'vertical' }}
                            />
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', marginBottom: '8px' }}>
                            <input
                              type="checkbox"
                              id={`sec-pagebreak-${sec.id}`}
                              checked={!!sec.pageBreakBefore}
                              onChange={(e) => updateSectionMeta(sec.id, 'pageBreakBefore', e.target.checked)}
                              style={{ cursor: 'pointer', margin: 0, width: 'auto' }}
                            />
                            <label
                              htmlFor={`sec-pagebreak-${sec.id}`}
                              style={{ fontSize: '12px', fontWeight: '500', cursor: 'pointer', margin: 0, userSelect: 'none', color: 'var(--text-primary)' }}
                            >
                              Insert Page Break before this section
                            </label>
                          </div>

                          <div className="form-group">
                            <label>Section Question Type</label>
                            <select
                              value={sec.type || 'essay'}
                              onChange={(e) => updateSectionType(sec.id, e.target.value)}
                            >
                              <option value="essay">Short Answer / Essay / Fill Blank</option>
                              <option value="mcq">Multiple Choice (MCQ)</option>
                              <option value="true_false">True / False</option>
                              <option value="match_following">Match the Following</option>
                              <option value="table">Table Question</option>
                            </select>
                          </div>

                          {isOverProvisioned && (
                            <div className="warning-badge" style={{ fontSize: '11px' }}>
                              <AlertTriangle size={12} />
                              <span>Choice Provisioning: Question total ({formatMarks(secTotal)}) exceeds Declared section marks ({formatMarks(sec.marks)}). Permitted for optional choices.</span>
                            </div>
                          )}

                          {/* Questions Area */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <h4 style={{ fontSize: '13px', fontWeight: 'bold', textTransform: 'uppercase' }}>Questions ({sec.questions.length})</h4>
                            </div>

                            {sec.questions.map((q, qIdx) => (
                              <div key={q.id} onPaste={(e) => handlePasteImage(e, sec.id, q.id)} style={{ padding: '12px', backgroundColor: 'var(--bg-editor)', borderRadius: 'var(--radius-sm)', display: 'flex', flexDirection: 'column', gap: '10px', border: '1px solid var(--border-color)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--accent)' }}>
                                      Q{qIdx + 1} ({(sec.type || 'essay').toUpperCase()})
                                    </span>
                                    {q.pageBreakBefore && (
                                      <span style={{ fontSize: '10px', fontWeight: '600', backgroundColor: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent)', padding: '2px 6px', borderRadius: '4px', border: '1px solid rgba(99, 102, 241, 0.3)' }}>
                                        ✂ Page Break
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ display: 'flex', gap: '4px' }}>
                                    <button className="btn-icon-only" style={{ padding: '4px' }} onClick={() => moveQuestion(sec.id, qIdx, 'up')} disabled={qIdx === 0}>
                                      <ArrowUp size={12} />
                                    </button>
                                    <button className="btn-icon-only" style={{ padding: '4px' }} onClick={() => moveQuestion(sec.id, qIdx, 'down')} disabled={qIdx === sec.questions.length - 1}>
                                      <ArrowDown size={12} />
                                    </button>
                                    <button className="btn-icon-only" style={{ padding: '4px', color: 'var(--danger)' }} onClick={() => deleteQuestion(sec.id, q.id)}>
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </div>

                                <div className="form-group">
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                    <label style={{ fontSize: '10px' }}>Question Text</label>
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => handleInsertFormulaClick(`q__text__${sec.id}__${q.id}`, q.text, (val) => updateQuestion(sec.id, q.id, { text: val }))}
                                      title="Insert mathematical formula or equation"
                                      style={{ padding: '2px 8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                    >
                                      <span style={{ fontStyle: 'italic', fontWeight: 'bold' }}>𝑓</span> Formula
                                    </button>
                                  </div>
                                  <textarea
                                    id={`q__text__${sec.id}__${q.id}`}
                                    value={q.text}
                                    placeholder="Enter question details here..."
                                    style={{
                                      minHeight: '60px',
                                      fontSize: '13px',
                                      borderColor: (!q.text || !q.text.trim()) ? 'var(--danger)' : 'var(--border-color)'
                                    }}
                                    onChange={(e) => updateQuestion(sec.id, q.id, { text: e.target.value })}
                                    onFocus={(e) => {
                                      if (e.target.value === 'New Question details here...') {
                                        updateQuestion(sec.id, q.id, { text: '' });
                                      }
                                    }}
                                  />
                                  {(!q.text || !q.text.trim()) && (
                                    <span style={{ color: 'var(--danger)', fontSize: '11px', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                      <AlertTriangle size={12} /> Please enter the question text.
                                    </span>
                                  )}

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                                    <input
                                      type="checkbox"
                                      id={`pagebreak-${sec.id}-${q.id}`}
                                      checked={!!q.pageBreakBefore}
                                      onChange={(e) => updateQuestion(sec.id, q.id, { pageBreakBefore: e.target.checked })}
                                      style={{ cursor: 'pointer', margin: 0, width: 'auto' }}
                                    />
                                    <label
                                      htmlFor={`pagebreak-${sec.id}-${q.id}`}
                                      style={{ fontSize: '11px', fontWeight: '500', cursor: 'pointer', margin: 0, userSelect: 'none', color: 'var(--text-primary)' }}
                                    >
                                      Insert Page Break before this question
                                    </label>
                                  </div>

                                  {/* Question Image Fields - positioned directly below Question Text */}
                                  {sec.type !== 'match_following' && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                                      <label style={{ fontSize: '10px', fontWeight: 'bold' }}>Question Image (Optional)</label>
                                      {q.image ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                          <div
                                            className="editor-image-preview-container"
                                            onDragOver={handleDragOver}
                                            onDragLeave={handleDragLeave}
                                            onDrop={(e) => handleDropImage(e, sec.id, q.id)}
                                          >
                                            <img
                                              src={q.image}
                                              alt="Question"
                                              style={{
                                                maxWidth: '100%',
                                                maxHeight: '150px',
                                                objectFit: 'contain',
                                                borderRadius: 'var(--radius-sm)',
                                                border: '1px solid var(--border-color)',
                                                padding: '2px'
                                              }}
                                            />
                                          </div>
                                          <div style={{ display: 'flex', gap: '6px' }}>
                                            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', margin: 0, padding: '2px 6px', fontSize: '10px' }}>
                                              Change Image
                                              <input
                                                type="file"
                                                accept="image/*"
                                                style={{ display: 'none' }}
                                                onChange={(e) => {
                                                  const file = e.target.files[0];
                                                  if (file) {
                                                    const reader = new FileReader();
                                                    reader.onload = (uploadEvent) => {
                                                      updateQuestion(sec.id, q.id, { image: uploadEvent.target.result });
                                                    };
                                                    reader.readAsDataURL(file);
                                                  }
                                                }}
                                              />
                                            </label>
                                            <button
                                              className="btn btn-danger btn-sm"
                                              style={{ padding: '2px 6px', fontSize: '10px' }}
                                              onClick={() => updateQuestion(sec.id, q.id, { image: '' })}
                                            >
                                              Remove Image
                                            </button>
                                          </div>
                                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                                            <div className="form-group" style={{ margin: 0 }}>
                                              <label style={{ fontSize: '9px' }}>Width (px)</label>
                                              <input
                                                type="number"
                                                value={q.imageWidth || 300}
                                                style={{ padding: '2px 6px', fontSize: '11px' }}
                                                onChange={(e) => updateQuestion(sec.id, q.id, { imageWidth: Number(e.target.value) || 0 })}
                                              />
                                            </div>
                                            <div className="form-group" style={{ margin: 0 }}>
                                              <label style={{ fontSize: '9px' }}>Height (px)</label>
                                              <input
                                                type="number"
                                                value={q.imageHeight || 200}
                                                style={{ padding: '2px 6px', fontSize: '11px' }}
                                                onChange={(e) => updateQuestion(sec.id, q.id, { imageHeight: Number(e.target.value) || 0 })}
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      ) : (
                                        <label
                                          className="image-upload-dashed-zone"
                                          style={{ padding: '8px 12px', gap: '4px' }}
                                          onDragOver={handleDragOver}
                                          onDragLeave={handleDragLeave}
                                          onDrop={(e) => handleDropImage(e, sec.id, q.id)}
                                        >
                                          <ImageIcon size={14} className="text-secondary" />
                                          <span style={{ fontSize: '10px' }}>Upload Question Image (click, drag, or Ctrl+V)</span>
                                          <input
                                            type="file"
                                            accept="image/*"
                                            style={{ display: 'none' }}
                                            onChange={(e) => {
                                              const file = e.target.files[0];
                                              if (file) {
                                                const reader = new FileReader();
                                                reader.onload = (uploadEvent) => {
                                                  updateQuestion(sec.id, q.id, { image: uploadEvent.target.result });
                                                };
                                                reader.readAsDataURL(file);
                                              }
                                            }}
                                          />
                                        </label>
                                      )}
                                    </div>
                                  )}

                                  {/* Match the Following Specific Fields */}
                                  {sec.type === 'match_following' && q.matchPairs && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                                      {/* ... rest of logic */}
                                    </div>
                                  )}
                                  {(sec.type === 'essay' && q.type !== 'mcq') && (
                                    <button
                                      className="btn btn-secondary btn-sm"
                                      style={{ alignSelf: 'flex-start', marginTop: '4px', fontSize: '11px', padding: '4px 8px' }}
                                      onClick={() => {
                                        const text = q.text + ' _______';
                                        updateQuestion(sec.id, q.id, { text });
                                      }}
                                    >
                                      Insert Blank
                                    </button>
                                  )}
                                </div>

                                <div className="form-group">
                                  <label style={{ fontSize: '10px' }}>Question Marks</label>
                                  {q.subQuestions && q.subQuestions.length > 0 ? (
                                    <div style={{
                                      padding: '6px 10px',
                                      fontSize: '13px',
                                      fontWeight: 'bold',
                                      backgroundColor: 'rgba(99, 102, 241, 0.15)',
                                      borderRadius: 'var(--radius-sm)',
                                      border: '1px solid var(--accent)',
                                      color: 'var(--accent)'
                                    }}>
                                      {formatMarks(getQuestionMarks(q))} Marks (Calculated from sub-questions)
                                    </div>
                                  ) : (
                                    <input
                                      type="number"
                                      step="any"
                                      min="0"
                                      value={q.marks}
                                      style={{ padding: '6px 10px', fontSize: '13px' }}
                                      onChange={(e) => updateQuestion(sec.id, q.id, { marks: Math.max(0, Number(e.target.value)) })}
                                      onBlur={(e) => updateQuestion(sec.id, q.id, { marks: Math.max(0, Math.round(Number(e.target.value) * 100) / 100) })}
                                    />
                                  )}
                                </div>

                                {/* MCQ Specific Fields */}
                                {(sec.type === 'mcq' || q.type === 'mcq' || (Array.isArray(q.options) && q.options.length > 0)) && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <label style={{ fontSize: '10px', fontWeight: 'bold' }}>Options</label>
                                      <button
                                        type="button"
                                        className="btn-secondary"
                                        style={{ padding: '2px 8px', fontSize: '11px', borderRadius: '4px' }}
                                        onClick={() => {
                                          const currentOpts = Array.isArray(q.options) && q.options.length > 0 ? q.options : ['', '', '', ''];
                                          const newOpts = [...currentOpts, ''];
                                          updateQuestion(sec.id, q.id, { options: newOpts, type: 'mcq' });
                                        }}
                                      >
                                        + Add Option
                                      </button>
                                    </div>
                                    {(Array.isArray(q.options) && q.options.length > 0 ? q.options : ['', '', '', '']).map((opt, oIdx) => (
                                      <div key={oIdx} style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '8px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(0,0,0,0.1)' }}>
                                        <div style={{ display: 'flex', gap: '6px', width: '100%', alignItems: 'flex-start' }}>
                                          <span style={{ fontSize: '13px', fontWeight: 'bold', paddingTop: '6px', minWidth: '18px' }}>
                                            {String.fromCharCode(65 + oIdx)}.
                                          </span>
                                          <textarea
                                            id={`q__opt__${sec.id}__${q.id}__${oIdx}`}
                                            value={getOptionText(opt)}
                                            rows={getOptionText(opt) && getOptionText(opt).includes('\n') ? Math.max(2, getOptionText(opt).split('\n').length) : 1}
                                            placeholder={`Option ${String.fromCharCode(65 + oIdx)} text...`}
                                            className="mcq-option-textarea"
                                            style={{
                                              padding: '6px 8px',
                                              fontSize: '12px',
                                              flex: 1,
                                              minHeight: '34px',
                                              resize: 'vertical',
                                              fontFamily: 'inherit'
                                            }}
                                            onChange={(e) => {
                                              if (!Array.isArray(q.options) || q.options.length === 0) {
                                                const initOpts = ['', '', '', ''];
                                                initOpts[oIdx] = e.target.value;
                                                updateQuestion(sec.id, q.id, { options: initOpts, type: 'mcq' });
                                              } else {
                                                updateOptionText(sec.id, q.id, oIdx, e.target.value);
                                              }
                                            }}
                                          />
                                          <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => handleInsertFormulaClick(
                                              `q__opt__${sec.id}__${q.id}__${oIdx}`,
                                              getOptionText(opt),
                                              (val) => {
                                                if (!Array.isArray(q.options) || q.options.length === 0) {
                                                  const initOpts = ['', '', '', ''];
                                                  initOpts[oIdx] = val;
                                                  updateQuestion(sec.id, q.id, { options: initOpts, type: 'mcq' });
                                                } else {
                                                  updateOptionText(sec.id, q.id, oIdx, val);
                                                }
                                              }
                                            )}
                                            title="Insert formula"
                                            style={{ padding: '4px 6px', fontSize: '11px', height: '34px' }}
                                          >
                                            <span style={{ fontStyle: 'italic', fontWeight: 'bold' }}>𝑓</span>
                                          </button>
                                          {(Array.isArray(q.options) ? q.options.length > 2 : false) && (
                                            <button
                                              type="button"
                                              title="Remove Option"
                                              style={{
                                                background: 'none',
                                                border: 'none',
                                                color: 'var(--danger, #ef4444)',
                                                cursor: 'pointer',
                                                fontSize: '14px',
                                                padding: '6px 4px',
                                                lineHeight: 1
                                              }}
                                              onClick={() => {
                                                const currentOpts = Array.isArray(q.options) ? q.options : ['', '', '', ''];
                                                const newOpts = currentOpts.filter((_, idx) => idx !== oIdx);
                                                updateQuestion(sec.id, q.id, { options: newOpts });
                                              }}
                                            >
                                              ✕
                                            </button>
                                          )}
                                        </div>

                                        {/* Option Image Controls */}
                                        {getOptionImage(opt) ? (
                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginLeft: '24px', marginTop: '2px' }}>
                                            <div
                                              className="editor-image-preview-container"
                                              onDragOver={handleDragOver}
                                              onDragLeave={handleDragLeave}
                                              onDrop={(e) => handleDropImage(e, sec.id, q.id, null, oIdx)}
                                            >
                                              <img
                                                src={getOptionImage(opt)}
                                                alt={`Option ${String.fromCharCode(65 + oIdx)}`}
                                                style={{
                                                  maxWidth: '100%',
                                                  maxHeight: '100px',
                                                  objectFit: 'contain',
                                                  borderRadius: 'var(--radius-sm)',
                                                  border: '1px solid var(--border-color)',
                                                  padding: '2px'
                                                }}
                                              />
                                            </div>
                                            <div style={{ display: 'flex', gap: '6px' }}>
                                              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', margin: 0, padding: '2px 6px', fontSize: '10px' }}>
                                                Change Image
                                                <input
                                                  type="file"
                                                  accept="image/*"
                                                  style={{ display: 'none' }}
                                                  onChange={(e) => {
                                                    const file = e.target.files[0];
                                                    if (file) {
                                                      const reader = new FileReader();
                                                      reader.onload = (uploadEvent) => {
                                                        updateOptionImage(sec.id, q.id, oIdx, { image: uploadEvent.target.result });
                                                      };
                                                      reader.readAsDataURL(file);
                                                    }
                                                  }}
                                                />
                                              </label>
                                              <button
                                                type="button"
                                                className="btn btn-danger btn-sm"
                                                style={{ padding: '2px 6px', fontSize: '10px' }}
                                                onClick={() => updateOptionImage(sec.id, q.id, oIdx, { image: '' })}
                                              >
                                                Remove Image
                                              </button>
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                                              <div className="form-group" style={{ margin: 0 }}>
                                                <label style={{ fontSize: '9px' }}>Width (px)</label>
                                                <input
                                                  type="number"
                                                  value={getOptionImageWidth(opt)}
                                                  style={{ padding: '2px 6px', fontSize: '11px' }}
                                                  onChange={(e) => updateOptionImage(sec.id, q.id, oIdx, { imageWidth: Number(e.target.value) || 0 })}
                                                />
                                              </div>
                                              <div className="form-group" style={{ margin: 0 }}>
                                                <label style={{ fontSize: '9px' }}>Height (px)</label>
                                                <input
                                                  type="number"
                                                  value={getOptionImageHeight(opt)}
                                                  style={{ padding: '2px 6px', fontSize: '11px' }}
                                                  onChange={(e) => updateOptionImage(sec.id, q.id, oIdx, { imageHeight: Number(e.target.value) || 0 })}
                                                />
                                              </div>
                                            </div>
                                          </div>
                                        ) : (
                                          <div style={{ marginLeft: '24px' }}>
                                            <label
                                              className="image-upload-dashed-zone"
                                              style={{ padding: '4px 8px', gap: '4px', fontSize: '10px' }}
                                              onDragOver={handleDragOver}
                                              onDragLeave={handleDragLeave}
                                              onDrop={(e) => handleDropImage(e, sec.id, q.id, null, oIdx)}
                                            >
                                              <ImageIcon size={12} className="text-secondary" />
                                              <span>Upload Option Image (click, drag, or Ctrl+V)</span>
                                              <input
                                                type="file"
                                                accept="image/*"
                                                style={{ display: 'none' }}
                                                onChange={(e) => {
                                                  const file = e.target.files[0];
                                                  if (file) {
                                                    const reader = new FileReader();
                                                    reader.onload = (uploadEvent) => {
                                                      updateOptionImage(sec.id, q.id, oIdx, { image: uploadEvent.target.result });
                                                    };
                                                    reader.readAsDataURL(file);
                                                  }
                                                }}
                                              />
                                            </label>
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Essay Specific Fields & Sub-Questions */}
                                {sec.type === 'essay' && q.type !== 'mcq' && (!Array.isArray(q.options) || !q.options.some(opt => getOptionText(opt).trim() !== '' || getOptionImage(opt))) && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {(!q.subQuestions || q.subQuestions.length === 0) && (
                                      <div className="form-group">
                                        <label style={{ fontSize: '10px' }}>Blank lines for printing</label>
                                        <input
                                          type="number"
                                          min="0"
                                          value={q.blankLines}
                                          style={{ padding: '6px 10px', fontSize: '13px' }}
                                          onChange={(e) => updateQuestion(sec.id, q.id, { blankLines: e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0) })}
                                        />
                                      </div>
                                    )}

                                    {/* Sub-Questions Management Area */}
                                    <div style={{
                                      border: '1px solid var(--border-color)',
                                      borderRadius: 'var(--radius-sm)',
                                      padding: '10px',
                                      backgroundColor: 'rgba(0,0,0,0.15)',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '10px'
                                    }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
                                          Sub-Questions {q.subQuestions && q.subQuestions.length > 0 ? `(${q.subQuestions.length})` : ''}
                                        </span>
                                        {(!q.subQuestions || q.subQuestions.length === 0) && (
                                          <button
                                            className="btn btn-secondary btn-sm"
                                            style={{ padding: '3px 8px', fontSize: '11px' }}
                                            onClick={() => addSubQuestion(sec.id, q.id)}
                                          >
                                            + Add Sub-Question
                                          </button>
                                        )}
                                      </div>

                                      {q.subQuestions && q.subQuestions.map((sq, sqIdx) => (
                                        <div
                                          key={sq.id}
                                          style={{
                                            padding: '10px',
                                            backgroundColor: 'var(--bg-card)',
                                            borderRadius: 'var(--radius-sm)',
                                            border: '1px solid var(--border-color)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '8px'
                                          }}
                                        >
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--accent)' }}>
                                              Sub-Question {sq.label || `(${String.fromCharCode(97 + (sqIdx % 26))})`}
                                            </span>
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                              <button
                                                className="btn-icon-only"
                                                style={{ padding: '2px 4px' }}
                                                onClick={() => moveSubQuestion(sec.id, q.id, sqIdx, 'up')}
                                                disabled={sqIdx === 0}
                                                title="Move Up"
                                              >
                                                <ArrowUp size={12} />
                                              </button>
                                              <button
                                                className="btn-icon-only"
                                                style={{ padding: '2px 4px' }}
                                                onClick={() => moveSubQuestion(sec.id, q.id, sqIdx, 'down')}
                                                disabled={sqIdx === q.subQuestions.length - 1}
                                                title="Move Down"
                                              >
                                                <ArrowDown size={12} />
                                              </button>
                                              <button
                                                className="btn-icon-only"
                                                style={{ padding: '2px 4px', color: 'var(--danger)' }}
                                                onClick={() => deleteSubQuestion(sec.id, q.id, sq.id)}
                                                title="Delete Sub-Question"
                                              >
                                                <Trash2 size={12} />
                                              </button>
                                            </div>
                                          </div>

                                          <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '8px' }}>
                                            <div className="form-group" style={{ margin: 0 }}>
                                              <label style={{ fontSize: '9px' }}>Label</label>
                                              <input
                                                type="text"
                                                value={sq.label || `(${String.fromCharCode(97 + (sqIdx % 26))})`}
                                                style={{ padding: '4px 6px', fontSize: '12px' }}
                                                onChange={(e) => updateSubQuestion(sec.id, q.id, sq.id, { label: e.target.value })}
                                              />
                                            </div>

                                            <div className="form-group" style={{ margin: 0 }}>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                                                <label style={{ fontSize: '9px' }}>Sub-Question Text</label>
                                                <button
                                                  type="button"
                                                  className="btn btn-secondary btn-sm"
                                                  onClick={() => handleInsertFormulaClick(`q__sqtext__${sec.id}__${q.id}__${sq.id}`, sq.text, (val) => updateSubQuestion(sec.id, q.id, sq.id, { text: val }))}
                                                  title="Insert formula"
                                                  style={{ padding: '1px 6px', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '3px' }}
                                                >
                                                  <span style={{ fontStyle: 'italic', fontWeight: 'bold' }}>𝑓</span> Formula
                                                </button>
                                              </div>
                                              <textarea
                                                id={`q__sqtext__${sec.id}__${q.id}__${sq.id}`}
                                                value={sq.text}
                                                placeholder="Enter sub-question text..."
                                                style={{
                                                  minHeight: '45px',
                                                  fontSize: '12px',
                                                  borderColor: (!sq.text || !sq.text.trim()) ? 'var(--danger)' : 'var(--border-color)'
                                                }}
                                                onChange={(e) => updateSubQuestion(sec.id, q.id, sq.id, { text: e.target.value })}
                                              />
                                              {(!sq.text || !sq.text.trim()) && (
                                                <span style={{ color: 'var(--danger)', fontSize: '10px', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                                  <AlertTriangle size={10} /> Please enter sub-question text.
                                                </span>
                                              )}
                                              <button
                                                className="btn btn-secondary btn-sm"
                                                style={{ alignSelf: 'flex-start', marginTop: '4px', fontSize: '10px', padding: '2px 6px' }}
                                                onClick={() => {
                                                  const text = sq.text + ' _______';
                                                  updateSubQuestion(sec.id, q.id, sq.id, { text });
                                                }}
                                              >
                                                Insert Blank
                                              </button>

                                              {/* Sub-Question Image Controls - positioned directly below text */}
                                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                                                <label style={{ fontSize: '9px', fontWeight: 'bold' }}>Sub-Question Image (Optional)</label>
                                                {sq.image ? (
                                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                                    <div
                                                      className="editor-image-preview-container"
                                                      onDragOver={handleDragOver}
                                                      onDragLeave={handleDragLeave}
                                                      onDrop={(e) => handleDropImage(e, sec.id, q.id, sq.id)}
                                                    >
                                                      <img
                                                        src={sq.image}
                                                        alt="Sub-question diagram"
                                                        style={{
                                                          maxWidth: '100%',
                                                          maxHeight: '120px',
                                                          objectFit: 'contain',
                                                          borderRadius: 'var(--radius-sm)',
                                                          border: '1px solid var(--border-color)',
                                                          padding: '2px'
                                                        }}
                                                      />
                                                    </div>
                                                    <div style={{ display: 'flex', gap: '6px' }}>
                                                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', margin: 0, padding: '2px 6px', fontSize: '10px' }}>
                                                        Change Image
                                                        <input
                                                          type="file"
                                                          accept="image/*"
                                                          style={{ display: 'none' }}
                                                          onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                              const reader = new FileReader();
                                                              reader.onload = (uploadEvent) => {
                                                                updateSubQuestion(sec.id, q.id, sq.id, { image: uploadEvent.target.result });
                                                              };
                                                              reader.readAsDataURL(file);
                                                            }
                                                          }}
                                                        />
                                                      </label>
                                                      <button
                                                        className="btn btn-danger btn-sm"
                                                        style={{ padding: '2px 6px', fontSize: '10px' }}
                                                        onClick={() => updateSubQuestion(sec.id, q.id, sq.id, { image: '' })}
                                                      >
                                                        Remove Image
                                                      </button>
                                                    </div>
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                                                      <div className="form-group" style={{ margin: 0 }}>
                                                        <label style={{ fontSize: '9px' }}>Width (px)</label>
                                                        <input
                                                          type="number"
                                                          value={sq.imageWidth || 300}
                                                          style={{ padding: '2px 6px', fontSize: '11px' }}
                                                          onChange={(e) => updateSubQuestion(sec.id, q.id, sq.id, { imageWidth: Number(e.target.value) || 0 })}
                                                        />
                                                      </div>
                                                      <div className="form-group" style={{ margin: 0 }}>
                                                        <label style={{ fontSize: '9px' }}>Height (px)</label>
                                                        <input
                                                          type="number"
                                                          value={sq.imageHeight || 200}
                                                          style={{ padding: '2px 6px', fontSize: '11px' }}
                                                          onChange={(e) => updateSubQuestion(sec.id, q.id, sq.id, { imageHeight: Number(e.target.value) || 0 })}
                                                        />
                                                      </div>
                                                    </div>
                                                  </div>
                                                ) : (
                                                  <label
                                                    className="image-upload-dashed-zone"
                                                    style={{ padding: '8px 12px', gap: '4px' }}
                                                    onDragOver={handleDragOver}
                                                    onDragLeave={handleDragLeave}
                                                    onDrop={(e) => handleDropImage(e, sec.id, q.id, sq.id)}
                                                  >
                                                    <ImageIcon size={14} className="text-secondary" />
                                                    <span style={{ fontSize: '10px' }}>Upload Sub-Question Image (click, drag, or Ctrl+V)</span>
                                                    <input
                                                      type="file"
                                                      accept="image/*"
                                                      style={{ display: 'none' }}
                                                      onChange={(e) => {
                                                        const file = e.target.files[0];
                                                        if (file) {
                                                          const reader = new FileReader();
                                                          reader.onload = (uploadEvent) => {
                                                            updateSubQuestion(sec.id, q.id, sq.id, { image: uploadEvent.target.result });
                                                          };
                                                          reader.readAsDataURL(file);
                                                        }
                                                      }}
                                                    />
                                                  </label>
                                                )}
                                              </div>
                                            </div>
                                          </div>

                                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                            <div className="form-group" style={{ margin: 0 }}>
                                              <label style={{ fontSize: '9px' }}>Sub-Question Marks</label>
                                              <input
                                                type="number"
                                                step="any"
                                                min="0"
                                                value={sq.marks}
                                                style={{ padding: '4px 6px', fontSize: '12px' }}
                                                onChange={(e) => updateSubQuestion(sec.id, q.id, sq.id, { marks: Math.max(0, Number(e.target.value)) })}
                                                onBlur={(e) => updateSubQuestion(sec.id, q.id, sq.id, { marks: Math.max(0, Math.round(Number(e.target.value) * 100) / 100) })}
                                              />
                                            </div>
                                            <div className="form-group" style={{ margin: 0 }}>
                                              <label style={{ fontSize: '9px' }}>Blank Lines for printing</label>
                                              <input
                                                type="number"
                                                min="0"
                                                value={sq.blankLines !== undefined ? sq.blankLines : 4}
                                                style={{ padding: '4px 6px', fontSize: '12px' }}
                                                onChange={(e) => updateSubQuestion(sec.id, q.id, sq.id, { blankLines: e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0) })}
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                        <input
                                          type="checkbox"
                                          checked={!!q.pageBreakBefore}
                                          onChange={(e) => updateQuestion(sec.id, q.id, { pageBreakBefore: e.target.checked })}
                                        />
                                        <label style={{ fontSize: '11px' }}>Page break before question</label>
                                      </div>
                                      {q.subQuestions && q.subQuestions.length > 0 && (
                                        <button
                                          className="btn btn-secondary btn-sm"
                                          style={{ alignSelf: 'flex-end', padding: '4px 10px', fontSize: '11px' }}
                                          onClick={() => addSubQuestion(sec.id, q.id)}
                                        >
                                          + Add Sub-Question
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {/* Match the Following Specific Fields */}
                                {sec.type === 'match_following' && q.matchPairs && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <label style={{ fontSize: '10px', fontWeight: 'bold' }}>Match Pairs (Column A & Column B)</label>
                                    </div>

                                    {/* Column Headings Banner */}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '4px 8px', backgroundColor: 'rgba(99, 102, 241, 0.1)', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' }}>
                                      <span>Column A</span>
                                      <span>Column B</span>
                                    </div>

                                    {q.matchPairs.map((pair, pIdx) => (
                                      <div key={pIdx} style={{ display: 'flex', flexDirection: 'column', gap: '6px', border: '1px solid var(--border-color)', padding: '8px', borderRadius: '6px', backgroundColor: 'rgba(0,0,0,0.05)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                          <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--accent)' }}>Pair {pIdx + 1}</span>
                                          {q.matchPairs.length > 1 && (
                                            <button
                                              type="button"
                                              className="btn btn-danger btn-sm"
                                              style={{ padding: '2px 6px', fontSize: '10px' }}
                                              onClick={() => {
                                                updateQuestion(sec.id, q.id, {
                                                  matchPairs: q.matchPairs.filter((_, idx) => idx !== pIdx),
                                                  _shuffledB: null
                                                });
                                              }}
                                            >
                                              <Trash2 size={12} /> Remove
                                            </button>
                                          )}
                                        </div>

                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                          {/* Column A Item */}
                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                            <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Col A ({pIdx + 1})</span>
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                              <input
                                                id={`q__matcha__${sec.id}__${q.id}__${pIdx}`}
                                                type="text"
                                                placeholder="Premise text"
                                                value={pair.premise || ''}
                                                style={{ padding: '4px 8px', fontSize: '12px', flex: 1 }}
                                                onChange={(e) => {
                                                  const newPairs = [...q.matchPairs];
                                                  newPairs[pIdx] = { ...newPairs[pIdx], premise: e.target.value };
                                                  updateQuestion(sec.id, q.id, { matchPairs: newPairs, _shuffledB: null });
                                                }}
                                              />
                                              <button
                                                type="button"
                                                className="btn btn-secondary btn-sm"
                                                onClick={() => handleInsertFormulaClick(
                                                  `q__matcha__${sec.id}__${q.id}__${pIdx}`,
                                                  pair.premise || '',
                                                  (val) => {
                                                    const newPairs = [...q.matchPairs];
                                                    newPairs[pIdx] = { ...newPairs[pIdx], premise: val };
                                                    updateQuestion(sec.id, q.id, { matchPairs: newPairs, _shuffledB: null });
                                                  }
                                                )}
                                                style={{ padding: '2px 6px', fontSize: '11px' }}
                                                title="Insert formula"
                                              >
                                                <span style={{ fontStyle: 'italic', fontWeight: 'bold' }}>𝑓</span>
                                              </button>
                                            </div>
                                            {pair.premiseImage ? (
                                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                                                <img
                                                  src={pair.premiseImage}
                                                  alt="Col A Preview"
                                                  style={{ width: '40px', height: '40px', objectFit: 'contain', border: '1px solid var(--border-color)', borderRadius: '4px', backgroundColor: '#fff' }}
                                                />
                                                <button
                                                  type="button"
                                                  style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '11px' }}
                                                  onClick={() => {
                                                    const newPairs = [...q.matchPairs];
                                                    newPairs[pIdx] = { ...newPairs[pIdx], premiseImage: '' };
                                                    updateQuestion(sec.id, q.id, { matchPairs: newPairs, _shuffledB: null });
                                                  }}
                                                >
                                                  ✕ Remove Image
                                                </button>
                                              </div>
                                            ) : (
                                              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontSize: '11px', color: 'var(--accent)', marginTop: '2px' }}>
                                                <ImageIcon size={13} />
                                                <span>Add Image</span>
                                                <input
                                                  type="file"
                                                  accept="image/*"
                                                  style={{ display: 'none' }}
                                                  onChange={(e) => {
                                                    const file = e.target.files[0];
                                                    if (file) {
                                                      const reader = new FileReader();
                                                      reader.onload = (uploadEvent) => {
                                                        const newPairs = [...q.matchPairs];
                                                        newPairs[pIdx] = { ...newPairs[pIdx], premiseImage: uploadEvent.target.result };
                                                        updateQuestion(sec.id, q.id, { matchPairs: newPairs, _shuffledB: null });
                                                      };
                                                      reader.readAsDataURL(file);
                                                    }
                                                  }}
                                                />
                                              </label>
                                            )}
                                          </div>

                                          {/* Column B Item */}
                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                            <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Col B ({String.fromCharCode(97 + (pIdx % 26))})</span>
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                              <input
                                                id={`q__matchb__${sec.id}__${q.id}__${pIdx}`}
                                                type="text"
                                                placeholder="Response text"
                                                value={pair.response || ''}
                                                style={{ padding: '4px 8px', fontSize: '12px', flex: 1 }}
                                                onChange={(e) => {
                                                  const newPairs = [...q.matchPairs];
                                                  newPairs[pIdx] = { ...newPairs[pIdx], response: e.target.value };
                                                  updateQuestion(sec.id, q.id, { matchPairs: newPairs, _shuffledB: null });
                                                }}
                                              />
                                              <button
                                                type="button"
                                                className="btn btn-secondary btn-sm"
                                                onClick={() => handleInsertFormulaClick(
                                                  `q__matchb__${sec.id}__${q.id}__${pIdx}`,
                                                  pair.response || '',
                                                  (val) => {
                                                    const newPairs = [...q.matchPairs];
                                                    newPairs[pIdx] = { ...newPairs[pIdx], response: val };
                                                    updateQuestion(sec.id, q.id, { matchPairs: newPairs, _shuffledB: null });
                                                  }
                                                )}
                                                style={{ padding: '2px 6px', fontSize: '11px' }}
                                                title="Insert formula"
                                              >
                                                <span style={{ fontStyle: 'italic', fontWeight: 'bold' }}>𝑓</span>
                                              </button>
                                            </div>
                                            {pair.responseImage ? (
                                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                                                <img
                                                  src={pair.responseImage}
                                                  alt="Col B Preview"
                                                  style={{ width: '40px', height: '40px', objectFit: 'contain', border: '1px solid var(--border-color)', borderRadius: '4px', backgroundColor: '#fff' }}
                                                />
                                                <button
                                                  type="button"
                                                  style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '11px' }}
                                                  onClick={() => {
                                                    const newPairs = [...q.matchPairs];
                                                    newPairs[pIdx] = { ...newPairs[pIdx], responseImage: '' };
                                                    updateQuestion(sec.id, q.id, { matchPairs: newPairs, _shuffledB: null });
                                                  }}
                                                >
                                                  ✕ Remove Image
                                                </button>
                                              </div>
                                            ) : (
                                              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontSize: '11px', color: 'var(--accent)', marginTop: '2px' }}>
                                                <ImageIcon size={13} />
                                                <span>Add Image</span>
                                                <input
                                                  type="file"
                                                  accept="image/*"
                                                  style={{ display: 'none' }}
                                                  onChange={(e) => {
                                                    const file = e.target.files[0];
                                                    if (file) {
                                                      const reader = new FileReader();
                                                      reader.onload = (uploadEvent) => {
                                                        const newPairs = [...q.matchPairs];
                                                        newPairs[pIdx] = { ...newPairs[pIdx], responseImage: uploadEvent.target.result };
                                                        updateQuestion(sec.id, q.id, { matchPairs: newPairs, _shuffledB: null });
                                                      };
                                                      reader.readAsDataURL(file);
                                                    }
                                                  }}
                                                />
                                              </label>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    ))}

                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      style={{ width: '100%', padding: '6px 12px', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', marginTop: '2px' }}
                                      onClick={() => {
                                        updateQuestion(sec.id, q.id, {
                                          matchPairs: [...q.matchPairs, { premise: '', premiseImage: '', response: '', responseImage: '' }],
                                          _shuffledB: null
                                        });
                                      }}
                                    >
                                      <Plus size={13} /> Add Pair
                                    </button>

                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                                      <input
                                        type="checkbox"
                                        id={`shuffle-${q.id}`}
                                        checked={q.shuffleB}
                                        onChange={(e) => updateQuestion(sec.id, q.id, { shuffleB: e.target.checked, _shuffledB: null })}
                                      />
                                      <label htmlFor={`shuffle-${q.id}`} style={{ fontSize: '11px', textTransform: 'none' }}>
                                        Shuffle Column B in preview/exports
                                      </label>
                                    </div>
                                  </div>
                                )}

                                {/* Table Question Specific Fields */}
                                {sec.type === 'table' && q.tableData && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <label style={{ fontSize: '10px', fontWeight: 'bold' }}>Table Configuration</label>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                      <div className="form-group" style={{ margin: 0 }}>
                                        <label style={{ fontSize: '10px' }}>Rows (excl. header)</label>
                                        <input
                                          type="number"
                                          min="1"
                                          max="20"
                                          value={q.tableRows - 1}
                                          style={{ padding: '4px 8px', fontSize: '12px' }}
                                          onChange={(e) => {
                                            const bodyRows = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                                            const totalRows = bodyRows + 1;
                                            const cols = q.tableCols || 3;
                                            const newData = { ...q.tableData };
                                            const currentBodyRows = newData.rows || [];
                                            const newBodyRows = [];
                                            for (let r = 0; r < bodyRows; r++) {
                                              if (r < currentBodyRows.length) {
                                                const existingRow = [...currentBodyRows[r]];
                                                while (existingRow.length < cols) existingRow.push('');
                                                newBodyRows.push(existingRow.slice(0, cols));
                                              } else {
                                                newBodyRows.push(Array(cols).fill(''));
                                              }
                                            }
                                            newData.rows = newBodyRows;
                                            updateQuestion(sec.id, q.id, { tableRows: totalRows, tableData: newData });
                                          }}
                                        />
                                      </div>
                                      <div className="form-group" style={{ margin: 0 }}>
                                        <label style={{ fontSize: '10px' }}>Columns</label>
                                        <input
                                          type="number"
                                          min="1"
                                          max="10"
                                          value={q.tableCols}
                                          style={{ padding: '4px 8px', fontSize: '12px' }}
                                          onChange={(e) => {
                                            const cols = Math.max(1, Math.min(10, Number(e.target.value) || 1));
                                            const newData = { ...q.tableData };
                                            const oldHeaders = newData.headers || [];
                                            const newHeaders = [];
                                            for (let c = 0; c < cols; c++) {
                                              newHeaders.push(c < oldHeaders.length ? oldHeaders[c] : `Column ${c + 1}`);
                                            }
                                            newData.headers = newHeaders;
                                            newData.rows = (newData.rows || []).map(row => {
                                              const newRow = [];
                                              for (let c = 0; c < cols; c++) {
                                                newRow.push(c < row.length ? row[c] : '');
                                              }
                                              return newRow;
                                            });
                                            updateQuestion(sec.id, q.id, { tableCols: cols, tableData: newData });
                                          }}
                                        />
                                      </div>
                                    </div>

                                    {/* Table header cells */}
                                    <label style={{ fontSize: '10px', fontWeight: 'bold' }}>Header Row (Bold)</label>
                                    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${q.tableCols}, 1fr)`, gap: '6px' }}>
                                      {q.tableData.headers.map((h, hIdx) => (
                                        <div key={hIdx} style={{ display: 'flex', gap: '2px' }}>
                                          <input
                                            id={`q__tblh__${sec.id}__${q.id}__${hIdx}`}
                                            type="text"
                                            value={h}
                                            placeholder={`Header ${hIdx + 1}`}
                                            style={{ padding: '4px 6px', fontSize: '11px', fontWeight: 'bold', flex: 1 }}
                                            onChange={(e) => {
                                              const newData = { ...q.tableData };
                                              const newHeaders = [...newData.headers];
                                              newHeaders[hIdx] = e.target.value;
                                              newData.headers = newHeaders;
                                              updateQuestion(sec.id, q.id, { tableData: newData });
                                            }}
                                          />
                                          <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => handleInsertFormulaClick(
                                              `q__tblh__${sec.id}__${q.id}__${hIdx}`,
                                              h,
                                              (val) => {
                                                const newData = { ...q.tableData };
                                                const newHeaders = [...newData.headers];
                                                newHeaders[hIdx] = val;
                                                newData.headers = newHeaders;
                                                updateQuestion(sec.id, q.id, { tableData: newData });
                                              }
                                            )}
                                            style={{ padding: '2px 4px', fontSize: '10px' }}
                                            title="Insert formula"
                                          >
                                            <span style={{ fontStyle: 'italic', fontWeight: 'bold' }}>𝑓</span>
                                          </button>
                                        </div>
                                      ))}
                                    </div>

                                    {/* Table body cells */}
                                    <label style={{ fontSize: '10px', fontWeight: 'bold' }}>Body Rows (Regular)</label>
                                    {q.tableData.rows.map((row, rIdx) => (
                                      <div key={rIdx} style={{ display: 'grid', gridTemplateColumns: `repeat(${q.tableCols}, 1fr)`, gap: '6px' }}>
                                        {row.map((cell, cIdx) => (
                                          <div key={cIdx} style={{ display: 'flex', gap: '2px' }}>
                                            <input
                                              id={`q__tblc__${sec.id}__${q.id}__${rIdx}__${cIdx}`}
                                              type="text"
                                              value={cell}
                                              placeholder={`R${rIdx + 1}C${cIdx + 1}`}
                                              style={{ padding: '4px 6px', fontSize: '11px', flex: 1 }}
                                              onChange={(e) => {
                                                const newData = { ...q.tableData };
                                                const newRows = newData.rows.map(r => [...r]);
                                                newRows[rIdx][cIdx] = e.target.value;
                                                newData.rows = newRows;
                                                updateQuestion(sec.id, q.id, { tableData: newData });
                                              }}
                                            />
                                            <button
                                              type="button"
                                              className="btn btn-secondary btn-sm"
                                              onClick={() => handleInsertFormulaClick(
                                                `q__tblc__${sec.id}__${q.id}__${rIdx}__${cIdx}`,
                                                cell,
                                                (val) => {
                                                  const newData = { ...q.tableData };
                                                  const newRows = newData.rows.map(r => [...r]);
                                                  newRows[rIdx][cIdx] = val;
                                                  newData.rows = newRows;
                                                  updateQuestion(sec.id, q.id, { tableData: newData });
                                                }
                                              )}
                                              style={{ padding: '2px 4px', fontSize: '10px' }}
                                              title="Insert formula"
                                            >
                                              <span style={{ fontStyle: 'italic', fontWeight: 'bold' }}>𝑓</span>
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', flexWrap: 'wrap', gap: '8px' }}>
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontSize: '12px',
                                fontWeight: 'bold'
                              }}>
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                                  Current Section Total:
                                </span>
                                <span style={{
                                  padding: '4px 10px',
                                  backgroundColor: 'rgba(0,0,0,0.2)',
                                  borderRadius: 'var(--radius-sm)',
                                  fontSize: '13px',
                                  color: isOverProvisioned ? 'var(--warning)' : isUnderProvisioned ? 'var(--danger)' : 'var(--success)'
                                }}>
                                  {formatMarks(secTotal)} / {formatMarks(sec.marks)} Marks
                                </span>
                              </div>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => addQuestion(sec.id)}
                              >
                                + Add Question
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}

                <button className="btn btn-secondary" onClick={addSection}>
                  <Plus size={16} /> Add New Section
                </button>

                {/* Validation Badges */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                  {examCurrentTotalMarks !== metadata.maxMarks ? (
                    <div className="warning-badge" style={{ display: 'flex', alignSelf: 'flex-start' }}>
                      <AlertTriangle size={14} />
                      <span>Marks Mismatch: Current Questions = {formatMarks(examCurrentTotalMarks)} marks (Target = {formatMarks(metadata.maxMarks)} marks).</span>
                    </div>
                  ) : (
                    <div className="warning-badge" style={{ display: 'flex', alignSelf: 'flex-start', backgroundColor: 'rgba(16,185,129,0.15)', color: 'var(--success)', borderColor: 'rgba(16,185,129,0.3)' }}>
                      <CheckCircle size={14} />
                      <span>Perfect: Sum of all questions matches targets!</span>
                    </div>
                  )}
                  {hasZeroMark && (
                    <div className="warning-badge" style={{ display: 'flex', alignSelf: 'flex-start', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.3)' }}>
                      <AlertTriangle size={14} />
                      <span>Warning: One or more questions have 0 marks.</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Global Action Bar */}
          <div className="action-bar studio-action-bar">
            {/* Wizard Navigation */}
            <div className="action-bar-group action-bar-wizard">
              {activeTab !== 'branding' && (
                <button
                  className="btn btn-secondary btn-sm action-bar-btn"
                  onClick={() => {
                    if (activeTab === 'metadata') setActiveTab('branding');
                    else if (activeTab === 'sections') setActiveTab('metadata');
                  }}
                >
                  <ArrowLeft size={14} /> Back
                </button>
              )}
              {activeTab !== 'sections' && (
                <button
                  className="btn btn-primary btn-sm action-bar-btn"
                  onClick={() => {
                    if (activeTab === 'branding') setActiveTab('metadata');
                    else if (activeTab === 'metadata') setActiveTab('sections');
                  }}
                >
                  Next <ArrowRight size={14} />
                </button>
              )}
            </div>

            <div className="action-bar-group action-bar-demo">
              <button className="btn btn-secondary btn-sm action-bar-btn" onClick={loadDemo}>
                Demo Data
              </button>
              <button className="btn btn-danger btn-sm action-bar-btn" onClick={resetAll}>
                Clear Draft
              </button>
            </div>
            <div className="action-bar-group action-bar-data">
              <button className="btn btn-primary btn-sm action-bar-btn" onClick={() => exportToCSV(branding, metadata, sections, getOptionText)}>
                <Download size={12} /> Export CSV
              </button>
              <label className="btn btn-secondary btn-sm action-bar-btn" style={{ cursor: 'pointer', margin: 0 }}>
                <Plus size={12} /> Import CSV
                <input type="file" accept=".csv" onChange={importFromCSV} style={{ display: 'none' }} />
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Real-Time Side-by-Side Live A4 Paper Sheet View */}
        <div className={`studio-preview-column ${!showLivePreview ? 'hidden' : ''}`}>
          {/* Live Preview Controls Header */}
          <div style={{
            padding: '12px 20px',
            borderBottom: '1px solid var(--border-color)',
            background: 'var(--bg-sidebar)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap'
          }}>
            {/* Zoom Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                className="btn btn-secondary btn-sm"
                style={{ padding: '4px 8px' }}
                onClick={() => setPreviewZoom(prev => Math.max(0.4, Number((prev - 0.05).toFixed(2))))}
                title="Zoom Out (5%)"
              >
                -
              </button>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', minWidth: '48px', textAlign: 'center' }}>
                {Math.round(previewZoom * 100)}%
              </span>
              <button
                className="btn btn-secondary btn-sm"
                style={{ padding: '4px 8px' }}
                onClick={() => setPreviewZoom(prev => Math.min(1.5, Number((prev + 0.05).toFixed(2))))}
                title="Zoom In (5%)"
              >
                +
              </button>
              <button
                className="btn btn-secondary btn-sm"
                style={{ padding: '4px 8px', fontSize: '11px' }}
                onClick={() => setPreviewZoom(0.85)}
                title="Reset Zoom to 85%"
              >
                Reset
              </button>
            </div>

            {/* Quick Actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                className="btn btn-print btn-sm"
                onClick={handleDirectPrint}
                disabled={!hasQuestions()}
                title="Direct Print Paper (Ctrl+P / ⌘P)"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Printer size={14} />
                <span>Print</span>
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setIsPreviewOpen(true)}
                title="Open Full Screen Preview Modal"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Maximize2 size={14} />
                <span>Full Preview</span>
              </button>
            </div>
          </div>

          {/* Paper Zoom Container */}
          <div style={{ padding: '24px 12px', flex: 1, display: 'flex', justifyContent: 'center', overflowY: 'auto' }}>
            <div style={{ transform: `scale(${previewZoom})`, transformOrigin: 'top center', transition: 'transform 0.2s ease' }}>
              {/* Dynamic A4 Preview Sheet */}
              <ExamPaper ref={paperSheetRef} branding={branding} metadata={metadata} sections={sections} logoRef={logoRef} isDragging={isDragging} setBranding={setBranding} handleLogoPointerDown={handleLogoPointerDown} handleLogoPointerMove={handleLogoPointerMove} handleLogoPointerUp={handleLogoPointerUp} />
            </div>
          </div>
        </div>
      </div>
      {isPreviewOpen && (
        <div className="modal-overlay preview-overlay" onClick={() => setIsPreviewOpen(false)}>
          <div className="modal-content preview-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Eye size={20} style={{ color: 'var(--accent)' }} />
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>Question Paper Live Preview</h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsPreviewOpen(false)}
                  title="Close Preview (Esc)"
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 10px' }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Live Preview Controls Bar */}
            <div className="preview-options-bar" style={{
              display: 'flex',
              gap: '24px',
              padding: '12px 24px',
              borderBottom: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-editor)',
              alignItems: 'center',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  id="preview-hideSchoolLogo"
                  checked={branding.hideSchoolLogo || false}
                  onChange={(e) => setBranding({ ...branding, hideSchoolLogo: e.target.checked })}
                  style={{ width: 'auto', cursor: 'pointer', margin: 0 }}
                />
                <label htmlFor="preview-hideSchoolLogo" style={{ cursor: 'pointer', marginBottom: 0, userSelect: 'none', fontSize: '13px', fontWeight: '500', color: 'var(--text-primary)' }}>
                  Hide School Logo
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  id="preview-headerLogoOnly"
                  checked={branding.headerLogoOnly || false}
                  onChange={(e) => setBranding({ ...branding, headerLogoOnly: e.target.checked })}
                  style={{ width: 'auto', cursor: 'pointer', margin: 0 }}
                />
                <label htmlFor="preview-headerLogoOnly" style={{ cursor: 'pointer', marginBottom: 0, userSelect: 'none', fontSize: '13px', fontWeight: '500', color: 'var(--text-primary)' }}>
                  Hide School Name & Address
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  id="preview-separateAnswerSheet"
                  checked={metadata.separateAnswerSheet ?? true}
                  onChange={(e) => setMetadata({ ...metadata, separateAnswerSheet: e.target.checked })}
                  style={{ width: 'auto', cursor: 'pointer', margin: 0 }}
                />
                <label htmlFor="preview-separateAnswerSheet" style={{ cursor: 'pointer', marginBottom: 0, userSelect: 'none', fontSize: '13px', fontWeight: '500', color: 'var(--text-primary)' }}>
                  Write answers on a separate sheet (do not print blanks)
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label htmlFor="preview-fontFamily" style={{ marginBottom: 0, userSelect: 'none', fontSize: '13px', fontWeight: '500', color: 'var(--text-primary)' }}>
                  Branding Font:
                </label>
                <select
                  id="preview-fontFamily"
                  value={branding.fontFamily}
                  onChange={(e) => setBranding({ ...branding, fontFamily: e.target.value })}
                  style={{ width: 'auto', padding: '4px 8px', fontSize: '12px', height: 'auto', border: '1px solid var(--border-color)', borderRadius: '4px', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
                >
                  <option value="Inter">Inter (Clean Modern)</option>
                  <option value="Playfair">Playfair Display (Elegant Serif)</option>
                  <option value="Montserrat">Montserrat (Geometric Sans)</option>
                  <option value="Courier">Courier Prime (Monospace / Classic)</option>
                  <option value="Merriweather">Merriweather (Soft Serif)</option>
                  <option value="Cinzel">Cinzel (Regal / Classical)</option>
                </select>
              </div>
            </div>

            {examCurrentTotalMarks !== metadata.maxMarks && (
              <div style={{ padding: '12px 24px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-editor)', display: 'flex' }} className="warning-badge-container print-hide">
                <div className="warning-badge" style={{ display: 'flex', width: '100%', boxSizing: 'border-box' }}>
                  <AlertTriangle size={14} />
                  <span>Marks Mismatch: Current Questions = {formatMarks(examCurrentTotalMarks)} marks (Target = {formatMarks(metadata.maxMarks)} marks).</span>
                </div>
              </div>
            )}

            {hasZeroMark && (
              <div style={{ padding: '12px 24px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-editor)', display: 'flex' }} className="warning-badge-container print-hide">
                <div className="warning-badge" style={{ display: 'flex', width: '100%', boxSizing: 'border-box', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}>
                  <AlertTriangle size={14} />
                  <span>Warning: One or more questions have 0 marks assigned.</span>
                </div>
              </div>
            )}

            <div className="modal-body">
              {/* Dynamic A4 Preview Sheet */}
              <ExamPaper ref={paperSheetRef} branding={branding} metadata={metadata} sections={sections} logoRef={logoRef} isDragging={isDragging} setBranding={setBranding} handleLogoPointerDown={handleLogoPointerDown} handleLogoPointerMove={handleLogoPointerMove} handleLogoPointerUp={handleLogoPointerUp} />
            </div>

            <div className="modal-footer" style={{ gap: '10px', flexWrap: 'wrap' }}>
              <button
                className="btn btn-print"
                disabled={!hasQuestions()}
                title={hasQuestions() ? "Print directly to connected printer or Save as PDF (Ctrl+P / ⌘P)" : "Add at least one question to print"}
                onClick={handleDirectPrint}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Printer size={16} />
                <span>Direct Print</span>
              </button>

              <button
                className="btn btn-primary"
                disabled={isPdfExporting || !hasQuestions()}
                title={hasQuestions() ? "Download PDF" : "Add at least one question to export"}
                onClick={handlePdfExport}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                {isPdfExporting ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
                {isPdfExporting ? 'Generating PDF...' : 'Download PDF'}
              </button>

              <button
                className="btn btn-docx"
                disabled={!hasQuestions()}
                title={hasQuestions() ? "Download Word (DOCX)" : "Add at least one question to download"}
                onClick={handleDocxExport}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <FileText size={16} style={{ color: '#ffffff' }} />
                <span>Download Word (DOCX)</span>
              </button>

              <button className="btn btn-danger" onClick={() => setIsPreviewOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Docs Integration Modal */}
      {/* Formula Editor Modal */}
      <FormulaEditorModal formulaModal={formulaModal} setFormulaModal={setFormulaModal} />

      {/* About Developer Modal */}
      {/* CSV Import Options Modal */}
      <CsvImportModal csvImportModal={csvImportModal} setCsvImportModal={setCsvImportModal} confirmCsvImport={confirmCsvImport} />

      <AboutModal isAboutModalOpen={isAboutModalOpen} setIsAboutModalOpen={setIsAboutModalOpen} />

      {/* Fixed App Footer */}
      <footer className="app-footer-fixed">
        <span>© {new Date().getFullYear()} Mr. Naveen Joshy. All Rights Reserved.</span>
        <span>Contact: <a href="#about" onClick={(e) => { e.preventDefault(); setIsAboutModalOpen(true); }} style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: '500', cursor: 'pointer' }}>naveenjoshy64@gmail.com</a></span>
      </footer>
    </div>
  );
}



//hello this is new update from naveen, please check it.