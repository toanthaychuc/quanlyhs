import React from 'react';
import { AlertTriangle } from 'lucide-react';
import ArenaMathText from '../../common/ArenaMathText';

export default function SpotMistakeRenderer({ question, value, onChange, disabled, isChecked }) {
  const data = question?.interaction_data || {};
  const lines = data.solution_lines || [];
  const selectedId = value?.lineId || '';

  return (
    <div className="arena-mistake-wrap">
      {lines.map((line, idx) => {
        const isSelected = selectedId === line.id;
        const isActualMistake = line.id === data.mistake_line_id;
        let statusClass = '';
        if (isChecked) {
          if (isActualMistake) statusClass = 'is-mistake-revealed';
          else if (isSelected && !isActualMistake) statusClass = 'is-wrong-pick';
        }

        return (
          <button
            key={line.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange({ lineId: line.id })}
            className={`arena-mistake-line ${isSelected ? 'is-selected' : ''} ${statusClass}`}
          >
            <span className="arena-mistake-idx">{idx + 1}</span>
            <div className="arena-mistake-body">
              <ArenaMathText text={line.content} />
              {isChecked && isActualMistake && data.corrected_line && (
                <div className="arena-mistake-fix">
                  <AlertTriangle size={14} />
                  <span>Sửa đúng: </span>
                  <ArenaMathText text={data.corrected_line} inline />
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
