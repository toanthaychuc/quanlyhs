import React from 'react';
import { groupQuestionsBySection } from '../utils/latexQuestionParser';
import './ExamAnswerKeyTable.css';

/**
 * Hiển thị BẢNG ĐÁP ÁN tổng hợp ở cuối đề (khi xem lại lời giải hoặc giáo viên xem trước).
 * Bố cục theo chuẩn \inputansbox của ex_test.sty, đồng bộ màu sắc Light/Dark mode của app.
 */
const ExamAnswerKeyTable = ({ questions = [] }) => {
  if (!Array.isArray(questions) || questions.length === 0) return null;

  const sections = groupQuestionsBySection(questions);
  if (sections.length === 0) return null;

  return (
    <div className="ak-wrapper" aria-label="Bảng đáp án đề thi">
      <div className="ak-title-row">
        <div className="ak-title-box">BẢNG ĐÁP ÁN</div>
      </div>

      {sections.map((section) => {
        if (section.questionType === 'multiple_choice') {
          return (
            <div key={`ak-mc-${section.partIndex}`} className="ak-mc-grid">
              {section.items.map(({ question: q, globalIndex, localNumber }) => (
                <div key={q.id || globalIndex} className="ak-mc-cell">
                  <span className="ak-mc-num">{localNumber}.</span>
                  <span className="ak-mc-ans">{q.correctAnswer || '—'}</span>
                </div>
              ))}
            </div>
          );
        }

        if (section.questionType === 'true_false') {
          return (
            <div key={`ak-tf-${section.partIndex}`} className="ak-tf-grid">
              {section.items.map(({ question: q, globalIndex, localNumber }) => (
                <div key={q.id || globalIndex} className="ak-tf-cell">
                  <span className="ak-q-label">Câu {localNumber}.</span>
                  <div className="ak-tf-items">
                    {(q.options || []).map((opt, oIdx) => (
                      <span key={opt.key || oIdx} className="ak-tf-item">
                        <span className="ak-tf-circle">{opt.key}</span>
                        <span className={`ak-tf-val ${opt.isCorrectTrue ? 'is-true' : 'is-false'}`}>
                          {opt.isCorrectTrue ? 'Đ' : 'S'}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          );
        }

        if (section.questionType === 'short_answer') {
          return (
            <div key={`ak-sa-${section.partIndex}`} className="ak-sa-grid">
              {section.items.map(({ question: q, globalIndex, localNumber }) => {
                const rawAns = String(q.correctAnswer ?? '')
                  .replace(/\{,\}/g, ',')
                  .replace(/\$/g, '')
                  .trim();
                const chars = rawAns.split('');
                const totalBoxes = Math.max(4, chars.length);

                return (
                  <div key={q.id || globalIndex} className="ak-sa-card">
                    <span className="ak-q-label">Câu {localNumber}.</span>
                    <div className="ak-sa-boxes" style={{ gridTemplateColumns: `repeat(${totalBoxes}, minmax(0, 1fr))` }}>
                      {Array.from({ length: totalBoxes }).map((_, cIdx) => (
                        <div key={cIdx} className="ak-sa-box">
                          {chars[cIdx] ?? ''}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        }

        return (
          <div key={`ak-essay-${section.partIndex}`} className="ak-essay-row">
            {section.items.map(({ question: q, globalIndex, localNumber }) => (
              <div key={q.id || globalIndex} className="ak-essay-cell">
                <span className="ak-q-label">Câu {localNumber}.</span>
                <span>Xem lời giải chi tiết</span>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
};

export default React.memo(ExamAnswerKeyTable);
