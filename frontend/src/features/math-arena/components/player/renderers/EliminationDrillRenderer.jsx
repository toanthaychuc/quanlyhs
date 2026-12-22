import React, { useEffect, useState } from 'react';
import { Timer, Ban } from 'lucide-react';
import ArenaMathText from '../../common/ArenaMathText';
import { resolveAssetUrl } from '../../../utils/assetResolver';

export default function EliminationDrillRenderer({
  question,
  value,
  onChange,
  disabled,
  onTimeoutAutoSubmit,
}) {
  const data = question?.interaction_data || {};
  const layout = data.layout === 'image_grid_2x2' ? 'image_grid_2x2' : 'text_list';
  const options = data.options || [];
  const limitSec = Number(data.time_limit_sec) || 15;
  const maxEliminate = Number(data.eliminate_count) || 2;
  const eliminatedIds = Array.isArray(value?.eliminatedIds) ? value.eliminatedIds : [];

  const [secondsLeft, setSecondsLeft] = useState(limitSec);

  useEffect(() => {
    setSecondsLeft(limitSec);
  }, [question?.id, limitSec]);

  useEffect(() => {
    if (disabled) return undefined;
    if (secondsLeft <= 0) {
      if (onTimeoutAutoSubmit) onTimeoutAutoSubmit();
      return undefined;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [disabled, secondsLeft, onTimeoutAutoSubmit]);

  const toggleOption = (id) => {
    if (disabled) return;
    if (eliminatedIds.includes(id)) {
      onChange({ eliminatedIds: eliminatedIds.filter((x) => x !== id) });
      return;
    }
    if (eliminatedIds.length >= maxEliminate) {
      onChange({ eliminatedIds: [...eliminatedIds.slice(1), id] });
      return;
    }
    onChange({ eliminatedIds: [...eliminatedIds, id] });
  };

  return (
    <div className="arena-elim-wrap">
      <div className="arena-elim-bar">
        <span className="arena-elim-count">
          Đã gạch: <strong>{eliminatedIds.length}/{maxEliminate}</strong> đáp án vô lý
        </span>
        <span className={`arena-elim-timer tabular-nums ${secondsLeft <= 5 ? 'is-urgent' : ''}`}>
          <Timer size={15} />
          <span>{secondsLeft}s</span>
        </span>
      </div>

      <div className={`arena-mcq-wrap ${layout === 'image_grid_2x2' ? 'is-grid-2x2' : 'is-list'}`}>
        {options.map((opt) => {
          const isEliminated = eliminatedIds.includes(opt.id);
          const imgUrl = resolveAssetUrl(opt.image_url);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => toggleOption(opt.id)}
              className={`arena-choice-card ${isEliminated ? 'is-eliminated' : ''}`}
            >
              <span className="arena-choice-key">
                {isEliminated ? <Ban size={15} /> : opt.id}
              </span>
              <div className="arena-choice-body">
                {imgUrl && (
                  <div className="arena-choice-img-box">
                    <img src={imgUrl} alt={`Phương án ${opt.id}`} loading="lazy" />
                  </div>
                )}
                {opt.text && <ArenaMathText text={opt.text} />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
