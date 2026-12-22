import React from 'react';
import MathKeypad from '../../common/MathKeypad';

export default function ShortAnswerRenderer({
  question,
  value,
  onChange,
  disabled,
  onSubmitTrigger,
}) {
  const data = question?.interaction_data || {};
  const textVal = value?.value ?? '';
  const keypadMode = data.keypad_mode || 'standard';

  const handleKeyPress = (token) => {
    if (disabled) return;
    if (token === 'BACKSPACE') {
      onChange({ value: textVal.slice(0, -1) });
      return;
    }
    if (token === 'NEXT') {
      if (onSubmitTrigger && textVal.trim()) onSubmitTrigger();
      return;
    }
    onChange({ value: `${textVal}${token}` });
  };

  return (
    <div className="arena-short-answer-wrap">
      <div className="arena-short-input-card">
        <label className="arena-input-label" htmlFor="arena-short-input">
          Đáp số của bạn (hỗ trợ dấu phẩy, dấu chấm, phân số a/b)
        </label>
        <input
          id="arena-short-input"
          type="text"
          inputMode="text"
          autoComplete="off"
          disabled={disabled}
          value={textVal}
          onChange={(e) => onChange({ value: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onSubmitTrigger && textVal.trim()) {
              e.preventDefault();
              onSubmitTrigger();
            }
          }}
          placeholder="Nhập đáp số... (VD: 12,5 hoặc -3/4)"
          className="arena-short-input"
        />
      </div>

      {!disabled && (
        <MathKeypad
          mode={keypadMode}
          onPress={handleKeyPress}
          submitLabel="Kiểm tra"
        />
      )}
    </div>
  );
}
