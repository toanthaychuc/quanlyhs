import React, { useMemo, useState } from 'react';
import ArenaMathText from '../../common/ArenaMathText';

function seededShuffle(items, seedStr = '') {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 1000003;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483647;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function SpeedMatchRenderer({ question, value, onChange, disabled }) {
  const pairs = question?.interaction_data?.pairs || [];
  const matches = value?.matches || {};
  const [selectedLeftId, setSelectedLeftId] = useState(null);

  const shuffledRight = useMemo(
    () => seededShuffle(pairs, `${question?.id}_right`),
    [pairs, question?.id]
  );

  const pairColorIndex = (pairId) => {
    const idx = pairs.findIndex((p) => p.id === pairId);
    return (idx % 5) + 1;
  };

  const handleRightClick = (rightPairId) => {
    if (disabled) return;
    if (!selectedLeftId) {
      // Nếu đã nối sẵn bên phải -> bỏ nối
      const owner = Object.keys(matches).find((k) => matches[k] === rightPairId);
      if (owner) {
        const next = { ...matches };
        delete next[owner];
        onChange({ matches: next });
      }
      return;
    }

    const next = { ...matches };
    // Xóa nếu rightPairId đang nối với left khác
    for (const k of Object.keys(next)) {
      if (next[k] === rightPairId) delete next[k];
    }
    next[selectedLeftId] = rightPairId;
    onChange({ matches: next });
    setSelectedLeftId(null);
  };

  return (
    <div className="arena-match-wrap">
      <p className="arena-sub-instruction">Chạm 1 thẻ ở cột trái rồi chạm thẻ tương ứng ở cột phải:</p>
      <div className="arena-match-grid">
        <div className="arena-match-col">
          {pairs.map((p) => {
            const isMatched = Boolean(matches[p.id]);
            const isActive = selectedLeftId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (isActive) setSelectedLeftId(null);
                  else setSelectedLeftId(p.id);
                }}
                className={`arena-match-card ${isActive ? 'is-active' : ''} ${
                  isMatched ? `is-matched color-${pairColorIndex(p.id)}` : ''
                }`}
              >
                <ArenaMathText text={p.left} />
              </button>
            );
          })}
        </div>

        <div className="arena-match-col">
          {shuffledRight.map((p) => {
            const linkedLeftId = Object.keys(matches).find((k) => matches[k] === p.id);
            return (
              <button
                key={p.id}
                type="button"
                disabled={disabled}
                onClick={() => handleRightClick(p.id)}
                className={`arena-match-card ${
                  linkedLeftId ? `is-matched color-${pairColorIndex(linkedLeftId)}` : ''
                }`}
              >
                <ArenaMathText text={p.right} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
