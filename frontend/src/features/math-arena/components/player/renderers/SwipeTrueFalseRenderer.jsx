import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X, RotateCcw, Lock } from 'lucide-react';
import ArenaMathText from '../../common/ArenaMathText';
import InteractiveBbt from '../../common/InteractiveBbt';
import GuidedProofView from './GuidedProofView';
import { resolveAssetUrl } from '../../../utils/assetResolver';

export default function SwipeTrueFalseRenderer({ question, value, onChange, disabled }) {
  const statements = question?.interaction_data?.statements || [];
  const bbtGate = question?.interaction_data?.bbt_gate || null;
  const proofGate = question?.interaction_data?.proof_gate || null;
  const answers = value?.answers || {};
  const isLockedByBbt = Boolean(bbtGate && !value?.bbtCompleted);
  const isLockedByProof = Boolean(proofGate && !value?.proofCompleted);
  const isLocked = isLockedByBbt || isLockedByProof;
  const [activeIndex, setActiveIndex] = useState(0);

  const firstUnanswered = statements.findIndex((s) => typeof answers[s.stmt_id] !== 'boolean');
  const currentIdx = activeIndex < statements.length ? activeIndex : 0;
  const currentStmt = statements[currentIdx];

  const handleChoose = (stmtId, boolVal) => {
    if (disabled || isLocked) return;
    const nextAnswers = { ...answers, [stmtId]: boolVal };
    onChange({ ...value, answers: nextAnswers });
    const nextPending = statements.findIndex(
      (s, idx) => idx > currentIdx && typeof nextAnswers[s.stmt_id] !== 'boolean'
    );
    if (nextPending !== -1) {
      setActiveIndex(nextPending);
    } else if (currentIdx + 1 < statements.length) {
      setActiveIndex(currentIdx + 1);
    }
  };

  return (
    <div className="arena-swipe-wrap">
      {bbtGate && (
        <InteractiveBbt
          bbt={bbtGate}
          values={value?.bbtValues || {}}
          completed={Boolean(value?.bbtCompleted)}
          disabled={disabled}
          onChangeValues={(nextValues) =>
            onChange({
              ...value,
              answers: value?.answers || {},
              bbtValues: nextValues,
              bbtCompleted: false,
            })
          }
          onComplete={(finalValues) =>
            onChange({
              ...value,
              answers: value?.answers || {},
              bbtValues: finalValues,
              bbtCompleted: true,
            })
          }
        />
      )}

      {proofGate && (
        <GuidedProofView
          question={question}
          proofOverride={proofGate}
          value={{ values: value?.proofValues || {} }}
          disabled={disabled}
          gateMode
          gateCompleted={Boolean(value?.proofCompleted)}
          onChange={(nextProof) =>
            onChange({
              ...value,
              answers: value?.answers || {},
              proofValues: nextProof.values || {},
              proofCompleted: false,
            })
          }
          onGateComplete={(finalValues) =>
            onChange({
              ...value,
              answers: value?.answers || {},
              proofValues: finalValues,
              proofCompleted: true,
            })
          }
        />
      )}

      {isLocked ? (
        <div className="arena-swipe-locked-banner">
          <Lock size={16} strokeWidth={2.2} />
          <span>
            {proofGate
              ? 'Hoàn thiện đúng lời giải (TXĐ, đạo hàm, bảng biến thiên) ở trên để mở khóa 4 mệnh đề Đúng / Sai.'
              : 'Hoàn thiện đúng bảng biến thiên ở trên để mở khóa 4 mệnh đề Đúng / Sai.'}
          </span>
        </div>
      ) : (
        <>
          {(bbtGate || proofGate) && (
            <div className="arena-swipe-step-label">
              Quẹt Đúng hoặc Sai cho 4 mệnh đề:
            </div>
          )}
          <div className="arena-swipe-pills">
            {statements.map((stmt, idx) => {
              const val = answers[stmt.stmt_id];
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={stmt.stmt_id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`arena-stmt-pill ${isCurrent ? 'is-current' : ''} ${
                    val === true ? 'is-true' : val === false ? 'is-false' : ''
                  }`}
                >
                  <span>Ý {stmt.stmt_id})</span>
                  {val === true && <Check size={14} strokeWidth={2} />}
                  {val === false && <X size={14} strokeWidth={2} />}
                </button>
              );
            })}
            {firstUnanswered === -1 && statements.length > 0 && !disabled && (
              <button
                type="button"
                className="arena-stmt-pill-reset"
                onClick={() => setActiveIndex(0)}
                title="Xem lại từ ý a)"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>

          {currentStmt && (
            <motion.div
              key={currentStmt.stmt_id}
              className="arena-swipe-card"
              drag={!disabled ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.42}
              onDragEnd={(_, info) => {
                if (disabled) return;
                if (info.offset.x > 65) handleChoose(currentStmt.stmt_id, true);
                else if (info.offset.x < -65) handleChoose(currentStmt.stmt_id, false);
              }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
            >
              <div className="arena-swipe-card-head">
                <span className="arena-stmt-badge">Mệnh đề {currentStmt.stmt_id})</span>
                <span className="arena-swipe-hint-text">Quẹt trái: Sai · Quẹt phải: Đúng</span>
              </div>

              <div className="arena-swipe-card-body">
                {currentStmt.image_url && (
                  <div className="arena-stmt-img">
                    <img src={resolveAssetUrl(currentStmt.image_url)} alt={`Mệnh đề ${currentStmt.stmt_id}`} />
                  </div>
                )}
                <ArenaMathText text={currentStmt.text} />
              </div>

              <div className="arena-swipe-actions">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleChoose(currentStmt.stmt_id, false)}
                  className={`arena-tf-btn is-false ${answers[currentStmt.stmt_id] === false ? 'is-picked' : ''}`}
                >
                  <X size={18} strokeWidth={2} />
                  <span>Sai</span>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleChoose(currentStmt.stmt_id, true)}
                  className={`arena-tf-btn is-true ${answers[currentStmt.stmt_id] === true ? 'is-picked' : ''}`}
                >
                  <Check size={18} strokeWidth={2} />
                  <span>Đúng</span>
                </button>
              </div>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
