import React, { useState, useEffect } from 'react';
import { Check, CheckCircle2, Lock } from 'lucide-react';
import ArenaMathText from '../../common/ArenaMathText';
import InteractiveBbt from '../../common/InteractiveBbt';
import MathKeypad from '../../common/MathKeypad';
import DragDropSlotsRenderer from './DragDropSlotsRenderer';
import GuidedProofView from './GuidedProofView';
import { isNumericAnswerMatch, gradeQuestionAttempt } from '../../../utils/gradingEngine';

export default function ScaffoldedWordRenderer(props) {
  if (props.question?.interaction_data?.guided_proof) {
    return <GuidedProofView {...props} />;
  }
  return <ClassicScaffoldedWordRenderer {...props} />;
}

function ClassicScaffoldedWordRenderer({
  question,
  value,
  onChange,
  disabled,
  onSubmitTrigger,
}) {
  const subSteps = question?.interaction_data?.sub_steps || [];
  const [unlockedStep, setUnlockedStep] = useState(0);
  const [stepErrors, setStepErrors] = useState({});
  const stepInputs = value?.stepInputs || {};

  useEffect(() => {
    setUnlockedStep(0);
    setStepErrors({});
  }, [question?.id]);

  const currentStep = subSteps[unlockedStep];

  const advanceStep = (stepIdx, nextInputs) => {
    setStepErrors((prev) => ({ ...prev, [stepIdx]: '' }));
    if (stepIdx + 1 < subSteps.length) {
      setUnlockedStep(stepIdx + 1);
      onChange({ stepInputs: nextInputs, completedAll: false });
    } else {
      const nextPayload = { stepInputs: nextInputs, completedAll: true, scoreRatio: 1 };
      onChange(nextPayload);
      if (onSubmitTrigger) onSubmitTrigger(nextPayload);
    }
  };

  const handleMcqStep = (stepIdx, optIdx) => {
    if (disabled || stepIdx !== unlockedStep) return;
    const step = subSteps[stepIdx];
    const ok = optIdx === step.correct_index;
    const nextInputs = { ...stepInputs, [stepIdx]: optIdx };

    if (!ok) {
      setStepErrors((prev) => ({
        ...prev,
        [stepIdx]: step.hint || 'Chưa đúng bước này — kiểm tra lại công thức hoặc dấu nhé!',
      }));
      onChange({ stepInputs: nextInputs, completedAll: false });
      return;
    }

    advanceStep(stepIdx, nextInputs);
  };

  const handleNumericStepSubmit = (stepIdx) => {
    if (disabled || stepIdx !== unlockedStep) return;
    const step = subSteps[stepIdx];
    const raw = stepInputs[stepIdx] ?? '';
    const ok = isNumericAnswerMatch(raw, [String(step.correct_answer ?? '')], step.tolerance ?? 0);

    if (!ok) {
      setStepErrors((prev) => ({
        ...prev,
        [stepIdx]: step.hint || 'Kết quả số chưa chính xác!',
      }));
      onChange({ stepInputs, completedAll: false });
      return;
    }

    advanceStep(stepIdx, stepInputs);
  };

  const handleSlotsStepSubmit = (stepIdx) => {
    if (disabled || stepIdx !== unlockedStep) return;
    const step = subSteps[stepIdx];
    const val = stepInputs[stepIdx] || { slotValues: {} };
    const syntheticQ = {
      id: `${question?.id}_step_${stepIdx}`,
      type: 'drag_drop_slots',
      interaction_data: step,
    };
    const res = gradeQuestionAttempt(syntheticQ, val);
    if (!res.isCorrect) {
      setStepErrors((prev) => ({
        ...prev,
        [stepIdx]: step.hint || 'Chưa đúng công thức đạo hàm — kiểm tra lại hệ số và dấu nhé!',
      }));
      return;
    }
    advanceStep(stepIdx, stepInputs);
  };

  return (
    <div className="arena-scaffold-wrap">
      {subSteps.map((step, idx) => {
        const isDone = idx < unlockedStep || Boolean(value?.completedAll);
        const isLocked = idx > unlockedStep && !value?.completedAll;
        const isCurrent = idx === unlockedStep && !value?.completedAll;

        const slotVal = stepInputs[idx] || { slotValues: {} };
        const slotsFilled =
          step.step_type === 'slots' &&
          (step.slots || []).length > 0 &&
          (step.slots || []).every(
            (s) => String(slotVal.slotValues?.[s.slot_id] ?? '').trim() !== ''
          );

        return (
          <div
            key={idx}
            className={`arena-scaffold-step ${isDone ? 'is-done' : ''} ${isLocked ? 'is-locked' : ''} ${
              isCurrent ? 'is-current' : ''
            }`}
          >
            <div className="arena-scaffold-head">
              <span className="arena-scaffold-badge">
                {isDone ? <CheckCircle2 size={15} /> : isLocked ? <Lock size={14} /> : idx + 1}
              </span>
              <div className="arena-scaffold-q">
                <ArenaMathText text={step.question} />
              </div>
            </div>

            {!isLocked && step.step_type === 'slots' && (
              <div className="arena-scaffold-slots">
                <DragDropSlotsRenderer
                  question={{
                    id: `${question?.id}_s_${idx}`,
                    type: 'drag_drop_slots',
                    interaction_data: step,
                  }}
                  value={slotVal}
                  disabled={disabled || isDone}
                  onChange={(nextVal) => {
                    setStepErrors((prev) => ({ ...prev, [idx]: '' }));
                    onChange({
                      stepInputs: { ...stepInputs, [idx]: nextVal },
                      completedAll: false,
                    });
                  }}
                />
                {isCurrent && !disabled && (
                  <div className="arena-bbt-verify-row">
                    <button
                      type="button"
                      disabled={!slotsFilled}
                      onClick={() => handleSlotsStepSubmit(idx)}
                      className="arena-bbt-check-btn"
                    >
                      <Check size={16} strokeWidth={2.4} />
                      <span>Chốt bước này</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {!isLocked && step.step_type === 'bbt' && (
              <InteractiveBbt
                bbt={step.bbt || step}
                values={stepInputs[idx] || {}}
                completed={isDone}
                disabled={disabled}
                onChangeValues={(nextVals) => {
                  setStepErrors((prev) => ({ ...prev, [idx]: '' }));
                  onChange({
                    stepInputs: { ...stepInputs, [idx]: nextVals },
                    completedAll: false,
                  });
                }}
                onComplete={(finalVals) => {
                  const nextInputs = { ...stepInputs, [idx]: finalVals };
                  advanceStep(idx, nextInputs);
                }}
              />
            )}

            {!isLocked && step.step_type === 'mcq' && (
              <div className="arena-scaffold-opts">
                {(step.options || []).map((optText, optIdx) => {
                  const isPicked = stepInputs[idx] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={disabled || isDone}
                      onClick={() => handleMcqStep(idx, optIdx)}
                      className={`arena-choice-card ${isPicked ? 'is-selected' : ''}`}
                    >
                      <span className="arena-choice-key">{String.fromCharCode(65 + optIdx)}</span>
                      <div className="arena-choice-body">
                        <ArenaMathText text={optText} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {!isLocked && step.step_type === 'numeric_input' && (
              <div className="arena-scaffold-num">
                <input
                  type="text"
                  disabled={disabled || isDone}
                  value={stepInputs[idx] ?? ''}
                  onChange={(e) =>
                    onChange({
                      stepInputs: { ...stepInputs, [idx]: e.target.value },
                      completedAll: false,
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleNumericStepSubmit(idx);
                    }
                  }}
                  placeholder="Nhập đáp số..."
                  className="arena-short-input"
                />
                {isCurrent && !disabled && (
                  <MathKeypad
                    mode={step.keypad_mode || 'standard'}
                    submitLabel="Chốt bước này"
                    onPress={(token) => {
                      const cur = String(stepInputs[idx] ?? '');
                      if (token === 'BACKSPACE') {
                        onChange({
                          stepInputs: { ...stepInputs, [idx]: cur.slice(0, -1) },
                          completedAll: false,
                        });
                      } else if (token === 'NEXT') {
                        handleNumericStepSubmit(idx);
                      } else {
                        onChange({
                          stepInputs: { ...stepInputs, [idx]: `${cur}${token}` },
                          completedAll: false,
                        });
                      }
                    }}
                  />
                )}
              </div>
            )}

            {stepErrors[idx] && (
              <div className="arena-step-inline-err">
                <ArenaMathText text={stepErrors[idx]} inline />
              </div>
            )}
          </div>
        );
      })}
      {currentStep && !value?.completedAll && (
        <div className="arena-sub-instruction">
          Hoàn thành từng bước từ 1 đến {subSteps.length} để chốt đáp án.
        </div>
      )}
    </div>
  );
}
