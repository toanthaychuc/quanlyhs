import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  X,
  Volume2,
  VolumeX,
  PenTool,
  Lightbulb,
  Heart,
  Flame,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import ArenaMathText from '../common/ArenaMathText';
import ScratchpadOverlay from '../common/ScratchpadOverlay';
import QuestionRenderer from './renderers/QuestionRenderer';
import FeedbackDrawer from './FeedbackDrawer';
import LessonSummary from './LessonSummary';
import { resolveAssetUrl } from '../../utils/assetResolver';
import { gradeQuestionAttempt } from '../../utils/gradingEngine';
import { playArenaSound } from '../../utils/arenaAudio';
import { clearArenaSessionSnapshot } from '../../utils/sessionStorage';
import { QUESTION_TYPE_LABELS } from '../../constants/arenaConfig';
import './LessonPlayer.css';

function isAnswerProvided(question, val) {
  if (!question || !val) return false;
  switch (question.type) {
    case 'mcq':
      return Boolean(val.selectedId);
    case 'short_answer':
      return Boolean(String(val.value || '').trim());
    case 'swipe_true_false': {
      const stmts = question.interaction_data?.statements || [];
      const hasBbtGate = Boolean(question.interaction_data?.bbt_gate);
      const hasProofGate = Boolean(question.interaction_data?.proof_gate);
      if (hasBbtGate && !val.bbtCompleted) return false;
      if (hasProofGate && !val.proofCompleted) return false;
      return stmts.length > 0 && stmts.every((s) => typeof val.answers?.[s.stmt_id] === 'boolean');
    }
    case 'ordering_steps':
      return Array.isArray(val.order) && val.order.length > 0;
    case 'spot_the_mistake':
      return Boolean(val.lineId);
    case 'speed_match': {
      const pairs = question.interaction_data?.pairs || [];
      return pairs.length > 0 && pairs.every((p) => Boolean(val.matches?.[p.id]));
    }
    case 'elimination_drill': {
      const needed = question.interaction_data?.eliminate_count || 2;
      return Array.isArray(val.eliminatedIds) && val.eliminatedIds.length === needed;
    }
    case 'drag_drop_slots': {
      const slots = question.interaction_data?.slots || [];
      return slots.length > 0 && slots.every((s) => String(val.slotValues?.[s.slot_id] ?? '').trim() !== '');
    }
    case 'bucket_sorting': {
      const items = question.interaction_data?.items || [];
      return items.length > 0 && items.every((i) => Boolean(val.assignments?.[i.id]));
    }
    case 'counterexample_hunter':
      return Boolean(val.candidateId);
    case 'scaffolded_word_problem': {
      const proof = question.interaction_data?.guided_proof;
      if (proof) {
        const vals = val.values || {};
        const reqIds = [];
        for (const line of proof.lines || []) {
          if (line.kind === 'bbt') {
            for (const s of line.slots || []) reqIds.push(s.id);
          } else if (line.text) {
            const ms = [...line.text.matchAll(/\\placeholder\[([a-zA-Z0-9_-]+)\]\{[^}]*\}/g)];
            for (const m of ms) reqIds.push(m[1]);
          }
        }
        return reqIds.length > 0 && reqIds.every((id) => String(vals[id] ?? '').trim() !== '');
      }
      return Boolean(val.completedAll);
    }
    case 'noise_filter_sufficiency':
      return Array.isArray(val.selectedIds) && val.selectedIds.length > 0;
    default:
      return false;
  }
}

export default function LessonPlayer({
  sessionKey,
  title,
  stageLabel = '',
  questions = [],
  mode = 'learn', // 'learn' | 'exam' | 'emergency' | 'leapfrog'
  initialHearts = 3,
  streakCount = 0,
  isTeacher = false,
  isPreview = false,
  isGuest = false,
  onQuestionAttempt,
  onCompleteSession,
  onClose,
}) {
  // Luôn bắt đầu lại từ đầu mỗi khi mở chặng (không khôi phục phiên làm dở)
  const [queue, setQueue] = useState(() => questions);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersByIndex, setAnswersByIndex] = useState({});
  const [reviewIds, setReviewIds] = useState([]);
  const [firstTryWrongIds, setFirstTryWrongIds] = useState([]);
  const [retryUsedForIndex, setRetryUsedForIndex] = useState({});
  const [hintsUsedByIndex, setHintsUsedByIndex] = useState({});
  const [combo, setCombo] = useState(0);
  const [resilienceBonus, setResilienceBonus] = useState(0);
  const [hearts, setHearts] = useState(initialHearts);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [isMuted, setIsMuted] = useState(() => {
    try {
      return localStorage.getItem('edumanager_arena_muted') === '1';
    } catch {
      return false;
    }
  });

  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);
  const [scratchStrokes, setScratchStrokes] = useState([]);
  const [isClosing, setIsClosing] = useState(false);
  const closeCalledRef = useRef(false);
  const [shakeTrigger, setShakeTrigger] = useState(false);

  const [feedbackState, setFeedbackState] = useState({
    isOpen: false,
    status: 'correct',
    canRetryOnce: false,
    gradeResult: null,
  });

  const [summaryData, setSummaryData] = useState(null);
  const timerRef = useRef(null);

  const currentQuestion = queue[currentIndex] || null;
  const currentValue = answersByIndex[currentIndex] || {};
  const hintsRevealed = hintsUsedByIndex[currentIndex] || 0;
  const isExamMode = mode === 'exam' || mode === 'leapfrog';

  // Đếm thời gian phiên học
  useEffect(() => {
    if (summaryData) return undefined;
    timerRef.current = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [summaryData]);

  // Xóa nháp khi chuyển sang câu mới
  useEffect(() => {
    setScratchStrokes([]);
  }, [currentIndex, currentQuestion?.id]);

  // Xóa mọi snapshot làm dở cũ còn lưu trong trình duyệt để đảm bảo luôn bắt đầu lại từ đầu
  useEffect(() => {
    clearArenaSessionSnapshot();
  }, [sessionKey]);

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('edumanager_arena_muted', next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  const handleRevealHint = () => {
    if (!currentQuestion) return;
    const totalHints = (currentQuestion.socratic_hints || []).length;
    if (hintsRevealed >= totalHints) return;
    setHintsUsedByIndex((prev) => ({ ...prev, [currentIndex]: hintsRevealed + 1 }));
  };

  const finishSession = async (finalWrongIds, finalHearts) => {
    clearArenaSessionSnapshot();
    const totalOriginal = questions.length;
    const uniqueWrong = new Set(finalWrongIds);
    const firstTryCorrect = Math.max(0, totalOriginal - uniqueWrong.size);
    const baseXp = questions.reduce((sum, q) => sum + (Number(q?.metadata?.xp_reward) || 15), 0);
    const hintPenalty = Object.values(hintsUsedByIndex).reduce((sum, cnt) => sum + (cnt >= 2 ? 2 : 0), 0);
    const isPassed = isExamMode
      ? mode === 'leapfrog'
        ? firstTryCorrect === totalOriginal
        : finalHearts > 0
      : true;

    playArenaSound('complete', isMuted);

    let resultMeta = {
      xpEarned: isPreview ? 0 : Math.max(0, baseXp + resilienceBonus - hintPenalty),
      xpMultiplier: 1,
      masteryPercent: 0,
      unlockedCrown: false,
      streakCount,
    };

    if (!isPreview && onCompleteSession) {
      const res = await onCompleteSession({
        totalQuestions: totalOriginal,
        firstTryCorrect,
        baseXp,
        resilienceBonus,
        hintPenalty,
        elapsedSeconds,
        isPassed,
        heartsRemaining: finalHearts,
        mode,
      });
      if (res) resultMeta = { ...resultMeta, ...res };
    }

    setSummaryData({
      totalQuestions: totalOriginal,
      firstTryCorrect,
      xpEarned: resultMeta.xpEarned,
      xpMultiplier: resultMeta.xpMultiplier ?? 1,
      resilienceBonus: resultMeta.resilienceBonus ?? resilienceBonus,
      elapsedSeconds,
      streakCount: resultMeta.streakCount ?? streakCount,
      masteryPercent: resultMeta.masteryPercent ?? 0,
      unlockedCrown: Boolean(resultMeta.unlockedCrown),
    });
  };

  const evaluateCurrentQuestion = (overrideResponse = null) => {
    if (!currentQuestion || feedbackState.isOpen) return;
    const responsePayload = overrideResponse || currentValue;
    const grade = gradeQuestionAttempt(currentQuestion, responsePayload);
    const isFirstAttemptHere = !retryUsedForIndex[currentIndex];
    const hasRetryLeft = !isExamMode && isFirstAttemptHere && !grade.isCorrect;

    let nextHearts = hearts;
    if (grade.isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      playArenaSound(nextCombo >= 3 ? 'combo' : 'correct', isMuted);
      if (!isFirstAttemptHere) {
        setResilienceBonus((b) => b + 3);
      }
    } else {
      setCombo(0);
      setShakeTrigger(true);
      setTimeout(() => setShakeTrigger(false), 380);
      playArenaSound('wrong', isMuted);
      if (isExamMode) {
        nextHearts = Math.max(0, hearts - 1);
        setHearts(nextHearts);
      }
    }

    // Nếu không còn quyền thử lại -> ghi nhận thống kê lỗi & đẩy vào review_queue (Learn mode)
    if (!hasRetryLeft) {
      const isSuccess = grade.isCorrect || (grade.scoreRatio >= 0.5 && isExamMode);
      if (!grade.isCorrect && !firstTryWrongIds.includes(currentQuestion.id)) {
        setFirstTryWrongIds((prev) => [...prev, currentQuestion.id]);
      }
      if (!isPreview && onQuestionAttempt) {
        onQuestionAttempt({
          question: currentQuestion,
          isCorrect: Boolean(isSuccess),
          hintsUsed: hintsRevealed,
        });
      }
      if (!isExamMode && !grade.isCorrect) {
        setReviewIds((prev) => [...prev, currentQuestion.id]);
        setQueue((prev) => [...prev, currentQuestion]);
      }
    }

    setFeedbackState({
      isOpen: true,
      status: grade.isCorrect ? 'correct' : grade.isPartial ? 'partial' : 'wrong',
      canRetryOnce: hasRetryLeft,
      gradeResult: grade,
    });

    if (isExamMode && nextHearts <= 0) {
      setTimeout(() => {
        finishSession([...firstTryWrongIds, currentQuestion.id], 0);
      }, 900);
    }
  };

  const handleRetryOnce = () => {
    setRetryUsedForIndex((prev) => ({ ...prev, [currentIndex]: true }));
    setFeedbackState({ isOpen: false, status: 'wrong', canRetryOnce: false, gradeResult: null });
  };

  const handleContinue = () => {
    const nextIdx = currentIndex + 1;
    setFeedbackState({ isOpen: false, status: 'correct', canRetryOnce: false, gradeResult: null });
    if (nextIdx >= queue.length) {
      finishSession(firstTryWrongIds, hearts);
      return;
    }
    setCurrentIndex(nextIdx);
  };

  const handleTeacherSkip = () => {
    if (!isTeacher || feedbackState.isOpen) return;
    handleContinue();
  };

  const handleRestart = () => {
    clearArenaSessionSnapshot();
    setQueue(questions);
    setCurrentIndex(0);
    setAnswersByIndex({});
    setReviewIds([]);
    setFirstTryWrongIds([]);
    setRetryUsedForIndex({});
    setHintsUsedByIndex({});
    setCombo(0);
    setResilienceBonus(0);
    setHearts(initialHearts);
    setElapsedSeconds(0);
    setSummaryData(null);
    setFeedbackState({ isOpen: false, status: 'correct', canRetryOnce: false, gradeResult: null });
  };

  const triggerClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      if (!closeCalledRef.current) {
        closeCalledRef.current = true;
        onClose();
      }
    }, 210);
  };

  const handleExit = () => {
    if (!summaryData && !isPreview && currentIndex > 0) {
      const ok = window.confirm(
        'Chặng này chưa hoàn thành nên sẽ không được lưu tiến độ. Nếu thoát ra, bạn sẽ làm lại từ đầu. Bạn vẫn muốn thoát?'
      );
      if (!ok) return;
    }
    clearArenaSessionSnapshot();
    triggerClose();
  };

  const sharedContext = currentQuestion?.prompt?.shared_context || '';
  const promptAssets = currentQuestion?.prompt?.assets || [];
  const totalHints = (currentQuestion?.socratic_hints || []).length;
  const canSubmit = isAnswerProvided(currentQuestion, currentValue);

  return createPortal(
    <motion.div
      className="arena-player-portal"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Math Arena Player'}
      initial={{ opacity: 0, y: 18, scale: 0.99 }}
      animate={
        isClosing
          ? { opacity: 0, y: 18, scale: 0.99 }
          : { opacity: 1, y: 0, scale: 1 }
      }
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      style={{ pointerEvents: isClosing ? 'none' : 'auto' }}
    >
      {/* VÙNG 1: TOP BAR (~56px) */}
      <header className="arena-player-topbar">
        <button
          type="button"
          className="arena-player-icon-btn"
          onClick={handleExit}
          title="Đóng về Sảnh"
          aria-label="Đóng"
        >
          <X size={20} strokeWidth={1.8} />
        </button>

        <div className="arena-player-center">
          {(title || stageLabel) && (
            <div className="arena-player-session-title" title={`${title || ''}${stageLabel ? ` · ${stageLabel}` : ''}`}>
              <span className="arena-player-lesson-name">{title}</span>
              {stageLabel && <span className="arena-player-stage-name"> · {stageLabel}</span>}
            </div>
          )}

          <div className="arena-player-progress-row">
            <div className="arena-progress-segments" aria-label="Tiến độ bài học">
              {queue.map((q, idx) => {
                const isDone = idx < currentIndex;
                const isActive = idx === currentIndex;
                const isReviewItem = idx >= questions.length || reviewIds.includes(q.id);
                return (
                  <div
                    key={`${q.id}_${idx}`}
                    className={`arena-progress-seg ${isDone ? 'is-done' : ''} ${
                      isActive ? 'is-active' : ''
                    } ${isReviewItem && idx >= questions.length ? 'is-review' : ''}`}
                  />
                );
              })}
            </div>
            {!summaryData && queue.length > 0 && (
              <span className="arena-player-q-counter tabular-nums">
                {Math.min(currentIndex + 1, queue.length)}/{queue.length}
              </span>
            )}
          </div>
        </div>

        <div className="arena-player-top-right">
          {combo >= 2 && (
            <span className="arena-combo-pill tabular-nums">
              <Flame size={14} />
              <span>{combo}x</span>
            </span>
          )}

          {isExamMode && (
            <span className="arena-hearts-pill tabular-nums" title="Số Tim còn lại">
              <Heart size={15} fill="currentColor" />
              <span>{hearts}</span>
            </span>
          )}

          <button
            type="button"
            className={`arena-player-icon-btn ${isScratchpadOpen ? 'is-active' : ''}`}
            onClick={() => setIsScratchpadOpen((v) => !v)}
            title="Nháp nhanh trên đề"
            aria-label="Nháp nhanh"
          >
            <PenTool size={17} strokeWidth={1.7} />
            {scratchStrokes.length > 0 && <span className="arena-dot-indicator" />}
          </button>

          <button
            type="button"
            className="arena-player-icon-btn"
            onClick={toggleMute}
            title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {isMuted ? <VolumeX size={18} strokeWidth={1.7} /> : <Volume2 size={18} strokeWidth={1.7} />}
          </button>
        </div>
      </header>

      {/* VÙNG 2: INTERACTIVE STAGE */}
      {summaryData ? (
        <div className="arena-player-stage">
          <LessonSummary
            title={title}
            stageLabel={stageLabel}
            {...summaryData}
            isPreview={isPreview}
            isGuest={isGuest}
            onRestart={handleRestart}
            onExit={triggerClose}
          />
        </div>
      ) : (
        <div className="arena-player-stage">
          <div className={`arena-stage-container ${shakeTrigger ? 'is-shaking' : ''}`}>
            {currentQuestion && (
              <>
                <div className="arena-question-meta-row">
                  <span className="arena-q-type-tag">
                    {currentQuestion.interaction_data?.guided_proof
                      ? 'Điền lời giải'
                      : QUESTION_TYPE_LABELS[currentQuestion.type] || currentQuestion.type}
                  </span>
                  {currentIndex >= questions.length && (
                    <span className="arena-q-review-tag">
                      <RotateCcw size={12} /> Sửa lỗi sai
                    </span>
                  )}
                  {currentQuestion.metadata?.id6 && (
                    <span className="arena-q-id6-tag tabular-nums">{currentQuestion.metadata.id6}</span>
                  )}
                </div>

                <motion.div
                  key={`${currentQuestion.id}_${currentIndex}`}
                  className="arena-question-body-scroll"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {currentQuestion.prompt?.text && (
                    <div className="arena-question-prompt">
                      <ArenaMathText text={currentQuestion.prompt.text} />
                    </div>
                  )}

                  {sharedContext && (
                    <div className="arena-shared-context-inline">
                      <ArenaMathText text={sharedContext} />
                    </div>
                  )}

                  {promptAssets.length > 0 && (
                    <div className="arena-question-assets">
                      {promptAssets.map((asset, i) => {
                        const url = resolveAssetUrl(asset);
                        return url ? (
                          <img key={i} src={url} alt={`Hình minh họa ${i + 1}`} className="arena-prompt-img" />
                        ) : null;
                      })}
                    </div>
                  )}

                  {hintsRevealed > 0 && (currentQuestion.socratic_hints || []).length > 0 && !feedbackState.isOpen && (
                    <div className="arena-hints-list is-inline">
                      {currentQuestion.socratic_hints.slice(0, hintsRevealed).map((h, i) => (
                        <div key={i} className="arena-hint-chip">
                          <Lightbulb size={14} />
                          <span>
                            <strong>Gợi ý {i + 1}:</strong> <ArenaMathText text={h} inline />
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <QuestionRenderer
                    question={currentQuestion}
                    value={currentValue}
                    onChange={(nextVal) =>
                      setAnswersByIndex((prev) => ({ ...prev, [currentIndex]: nextVal }))
                    }
                    disabled={feedbackState.isOpen}
                    isChecked={feedbackState.isOpen}
                    gradeResult={feedbackState.gradeResult}
                    onSubmitTrigger={(overrideVal) => evaluateCurrentQuestion(overrideVal)}
                    onTimeoutAutoSubmit={() => evaluateCurrentQuestion()}
                  />
                </motion.div>
              </>
            )}
          </div>

          <ScratchpadOverlay
            isOpen={isScratchpadOpen}
            strokes={scratchStrokes}
            onChangeStrokes={setScratchStrokes}
            onClose={() => setIsScratchpadOpen(false)}
          />
        </div>
      )}

      {/* VÙNG 3: ACTION BAR & FEEDBACK DRAWER */}
      {!summaryData && (
        <footer className="arena-player-actionbar">
          <div className="arena-actionbar-inner">
            <button
              type="button"
              className="arena-btn-secondary"
              disabled={hintsRevealed >= totalHints || feedbackState.isOpen}
              onClick={handleRevealHint}
            >
              <Lightbulb size={16} />
              <span>
                {totalHints === 0
                  ? 'Không có gợi ý'
                  : hintsRevealed >= totalHints
                  ? 'Đã mở hết gợi ý'
                  : `Gợi ý (${hintsRevealed}/${totalHints})`}
              </span>
            </button>

            <div className="arena-actionbar-right">
              {isTeacher && (
                <button
                  type="button"
                  className="arena-btn-secondary"
                  disabled={feedbackState.isOpen}
                  onClick={handleTeacherSkip}
                  title="Bỏ qua câu này để kiểm tra câu tiếp theo"
                >
                  <SkipForward size={16} />
                  <span>Bỏ qua</span>
                </button>
              )}

              <button
                type="button"
                className="arena-btn-primary"
                disabled={!canSubmit || feedbackState.isOpen}
                onClick={() => evaluateCurrentQuestion()}
              >
                Kiểm tra
              </button>
            </div>
          </div>

          <FeedbackDrawer
            isOpen={feedbackState.isOpen}
            status={feedbackState.status}
            question={currentQuestion}
            canRetryOnce={feedbackState.canRetryOnce}
            hintsRevealed={hintsRevealed}
            onRevealHint={handleRevealHint}
            onRetry={handleRetryOnce}
            onContinue={handleContinue}
            gradeResult={feedbackState.gradeResult}
          />
        </footer>
      )}
    </motion.div>,
    document.body
  );
}
