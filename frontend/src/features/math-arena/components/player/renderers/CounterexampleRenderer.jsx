import React from 'react';
import { Crosshair } from 'lucide-react';
import ArenaMathText from '../../common/ArenaMathText';

export default function CounterexampleRenderer({ question, value, onChange, disabled }) {
  const data = question?.interaction_data || {};
  const candidates = data.candidates || [];
  const selectedId = value?.candidateId || '';

  return (
    <div className="arena-counter-wrap">
      {data.false_claim && (
        <div className="arena-false-claim-box">
          <div className="arena-false-claim-label">
            <Crosshair size={15} />
            <span>Mệnh đề cần bẻ gãy</span>
          </div>
          <ArenaMathText text={data.false_claim} />
        </div>
      )}

      <div className="arena-mcq-wrap is-list">
        {candidates.map((cand, idx) => {
          const isSelected = selectedId === cand.id;
          return (
            <button
              key={cand.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange({ candidateId: cand.id })}
              className={`arena-choice-card ${isSelected ? 'is-selected' : ''}`}
            >
              <span className="arena-choice-key">{idx + 1}</span>
              <div className="arena-choice-body">
                <ArenaMathText text={cand.content} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
