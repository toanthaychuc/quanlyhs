import React from 'react';
import { Highlighter } from 'lucide-react';
import ArenaMathText from '../../common/ArenaMathText';

export default function NoiseFilterRenderer({ question, value, onChange, disabled }) {
  const data = question?.interaction_data || {};
  const mode = data.mode || 'noise_filter';
  const segments = data.segments || [];
  const selectedIds = Array.isArray(value?.selectedIds) ? value.selectedIds : [];

  const toggleSegment = (id) => {
    if (disabled) return;
    if (mode === 'data_sufficiency') {
      onChange({ selectedIds: [id] });
      return;
    }
    const exists = selectedIds.includes(id);
    onChange({
      selectedIds: exists ? selectedIds.filter((x) => x !== id) : [...selectedIds, id],
    });
  };

  return (
    <div className="arena-noise-wrap">
      <div className="arena-sub-instruction">
        <Highlighter size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
        {mode === 'data_sufficiency'
          ? 'Chọn giả thiết còn thiếu để giải được bài toán:'
          : 'Chạm để làm nổi bật các dữ kiện thực sự cần dùng (bỏ qua dữ kiện nhiễu):'}
      </div>

      <div className="arena-noise-segments">
        {segments.map((seg) => {
          const isPicked = selectedIds.includes(seg.id);
          return (
            <button
              key={seg.id}
              type="button"
              disabled={disabled}
              onClick={() => toggleSegment(seg.id)}
              className={`arena-noise-chip ${isPicked ? 'is-highlighted' : ''}`}
            >
              <ArenaMathText text={seg.text} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
