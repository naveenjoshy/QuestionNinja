// Edits to sections and questions. Each handler updates the list through setSections.
export function createSectionEditor(sections, setSections) {
  const updateOptionText = (secId, qId, oIdx, text) => {
    setSections(prev => prev.map(sec => {
      if (sec.id !== secId) return sec;
      return {
        ...sec,
        questions: sec.questions.map(q => {
          if (q.id !== qId) return q;
          const newOpts = [...(q.options || [])];
          const cur = newOpts[oIdx];
          if (typeof cur === 'object' && cur !== null) {
            newOpts[oIdx] = { ...cur, text };
          } else {
            newOpts[oIdx] = text;
          }
          return { ...q, options: newOpts };
        })
      };
    }));
  };

  const updateOptionImage = (secId, qId, oIdx, imageProps) => {
    setSections(prev => prev.map(sec => {
      if (sec.id !== secId) return sec;
      return {
        ...sec,
        questions: sec.questions.map(q => {
          if (q.id !== qId) return q;
          const newOpts = [...(q.options || [])];
          const cur = newOpts[oIdx];
          const text = typeof cur === 'object' && cur !== null ? cur.text : (cur || '');
          const existingObj = typeof cur === 'object' && cur !== null ? cur : { text };
          newOpts[oIdx] = { ...existingObj, ...imageProps };
          return { ...q, options: newOpts };
        })
      };
    }));
  };



  // State update helpers for Sections & Questions
  const addSection = () => {
    const newSection = {
      id: `sec-${Date.now()}`,
      title: `SECTION ${String.fromCharCode(65 + sections.length)}: NEW SECTION`,
      marks: 10,
      instructions: 'Answer all questions. Each question carries equal marks.',
      type: 'essay',
      pageBreakBefore: false,
      questions: []
    };
    setSections([...sections, newSection]);
  };

  const deleteSection = (secId) => {
    setSections(sections.filter(s => s.id !== secId));
  };

  const updateSectionMeta = (secId, field, value) => {
    setSections(sections.map(s => {
      if (s.id === secId) {
        const finalValue = field === 'title' ? String(value || '').toUpperCase() : value;
        return { ...s, [field]: finalValue };
      }
      return s;
    }));
  };

  const updateSectionType = (secId, newType) => {
    setSections(sections.map(sec => {
      if (sec.id === secId) {
        const updatedQuestions = sec.questions.map(q => {
          const updatedQ = { ...q, type: newType };
          if (newType === 'mcq' && (!updatedQ.options || !Array.isArray(updatedQ.options) || updatedQ.options.length === 0)) {
            updatedQ.options = ['', '', '', ''];
          }
          if (newType === 'match_following' && !updatedQ.matchPairs) {
            updatedQ.matchPairs = [
              { premise: 'Item A', response: 'Match A' },
              { premise: 'Item B', response: 'Match B' }
            ];
            updatedQ.shuffleB = true;
          }
          if (newType === 'essay' && updatedQ.blankLines === undefined) {
            updatedQ.blankLines = 5;
          }
          if (newType === 'table') {
            if (!updatedQ.tableData) {
              updatedQ.tableRows = 3;
              updatedQ.tableCols = 3;
              updatedQ.tableData = {
                headers: ['Column 1', 'Column 2', 'Column 3'],
                rows: [
                  ['', '', ''],
                  ['', '', '']
                ]
              };
            }
          }
          return updatedQ;
        });
        return {
          ...sec,
          type: newType,
          questions: updatedQuestions
        };
      }
      return sec;
    }));
  };

  const addQuestion = (secId) => {
    setSections(sections.map(s => {
      if (s.id === secId) {
        const type = s.type || 'essay';
        const defaultQuestion = {
          id: `q-${Date.now()}`,
          type,
          text: '',
          marks: 1,
          pageBreakBefore: false
        };

        if (type === 'mcq') {
          defaultQuestion.options = ['', '', '', ''];
        } else if (type === 'essay') {
          defaultQuestion.blankLines = 5;
        } else if (type === 'match_following') {
          defaultQuestion.matchPairs = [
            { premise: 'Item A', response: 'Match A' },
            { premise: 'Item B', response: 'Match B' }
          ];
          defaultQuestion.shuffleB = true;
        } else if (type === 'table') {
          defaultQuestion.tableRows = 3;
          defaultQuestion.tableCols = 3;
          defaultQuestion.tableData = {
            headers: ['Column 1', 'Column 2', 'Column 3'],
            rows: [
              ['', '', ''],
              ['', '', '']
            ]
          };
        }

        return {
          ...s,
          questions: [...s.questions, defaultQuestion]
        };
      }
      return s;
    }));
  };

  const deleteQuestion = (secId, qId) => {
    setSections(sections.map(s => {
      if (s.id === secId) {
        return {
          ...s,
          questions: s.questions.filter(q => q.id !== qId)
        };
      }
      return s;
    }));
  };

  const updateQuestion = (secId, qId, updatedFields) => {
    setSections(sections.map(s => {
      if (s.id === secId) {
        return {
          ...s,
          questions: s.questions.map(q => {
            if (q.id === qId) {
              return { ...q, ...updatedFields };
            }
            return q;
          })
        };
      }
      return s;
    }));
  };

  const addSubQuestion = (secId, qId) => {
    setSections(prev => prev.map(s => {
      if (s.id !== secId) return s;
      return {
        ...s,
        questions: s.questions.map(q => {
          if (q.id !== qId) return q;
          const subQs = q.subQuestions || [];
          const labelIndex = subQs.length;
          const defaultLabel = `(${String.fromCharCode(97 + (labelIndex % 26))})`;
          const newSubQ = {
            id: `sq-${Date.now()}`,
            label: defaultLabel,
            text: '',
            marks: 1,
            blankLines: 4,
            image: '',
            imageWidth: 300,
            imageHeight: 200
          };
          const updatedSubQs = [...subQs, newSubQ];
          const newTotalMarks = updatedSubQs.reduce((sum, sq) => sum + (Number(sq.marks) || 0), 0);
          return {
            ...q,
            subQuestions: updatedSubQs,
            marks: newTotalMarks
          };
        })
      };
    }));
  };

  const updateSubQuestion = (secId, qId, sqId, updatedFields) => {
    setSections(prev => prev.map(s => {
      if (s.id !== secId) return s;
      return {
        ...s,
        questions: s.questions.map(q => {
          if (q.id !== qId) return q;
          if (!q.subQuestions) return q;
          const updatedSubQs = q.subQuestions.map(sq => {
            if (sq.id !== sqId) return sq;
            return { ...sq, ...updatedFields };
          });
          const newTotalMarks = updatedSubQs.reduce((sum, sq) => sum + (Number(sq.marks) || 0), 0);
          return {
            ...q,
            subQuestions: updatedSubQs,
            marks: newTotalMarks
          };
        })
      };
    }));
  };

  const deleteSubQuestion = (secId, qId, sqId) => {
    setSections(prev => prev.map(s => {
      if (s.id !== secId) return s;
      return {
        ...s,
        questions: s.questions.map(q => {
          if (q.id !== qId) return q;
          if (!q.subQuestions) return q;
          const updatedSubQs = q.subQuestions.filter(sq => sq.id !== sqId);
          const newTotalMarks = updatedSubQs.reduce((sum, sq) => sum + (Number(sq.marks) || 0), 0);
          return {
            ...q,
            subQuestions: updatedSubQs,
            marks: updatedSubQs.length > 0 ? newTotalMarks : q.marks
          };
        })
      };
    }));
  };

  const moveSubQuestion = (secId, qId, sqIndex, direction) => {
    setSections(prev => prev.map(s => {
      if (s.id !== secId) return s;
      return {
        ...s,
        questions: s.questions.map(q => {
          if (q.id !== qId) return q;
          if (!q.subQuestions) return q;
          if (direction === 'up' && sqIndex === 0) return q;
          if (direction === 'down' && sqIndex === q.subQuestions.length - 1) return q;

          const nextIndex = direction === 'up' ? sqIndex - 1 : sqIndex + 1;
          const newSubQs = [...q.subQuestions];
          const temp = newSubQs[sqIndex];
          newSubQs[sqIndex] = newSubQs[nextIndex];
          newSubQs[nextIndex] = temp;
          return { ...q, subQuestions: newSubQs };
        })
      };
    }));
  };

  const handlePasteImage = (e, secId, qId, sqId = null, oIdx = null) => {
    const section = sections.find(s => s.id === secId);
    if (!section) return;

    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf('image') !== -1) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          if (file.size > 3 * 1024 * 1024) {
            alert('Pasted image exceeds the 3MB size limit. Please choose a smaller image.');
            return;
          }
          const reader = new FileReader();
          reader.onload = (uploadEvent) => {
            if (oIdx !== null && oIdx !== undefined) {
              updateOptionImage(secId, qId, oIdx, { image: uploadEvent.target.result });
            } else if (sqId) {
              updateSubQuestion(secId, qId, sqId, { image: uploadEvent.target.result });
            } else {
              updateQuestion(secId, qId, { image: uploadEvent.target.result });
            }
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
  };

  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove('drag-over');
  };

  const handleDropImage = (e, secId, qId, sqId = null, oIdx = null) => {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        if (file.size > 3 * 1024 * 1024) {
          alert('Dropped image exceeds the 3MB size limit. Please choose a smaller image.');
          return;
        }
        const reader = new FileReader();
        reader.onload = (uploadEvent) => {
          if (oIdx !== null && oIdx !== undefined) {
            updateOptionImage(secId, qId, oIdx, { image: uploadEvent.target.result });
          } else if (sqId) {
            updateSubQuestion(secId, qId, sqId, { image: uploadEvent.target.result });
          } else {
            updateQuestion(secId, qId, { image: uploadEvent.target.result });
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const moveSection = (index, direction) => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === sections.length - 1) return;

    const nextIndex = direction === 'up' ? index - 1 : index + 1;
    const newSections = [...sections];
    const temp = newSections[index];
    newSections[index] = newSections[nextIndex];
    newSections[nextIndex] = temp;
    setSections(newSections);
  };

  const moveQuestion = (secId, qIndex, direction) => {
    const section = sections.find(s => s.id === secId);
    if (!section) return;

    if (direction === 'up' && qIndex === 0) return;
    if (direction === 'down' && qIndex === section.questions.length - 1) return;

    const nextIndex = direction === 'up' ? qIndex - 1 : qIndex + 1;
    const newQuestions = [...section.questions];
    const temp = newQuestions[qIndex];
    newQuestions[qIndex] = newQuestions[nextIndex];
    newQuestions[nextIndex] = temp;

    setSections(sections.map(s => {
      if (s.id === secId) {
        return { ...s, questions: newQuestions };
      }
      return s;
    }));
  };

  return { updateOptionText, updateOptionImage, addSection, deleteSection, updateSectionMeta, updateSectionType, addQuestion, deleteQuestion, updateQuestion, addSubQuestion, updateSubQuestion, deleteSubQuestion, moveSubQuestion, handlePasteImage, handleDragOver, handleDragLeave, handleDropImage, moveSection, moveQuestion };
}
