import React, { useState, useEffect, useRef } from 'react';
import 'mathlive';
import ArenaMathText from '../../common/ArenaMathText';
import MathKeypad from '../../common/MathKeypad';

function readBraceGroup(str, openIdx) {
  if (str[openIdx] !== '{') return null;
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === '{') depth++;
    else if (str[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(openIdx + 1, i), nextIdx: i + 1 };
      }
    }
  }
  return null;
}

function parseTemplateSegments(template = '') {
  const parts = [];
  let buf = '';
  const flushMath = () => {
    if (buf) {
      parts.push({ type: 'math', content: buf });
      buf = '';
    }
  };

  let i = 0;
  while (i < template.length) {
    if (template.startsWith('\\placeholder[', i)) {
      const rest = template.slice(i);
      const m = rest.match(/^\\placeholder\[([a-zA-Z0-9_-]+)\]\{([^}]*)\}/);
      if (m) {
        flushMath();
        parts.push({ type: 'slot', slotId: m[1], defaultText: m[2] || '' });
        i += m[0].length;
        continue;
      }
    }

    const fracMatch = template.slice(i).match(/^\\(d|t)?frac(?![a-zA-Z])\s*/);
    if (fracMatch) {
      const numStart = i + fracMatch[0].length;
      const numGrp = readBraceGroup(template, numStart);
      if (numGrp) {
        let denStart = numGrp.nextIdx;
        while (denStart < template.length && template[denStart] === ' ') denStart++;
        const denGrp = readBraceGroup(template, denStart);
        if (denGrp) {
          const hasSlot = numGrp.content.includes('\\placeholder[') || denGrp.content.includes('\\placeholder[');
          if (hasSlot) {
            flushMath();
            parts.push({
              type: 'frac',
              num: parseTemplateSegments(numGrp.content),
              den: parseTemplateSegments(denGrp.content),
            });
            i = denGrp.nextIdx;
            continue;
          }
          buf += template.slice(i, denGrp.nextIdx);
          i = denGrp.nextIdx;
          continue;
        }
      }
    }

    const sqrtMatch = template.slice(i).match(/^\\sqrt(?![a-zA-Z])\s*/);
    if (sqrtMatch) {
      const argStart = i + sqrtMatch[0].length;
      const argGrp = readBraceGroup(template, argStart);
      if (argGrp && argGrp.content.includes('\\placeholder[')) {
        flushMath();
        parts.push({
          type: 'sqrt',
          inner: parseTemplateSegments(argGrp.content),
        });
        i = argGrp.nextIdx;
        continue;
      }
      if (argGrp) {
        buf += template.slice(i, argGrp.nextIdx);
        i = argGrp.nextIdx;
        continue;
      }
    }

    buf += template[i];
    i += 1;
  }

  flushMath();
  return parts;
}

function MathLiveSlotCanvas({
  template,
  slots,
  slotValues,
  slotResults,
  isChecked,
  disabled,
  activeSlotId,
  onFocusSlot,
  onChangeSlot,
  onAdvanceSlot,
}) {
  const mfRef = useRef(null);
  const lastAppliedTemplateRef = useRef('');

  useEffect(() => {
    const mf = mfRef.current;
    if (!mf) return;
    mf.readOnly = true;
    mf.smartFence = false;
    mf.mathVirtualKeyboardPolicy = 'manual';

    const resolvedLatex = template.replace(
      /\\placeholder\[([a-zA-Z0-9_-]+)\]\{[^}]*\}/g,
      (_, id) => `\\placeholder[${id}]{${slotValues[id] || ''}}`
    );

    if (lastAppliedTemplateRef.current !== resolvedLatex) {
      lastAppliedTemplateRef.current = resolvedLatex;
      try {
        mf.setValue(resolvedLatex, { silenceNotifications: true });
      } catch {}
    }
  }, [template, slotValues]);

  useEffect(() => {
    const mf = mfRef.current;
    if (!mf) return undefined;

    const handleInput = () => {
      if (disabled) return;
      for (const s of slots) {
        try {
          const val = mf.getPromptValue(s.slot_id);
          if (typeof val === 'string' && val !== (slotValues[s.slot_id] ?? '')) {
            onChangeSlot(s.slot_id, val);
          }
        } catch {}
      }
    };

    const handleFocusIn = (e) => {
      const promptId = e?.target?.dataset?.promptId || mf.activePrompt;
      if (promptId && slots.some((s) => s.slot_id === promptId)) {
        onFocusSlot(promptId);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        onAdvanceSlot();
      }
    };

    mf.addEventListener('input', handleInput);
    mf.addEventListener('focusin', handleFocusIn);
    mf.addEventListener('keydown', handleKeyDown);
    return () => {
      mf.removeEventListener('input', handleInput);
      mf.removeEventListener('focusin', handleFocusIn);
      mf.removeEventListener('keydown', handleKeyDown);
    };
  }, [disabled, slots, slotValues, onChangeSlot, onFocusSlot, onAdvanceSlot]);

  useEffect(() => {
    const mf = mfRef.current;
    if (!mf || !isChecked) return;
    for (const s of slots) {
      try {
        const ok = slotResults?.[s.slot_id];
        if (ok === true) {
          mf.setPromptState(s.slot_id, 'correct', false);
        } else if (ok === false) {
          mf.setPromptState(s.slot_id, 'incorrect', false);
        }
      } catch {}
    }
  }, [isChecked, slotResults, slots]);

  return (
    <div className="arena-mathlive-box">
      <math-field
        ref={mfRef}
        className="arena-mathlive-field"
        read-only="true"
      />
      <div className="arena-slot-pills-sync">
        {slots.map((slot, idx) => {
          const val = slotValues[slot.slot_id] ?? '';
          const state = isChecked ? (slotResults?.[slot.slot_id] ? 'is-ok' : 'is-err') : '';
          return (
            <button
              key={slot.slot_id}
              type="button"
              onClick={() => onFocusSlot(slot.slot_id)}
              className={`arena-slot-sync-pill ${activeSlotId === slot.slot_id ? 'is-active' : ''} ${state}`}
            >
              <span>Ô {idx + 1}:</span>
              <strong className="tabular-nums">{val || '___'}</strong>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function DragDropSlotsRenderer({
  question,
  value,
  onChange,
  disabled,
  isChecked,
  gradeResult,
  onSubmitTrigger,
}) {
  const data = question?.interaction_data || {};
  const slots = data.slots || [];
  const wordBank = data.word_bank || [];
  const mode = data.mode || 'type_input';
  const renderer = data.renderer || 'inline_katex';
  const slotValues = value?.slotValues || {};
  const slotResults = gradeResult?.slotResults || {};

  const [activeSlotId, setActiveSlotId] = useState(() => slots[0]?.slot_id || '');
  const inputRefs = useRef({});

  useEffect(() => {
    setActiveSlotId(slots[0]?.slot_id || '');
  }, [question?.id, slots]);

  const setSlotValue = (slotId, nextVal) => {
    if (disabled) return;
    onChange({
      slotValues: {
        ...slotValues,
        [slotId]: nextVal,
      },
    });
  };

  const activeSlotMeta = slots.find((s) => s.slot_id === activeSlotId) || slots[0];
  const activeInputMode = activeSlotMeta?.input_mode || (mode === 'drag_drop' ? 'drag_drop' : 'type_input');

  const advanceToNextSlot = () => {
    const idx = slots.findIndex((s) => s.slot_id === activeSlotId);
    if (idx >= 0 && idx + 1 < slots.length) {
      const nextId = slots[idx + 1].slot_id;
      setActiveSlotId(nextId);
      inputRefs.current[nextId]?.focus();
    } else if (onSubmitTrigger) {
      const allFilled = slots.every((s) => String(slotValues[s.slot_id] ?? '').trim() !== '');
      if (allFilled) onSubmitTrigger();
    }
  };

  const handleKeypadPress = (token) => {
    if (disabled || !activeSlotId) return;
    const cur = String(slotValues[activeSlotId] ?? '');
    if (token === 'BACKSPACE') {
      setSlotValue(activeSlotId, cur.slice(0, -1));
      return;
    }
    if (token === 'NEXT') {
      advanceToNextSlot();
      return;
    }
    setSlotValue(activeSlotId, `${cur}${token}`);
  };

  const handleWordChipClick = (chip) => {
    if (disabled || !activeSlotId) return;
    setSlotValue(activeSlotId, chip);
    const idx = slots.findIndex((s) => s.slot_id === activeSlotId);
    if (idx >= 0 && idx + 1 < slots.length) {
      setActiveSlotId(slots[idx + 1].slot_id);
    }
  };

  const segments = parseTemplateSegments(data.template || '');
  const showWordBank = (mode === 'drag_drop' || mode === 'hybrid' || activeInputMode === 'drag_drop') && wordBank.length > 0;
  const showKeypad = !disabled && (mode === 'type_input' || mode === 'hybrid' || activeInputMode === 'type_input');

  return (
    <div className="arena-slots-wrap">
      {renderer === 'mathlive' ? (
        <MathLiveSlotCanvas
          template={data.template || ''}
          slots={slots}
          slotValues={slotValues}
          slotResults={slotResults}
          isChecked={isChecked}
          disabled={disabled}
          activeSlotId={activeSlotId}
          onFocusSlot={setActiveSlotId}
          onChangeSlot={setSlotValue}
          onAdvanceSlot={advanceToNextSlot}
        />
      ) : (
        <div className="arena-inline-template-box">
          {(() => {
            const renderNode = (seg, key) => {
              if (seg.type === 'math') {
                return seg.content.trim() ? (
                  <ArenaMathText key={key} text={`$${seg.content}$`} inline />
                ) : null;
              }
              if (seg.type === 'frac') {
                return (
                  <span key={key} className="arena-frac-slot">
                    <span className="arena-frac-num">
                      {seg.num.map((child, ci) => renderNode(child, `${key}_n${ci}`))}
                    </span>
                    <span className="arena-frac-bar" aria-hidden="true" />
                    <span className="arena-frac-den">
                      {seg.den.map((child, ci) => renderNode(child, `${key}_d${ci}`))}
                    </span>
                  </span>
                );
              }
              if (seg.type === 'sqrt') {
                return (
                  <span key={key} className="arena-sqrt-slot">
                    <svg className="arena-sqrt-sign" viewBox="0 0 14 36" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M 1 20 L 5 20 L 9 34 L 13.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="arena-sqrt-inner">
                      {seg.inner.map((child, ci) => renderNode(child, `${key}_r${ci}`))}
                    </span>
                  </span>
                );
              }
              const slotMeta = slots.find((s) => s.slot_id === seg.slotId);
              const isSlotDragOnly = (slotMeta?.input_mode || mode) === 'drag_drop';
              const val = slotValues[seg.slotId] ?? '';
              const stateClass = isChecked
                ? slotResults[seg.slotId]
                  ? 'is-ok'
                  : 'is-err'
                : '';
              if (isSlotDragOnly) {
                return (
                  <button
                    key={seg.slotId}
                    ref={(el) => {
                      inputRefs.current[seg.slotId] = el;
                    }}
                    type="button"
                    disabled={disabled}
                    onFocus={() => setActiveSlotId(seg.slotId)}
                    onClick={() => setActiveSlotId(seg.slotId)}
                    className={`arena-inline-slot-input is-chip-slot tabular-nums ${
                      activeSlotId === seg.slotId ? 'is-focused' : ''
                    } ${stateClass}`}
                  >
                    {val ? (
                      <ArenaMathText text={val.includes('$') ? val : `$${val}$`} inline />
                    ) : (
                      '?'
                    )}
                  </button>
                );
              }
              return (
                <input
                  key={seg.slotId}
                  ref={(el) => {
                    inputRefs.current[seg.slotId] = el;
                  }}
                  type="text"
                  readOnly={disabled}
                  value={val}
                  onFocus={() => setActiveSlotId(seg.slotId)}
                  onClick={() => setActiveSlotId(seg.slotId)}
                  onChange={(e) => setSlotValue(seg.slotId, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Tab') {
                      e.preventDefault();
                      advanceToNextSlot();
                    }
                  }}
                  placeholder="?"
                  className={`arena-inline-slot-input tabular-nums ${
                    activeSlotId === seg.slotId ? 'is-focused' : ''
                  } ${stateClass}`}
                  style={{ width: `${Math.max(54, Math.min(130, (val.length + 2) * 14))}px` }}
                />
              );
            };
            return segments.map((seg, idx) => renderNode(seg, `seg_${idx}`));
          })()}
        </div>
      )}

      {showWordBank && !disabled && (
        <div className="arena-word-bank">
          <span className="arena-word-bank-label">Ngân hàng thẻ (chạm để điền vào ô đang chọn):</span>
          <div className="arena-word-bank-chips">
            {wordBank.map((chip, idx) => (
              <button
                key={`${chip}_${idx}`}
                type="button"
                className="arena-word-chip"
                onClick={() => handleWordChipClick(chip)}
              >
                <ArenaMathText text={chip.includes('$') ? chip : `$${chip}$`} inline />
              </button>
            ))}
          </div>
        </div>
      )}

      {showKeypad && (
        <MathKeypad
          mode={data.keypad_mode || 'standard'}
          onPress={handleKeypadPress}
          submitLabel={slots.findIndex((s) => s.slot_id === activeSlotId) === slots.length - 1 ? 'Kiểm tra' : 'Tiếp'}
        />
      )}
    </div>
  );
}
