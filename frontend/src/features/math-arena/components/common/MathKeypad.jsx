import React from 'react';
import { Delete, CornerDownLeft } from 'lucide-react';

const STANDARD_KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '-', '0', ','];
const EXTRA_KEYS = ['π', 'e', '/', '√', '(', ')', ';', '∞'];

/**
 * Bàn phím Toán học mini (Custom Math Keypad)
 * - 14 phím lớn tiêu chuẩn (0–9, -, ,, ⌫, Tiếp/Kiểm tra)
 * - Tự mở hàng phím phụ khi keypad_mode !== 'standard'
 */
export default function MathKeypad({
  mode = 'standard',
  onPress,
  submitLabel = 'Tiếp',
  extraOpen = false,
}) {
  const showExtra = mode !== 'standard' || extraOpen;

  return (
    <div className="arena-keypad" role="group" aria-label="Bàn phím Toán học mini">
      {showExtra && (
        <div className="arena-keypad-extra">
          {EXTRA_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="arena-keypad-key is-extra"
              onClick={() => onPress(key === 'π' ? '\\pi' : key === '√' ? '\\sqrt' : key)}
            >
              {key}
            </button>
          ))}
        </div>
      )}

      <div className="arena-keypad-grid">
        <div className="arena-keypad-numbers">
          {STANDARD_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="arena-keypad-key"
              onClick={() => onPress(key)}
            >
              {key}
            </button>
          ))}
        </div>

        <div className="arena-keypad-actions">
          <button
            type="button"
            className="arena-keypad-key is-backspace"
            onClick={() => onPress('BACKSPACE')}
            aria-label="Xóa lùi"
          >
            <Delete size={20} strokeWidth={1.7} />
          </button>
          <button
            type="button"
            className="arena-keypad-key is-submit"
            onClick={() => onPress('NEXT')}
          >
            <span>{submitLabel}</span>
            <CornerDownLeft size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </div>
  );
}
