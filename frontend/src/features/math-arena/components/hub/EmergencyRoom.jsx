import React from 'react';
import { HeartPulse, Play, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { getErrorTagLabel } from '../../constants/arenaConfig';

export default function EmergencyRoom({
  attempts = [],
  questions = [],
  hearts = 3,
  onStartEmergencyPractice,
}) {
  const unresolvedAttempts = attempts.filter((a) => !a.is_resolved && !a.is_correct);
  const uniqueQuestionIds = Array.from(new Set(unresolvedAttempts.map((a) => a.question_id)));
  const unresolvedQuestions = uniqueQuestionIds
    .map((qid) => questions.find((q) => q.id === qid))
    .filter(Boolean);

  const tagCounts = {};
  for (const att of unresolvedAttempts) {
    for (const tag of att.triggered_error_tags || []) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }
  }
  const tagList = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div className="arena-panel-card">
      <div className="arena-panel-header">
        <div className="arena-panel-title-wrap">
          <HeartPulse size={20} />
          <div>
            <h3>Phòng cấp cứu lỗi sai</h3>
            <p>
              Giải đúng <strong>2 câu</strong> hồi +1 Tim Thi thử · Giải đúng <strong>3 câu</strong> nhận +1 Bùa giữ lửa · Không giới hạn XP!
            </p>
          </div>
        </div>

        <button
          type="button"
          className="arena-btn-primary"
          disabled={unresolvedQuestions.length === 0}
          onClick={() => onStartEmergencyPractice(unresolvedQuestions.slice(0, 6))}
        >
          <Play size={16} />
          <span>
            {unresolvedQuestions.length > 0
              ? `Chữa ngay (${Math.min(6, unresolvedQuestions.length)} câu)`
              : 'Sạch lỗi sai'}
          </span>
        </button>
      </div>

      {unresolvedQuestions.length === 0 ? (
        <div className="arena-empty-state">
          <CheckCircle2 size={32} />
          <h4>Tuyệt vời! Bạn chưa có câu sai tồn đọng</h4>
          <p>
            Khi làm sai câu hỏi ở Cây lộ trình hoặc Thi thử mini, hệ thống sẽ tự gom về đây theo nhãn lỗi để bạn chữa dứt điểm.
          </p>
        </div>
      ) : (
        <div className="arena-emergency-grid">
          <div className="arena-error-tags-box">
            <h4>Nhãn bẫy lỗi cần khắc phục</h4>
            <div className="arena-tag-pills">
              {tagList.length > 0 ? (
                tagList.map(([tag, count]) => (
                  <span key={tag} className="arena-error-tag-pill tabular-nums">
                    {getErrorTagLabel(tag)} ({count})
                  </span>
                ))
              ) : (
                <span className="arena-sub-instruction">Chưa phân loại nhãn lỗi cụ thể</span>
              )}
            </div>
          </div>

          <div className="arena-emergency-status-box">
            <div className="arena-stat-line">
              <span>Số câu chờ cấp cứu:</span>
              <strong className="tabular-nums">{unresolvedQuestions.length} câu</strong>
            </div>
            <div className="arena-stat-line">
              <span>Tim Thi thử hiện có:</span>
              <strong className="tabular-nums">{hearts}/3 Tim</strong>
            </div>
            <div className="arena-stat-line">
              <ShieldCheck size={15} />
              <span>Hồi Tim & nhận Bùa ngay khi hoàn thành phiên cấp cứu</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
