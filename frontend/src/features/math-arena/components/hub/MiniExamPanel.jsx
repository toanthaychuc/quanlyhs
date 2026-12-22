import React, { useState } from 'react';
import { Heart, Timer, AlertCircle, Play } from 'lucide-react';
import { getArenaChapters } from '../../constants/arenaCurriculum';

export default function MiniExamPanel({
  grade,
  hearts = 3,
  onStartMiniExam,
  onGoEmergency,
}) {
  const chapters = getArenaChapters(grade);
  const [selectedChapterId, setSelectedChapterId] = useState('all');
  const [questionCount, setQuestionCount] = useState(6);

  return (
    <div className="arena-panel-card">
      <div className="arena-panel-header">
        <div className="arena-panel-title-wrap">
          <Timer size={20} />
          <div>
            <h3>Thi thử mini (Chế độ Tim)</h3>
            <p>
              Không có gợi ý Thử lại 1 lần & không có vòng sửa sai. Mỗi lần làm sai bị trừ 1 Tim.
            </p>
          </div>
        </div>

        <div className="arena-hearts-badge-lg tabular-nums">
          <Heart size={18} fill="currentColor" />
          <span>{hearts}/3 Tim</span>
        </div>
      </div>

      {hearts <= 0 ? (
        <div className="arena-empty-state is-warning">
          <AlertCircle size={32} />
          <h4>Bạn đã hết Tim thi thử!</h4>
          <p>Hãy vào Phòng cấp cứu lỗi sai và giải đúng 2 câu để hồi ngay +1 Tim nhé.</p>
          <button type="button" className="arena-btn-primary" onClick={onGoEmergency}>
            Vào Phòng cấp cứu ngay
          </button>
        </div>
      ) : (
        <div className="arena-miniexam-form">
          <div className="arena-form-field">
            <label htmlFor="arena-mini-chapter">Phạm vi kiến thức (Lớp {grade})</label>
            <select
              id="arena-mini-chapter"
              value={selectedChapterId}
              onChange={(e) => setSelectedChapterId(e.target.value)}
            >
              <option value="all">Tổng hợp toàn bộ Lớp {grade}</option>
              {chapters.map((ch) => (
                <option key={ch.chapterId} value={ch.chapterId}>
                  Chương {ch.chapterNumber}: {ch.chapterName}
                </option>
              ))}
            </select>
          </div>

          <div className="arena-form-field">
            <label>Số câu hỏi</label>
            <div className="arena-pill-group">
              {[5, 6, 8, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`arena-focus-pill ${questionCount === num ? 'is-active' : ''}`}
                  onClick={() => setQuestionCount(num)}
                >
                  {num} câu
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="arena-btn-primary"
            onClick={() => onStartMiniExam({ chapterId: selectedChapterId, count: questionCount })}
          >
            <Play size={16} />
            <span>Bắt đầu Thi thử mini</span>
          </button>
        </div>
      )}
    </div>
  );
}
