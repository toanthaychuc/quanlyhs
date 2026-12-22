import React, { useState } from 'react';
import { FileCode2, Play, X } from 'lucide-react';
import LatexCodeEditor from '../../../../components/LatexCodeEditor';
import { LATEX_QUESTION_PLACEHOLDER } from '../../../../utils/latexQuestionParser';
import { getArenaChapters } from '../../constants/arenaCurriculum';
import { CONTENT_FOCUS_OPTIONS } from '../../constants/arenaConfig';
import { convertLatexTextToArenaQuestions } from '../../utils/latexToArenaAdapter';
import { upsertArenaQuestions } from '../../services/arenaService';

export default function LatexImportModal({ isOpen, onClose, onImported, teacherEmail }) {
  const [grade, setGrade] = useState(12);
  const chapters = getArenaChapters(grade);
  const [topicId, setTopicId] = useState(() => chapters[0]?.topics[0]?.topicId || 'g12-b1');
  const [defaultStage, setDefaultStage] = useState(2);
  const [contentFocus, setContentFocus] = useState('van_dung_nhanh');
  const [status, setStatus] = useState('published');
  const [latexCode, setLatexCode] = useState(LATEX_QUESTION_PLACEHOLDER);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const allTopics = chapters.flatMap((ch) => ch.topics);

  const handleGradeChange = (nextGrade) => {
    const g = Number(nextGrade);
    setGrade(g);
    const firstTopic = getArenaChapters(g)[0]?.topics[0]?.topicId || '';
    if (firstTopic) setTopicId(firstTopic);
  };

  const previewQuestions = convertLatexTextToArenaQuestions(latexCode, {
    grade,
    topicId,
    defaultStage,
    contentFocus,
    status,
  });

  const handleSave = async () => {
    if (previewQuestions.length === 0) {
      setFeedbackMsg('Không tách được câu hỏi nào (hỗ trợ Trắc nghiệm, Đúng/Sai, Trả lời ngắn).');
      return;
    }
    setIsSaving(true);
    setFeedbackMsg('');
    try {
      const res = await upsertArenaQuestions(previewQuestions, teacherEmail);
      setFeedbackMsg(`Đã lưu ${res.count} câu hỏi từ mã LaTeX vào Math Arena.`);
      if (onImported) onImported();
    } catch (err) {
      setFeedbackMsg(`Lỗi: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="arena-modal-backdrop" onClick={onClose}>
      <div className="arena-modal-box is-wide" onClick={(e) => e.stopPropagation()}>
        <div className="arena-modal-head">
          <div className="arena-panel-title-wrap">
            <FileCode2 size={20} />
            <h3>Dán nhanh mã LaTeX (`ex_test`) vào Math Arena</h3>
          </div>
          <button type="button" className="arena-player-icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="arena-modal-body">
          <div className="arena-editor-grid-4">
            <div className="arena-form-field">
              <label>Khối lớp</label>
              <select value={grade} onChange={(e) => handleGradeChange(e.target.value)}>
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>
            </div>

            <div className="arena-form-field">
              <label>Chuyên đề</label>
              <select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                {allTopics.map((t) => (
                  <option key={t.topicId} value={t.topicId}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="arena-form-field">
              <label>Bậc mặc định (nếu thiếu ID6)</label>
              <select value={defaultStage} onChange={(e) => setDefaultStage(Number(e.target.value))}>
                <option value={1}>1. Tân binh</option>
                <option value={2}>2. Chiến binh</option>
                <option value={3}>3. Tinh anh</option>
                <option value={4}>4. Bậc thầy (Bonus)</option>
              </select>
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
          </div>

          <LatexCodeEditor
            value={latexCode}
            onChange={setLatexCode}
            minHeight="240px"
            placeholder={LATEX_QUESTION_PLACEHOLDER}
          />

          <div className="arena-import-summary">
            <span>
              Tự động nhận diện được: <strong className="tabular-nums">{previewQuestions.length}</strong> câu hỏi (tự ánh xạ bậc theo ID6 nếu có).
            </span>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="published">Xuất bản ngay</option>
              <option value="draft">Lưu dạng Nháp (Draft)</option>
            </select>
          </div>

          {feedbackMsg && <div className="arena-status-banner">{feedbackMsg}</div>}
        </div>

        <div className="arena-modal-foot">
          <button type="button" className="arena-btn-secondary" onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className="arena-btn-primary"
            disabled={isSaving || previewQuestions.length === 0}
            onClick={handleSave}
          >
            <Play size={16} />
            <span>{isSaving ? 'Đang lưu...' : `Nạp ${previewQuestions.length} câu`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
