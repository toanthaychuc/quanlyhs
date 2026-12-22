import React from 'react';
import ArenaMathText from '../../common/ArenaMathText';
import { resolveAssetUrl } from '../../../utils/assetResolver';

export default function McqRenderer({ question, value, onChange, disabled }) {
  const data = question?.interaction_data || {};
  const layout = data.layout === 'image_grid_2x2' ? 'image_grid_2x2' : 'list';
  const options = data.options || [];
  const selectedId = value?.selectedId || '';

  return (
    <div className={`arena-mcq-wrap ${layout === 'image_grid_2x2' ? 'is-grid-2x2' : 'is-list'}`}>
      {options.map((opt, idx) => {
        const isSelected = selectedId === opt.id;
        const imgUrl = resolveAssetUrl(opt.image_url);
        const letter = String.fromCharCode(65 + idx);
        return (
          <button
            key={opt.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange({ selectedId: opt.id })}
            className={`arena-choice-card ${isSelected ? 'is-selected' : ''}`}
          >
            <span className="arena-choice-key">{opt.id || letter}</span>
            <div className="arena-choice-body">
              {imgUrl && (
                <div className="arena-choice-img-box">
                  <img src={imgUrl} alt={`Phương án ${opt.id || letter}`} loading="lazy" />
                </div>
              )}
              {opt.text && <ArenaMathText text={opt.text} />}
            </div>
          </button>
        );
      })}
    </div>
  );
}
