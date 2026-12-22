import React, { useState, useEffect } from 'react';
import { Save, X, FileEdit } from 'lucide-react';
import { CONTENT_FOCUS_OPTIONS, QUESTION_TYPE_LABELS } from '../../constants/arenaConfig';
import { getAllArenaTopics } from '../../constants/arenaCurriculum';
import { normalizeArenaQuestion, upsertArenaQuestions } from '../../services/arenaService';

export default function QuestionEditorModal({ isOpen, initialQuestion, onClose, onSaved, teacherEmail }) {
  const allTopics = getAllArenaTopics();
  const [promptText, setPromptText] = useState('');
  const [sharedContext, setSharedContext] = useState('');
  const [topicId, setTopicId] = useState('g12-b1');
  const [stage, setStage] = useState(1);
  const [type, setType] = useState('mcq');
  const [status, setStatus] = useState('draft');
  const [contentFocus, setContentFocus] = useState('van_dung_nhanh');
  const [id6, setId6] = useState('');
  const [errorTagsStr, setErrorTagsStr] = useState('');
  const [hintsStr, setHintsStr] = useState('');
  const [solutionText, setSolutionText] = useState('');
  const [interactionJson, setInteractionJson] = useState('{}');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    const q = initialQuestion || {
      id: '',
      type: 'mcq',
      status: 'published',
      topic_id: 'g12-b1',
      stage: 1,
      metadata: { grade: 12, content_focus: 'van_dung_nhanh', error_tags: [] },
      prompt: { text: '' },
      interaction_data: {
        layout: 'list',
        options: [
          { id: 'A', text: '', is_true: true },
          { id: 'B', text: '', is_true: false },
          { id: 'C', text: '', is_true: false },
          { id: 'D', text: '', is_true: false },
        ],
      },
      socratic_hints: [],
      solution: { text: '' },
    };
    setPromptText(q.prompt?.text || '');
    setSharedContext(q.prompt?.shared_context || '');
    setTopicId(q.topic_id || 'g12-b1');
    setStage(q.stage || 1);
    setType(q.type || 'mcq');
    setStatus(q.status || 'draft');
    setContentFocus(q.metadata?.content_focus || 'van_dung_nhanh');
    setId6(q.metadata?.id6 || '');
    setErrorTagsStr((q.metadata?.error_tags || []).join(', '));
    setHintsStr((q.socratic_hints || []).join('\n'));
    setSolutionText(q.solution?.text || '');
    setInteractionJson(JSON.stringify(q.interaction_data || {}, null, 2));
  }, [isOpen, initialQuestion]);

  if (!isOpen) return null;

  const handleSave = async () => {
    let parsedInteraction = {};
    try {
      parsedInteraction = JSON.parse(interactionJson);
    } catch (err) {
      setErrorMsg(`JSON interaction_data không hợp lệ: ${err.message}`);
      return;
    }

    const topicMeta = allTopics.find((t) => t.topicId === topicId);
    const updated = normalizeArenaQuestion({
      id: initialQuestion?.id || `manual_${Date.now()}`,
      type,
      status,
      topic_id: topicId,
      stage: Number(stage),
      metadata: {
        ...(initialQuestion?.metadata || {}),
        id6: id6.trim(),
        grade: topicMeta?.grade || 12,
        content_focus: contentFocus,
        error_tags: errorTagsStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      },
      prompt: {
        ...(initialQuestion?.prompt || {}),
        text: promptText,
        shared_context: sharedContext.trim() || undefined,
      },
      interaction_data: parsedInteraction,
      socratic_hints: hintsStr
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      solution: {
        ...(initialQuestion?.solution || {}),
        text: solutionText,
      },
      feedback: initialQuestion?.feedback,
    });

    await upsertArenaQuestions([updated], teacherEmail);
    if (onSaved) onSaved();
    onClose();
  };

  return (
    <div className="arena-modal-backdrop" onClick={onClose}>
      <div className="arena-modal-box is-wide" onClick={(e) => e.stopPropagation()}>
        <div className="arena-modal-head">
          <div className="arena-panel-title-wrap">
            <FileEdit size={20} />
            <h3>{initialQuestion ? 'Chỉnh sửa câu hỏi' : 'Tạo câu hỏi Math Arena mới'}</h3>
          </div>
          <button type="button" className="arena-player-icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="arena-modal-body">
          <div className="arena-editor-grid-4">
            <div className="arena-form-field">
              <label>Dạng bài</label>
              <select value={type} onChange={(e) => setType(e.target.value)}>
                {Object.entries(QUESTION_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="arena-form-field">
              <label>Chuyên đề</label>
              <select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                {allTopics.map((t) => (
                  <option key={t.topicId} value={t.topicId}>
                    Lớp {t.grade} · {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="arena-form-field">
              <label>Bậc Rank</label>
              <select value={stage} onChange={(e) => setStage(Number(e.target.value))}>
                <option value={1}>1. Tân binh</option>
                <option value={2}>2. Chiến binh</option>
                <option value={3}>3. Tinh anh</option>
                <option value={4}>4. Bậc thầy</option>
              </select>
            </div>
            <div className="arena-form-field">
              <label>Trạng thái</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="published">Published (Hiển thị)</option>
                <option value="draft">Draft (Chờ duyệt)</option>
              </select>
            </div>
          </div>

          <div className="arena-editor-grid-3">
            <div className="arena-form-field">
              <label>Mã ID6</label>
              <input type="text" value={id6} onChange={(e) => setId6(e.target.value)} placeholder="VD: 2D1V1-3" />
            </div>
            <div className="arena-form-field">
              <label>Dòng nội dung</label>
              <select value={contentFocus} onChange={(e) => setContentFocus(e.target.value)}>
                {CONTENT_FOCUS_OPTIONS.filter((o) => o.id !== 'all').map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="arena-form-field">
              <label>Nhãn lỗi (`error_tags`, cách dấu phẩy)</label>
              <input
                type="text"
                value={errorTagsStr}
                onChange={(e) => setErrorTagsStr(e.target.value)}
                placeholder="sai_dau, quen_dkxd"
              />
            </div>
          </div>

          <div className="arena-form-field">
            <label>Đề dẫn chung (`shared_context`, dùng cho Đúng/Sai hoặc Thực tế nếu có)</label>
            <textarea rows={2} value={sharedContext} onChange={(e) => setSharedContext(e.target.value)} />
          </div>

          <div className="arena-form-field">
            <label>Nội dung đề bài (`prompt.text` — hỗ trợ LaTeX `$...$`)</label>
            <textarea rows={3} value={promptText} onChange={(e) => setPromptText(e.target.value)} />
          </div>

          <div className="arena-form-field">
            <label>Cấu trúc tương tác (`interaction_data` JSON)</label>
            <textarea
              rows={6}
              className="arena-mono-textarea"
              value={interactionJson}
              onChange={(e) => setInteractionJson(e.target.value)}
            />
          </div>

          <div className="arena-editor-grid-2">
            <div className="arena-form-field">
              <label>Gợi ý Socratic 3 nấc (mỗi dòng 1 nấc)</label>
              <textarea rows={3} value={hintsStr} onChange={(e) => setHintsStr(e.target.value)} />
            </div>
            <div className="arena-form-field">
              <label>Lời giải chi tiết (`solution.text`)</label>
              <textarea rows={3} value={solutionText} onChange={(e) => setSolutionText(e.target.value)} />
            </div>
          </div>

          {errorMsg && <div className="arena-status-banner is-error">{errorMsg}</div>}
        </div>

        <div className="arena-modal-foot">
          <button type="button" className="arena-btn-secondary" onClick={onClose}>
            Hủy
          </button>
          <button type="button" className="arena-btn-primary" onClick={handleSave}>
            <Save size={16} />
            <span>Lưu câu hỏi</span>
          </button>
        </div>
      </div>
    </div>
  );
}
