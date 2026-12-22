import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Lightbulb, RotateCcw, ArrowRight } from 'lucide-react';
import ArenaMathText from '../common/ArenaMathText';

export default function FeedbackDrawer({
  isOpen,
  status, // 'correct' | 'partial' | 'wrong'
  question,
  canRetryOnce,
  hintsRevealed,
  onRevealHint,
  onRetry,
  onContinue,
  gradeResult,
}) {
  const hints = question?.socratic_hints || [];
  const nextHintIdx = hintsRevealed;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={`arena-feedback-drawer is-${status}`}
          initial={{ y: '100%', opacity: 0.4 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="arena-feedback-inner">
            <div className="arena-feedback-header">
              <div className="arena-feedback-status">
                {status === 'correct' ? (
                  <CheckCircle2 size={22} strokeWidth={2} />
                ) : (
                  <XCircle size={22} strokeWidth={2} />
                )}
                <div>
                  <div className="arena-feedback-title">
                    {status === 'correct' ? (
                      <ArenaMathText
                        text={question?.feedback?.correct_message || 'Chính xác!'}
                        inline
                      />
                    ) : status === 'partial' ? (
                      `Đúng ${gradeResult?.correctCount || 0}/${gradeResult?.total || 4} mệnh đề (${Math.round((gradeResult?.scoreRatio || 0) * 100)}% điểm)`
                    ) : canRetryOnce ? (
                      'Chưa chuẩn rồi — thử rà lại 1 lần nhé!'
                    ) : (
                      'Chưa chính xác'
                    )}
                  </div>
                </div>
              </div>
            </div>

            {status !== 'correct' && question?.feedback?.diagnostic_explanation && (
              <div className="arena-feedback-diag">
                <ArenaMathText text={question.feedback.diagnostic_explanation} />
              </div>
            )}

            {(!canRetryOnce || status === 'correct') && question?.solution?.text && (
              <div className="arena-feedback-solution">
                <strong>Lời giải gọn:</strong>
                <ArenaMathText text={question.solution.text} />
              </div>
            )}

            {hintsRevealed > 0 && hints.length > 0 && (
              <div className="arena-hints-list">
                {hints.slice(0, hintsRevealed).map((h, idx) => (
                  <div key={idx} className="arena-hint-chip">
                    <Lightbulb size={14} />
                    <span>
                      <strong>Gợi ý {idx + 1}:</strong> <ArenaMathText text={h} inline />
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="arena-feedback-actions">
              {canRetryOnce && status !== 'correct' ? (
                <>
                  {nextHintIdx < hints.length && (
                    <button
                      type="button"
                      className="arena-btn-secondary"
                      onClick={onRevealHint}
                    >
                      <Lightbulb size={16} />
                      <span>Gợi ý {nextHintIdx + 1}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="arena-btn-primary"
                    onClick={onRetry}
                  >
                    <RotateCcw size={16} />
                    <span>Thử sửa lại (+Điểm bền bỉ)</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="arena-btn-primary"
                  onClick={onContinue}
                >
                  <span>Tiếp tục</span>
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
