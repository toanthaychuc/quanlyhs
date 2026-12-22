import React, { useState, useEffect } from 'react';
import { Check, CheckCircle2, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import ArenaMathText from './ArenaMathText';

function renderBbtDisplay(slot, rawVal) {
  if (!rawVal) return <span className="arena-bbt-placeholder">?</span>;
  if (slot.kind === 'arrow') {
    return rawVal === 'up' ? (
      <ArrowUpRight size={20} strokeWidth={2.4} aria-label="Đi lên" />
    ) : (
      <ArrowDownRight size={20} strokeWidth={2.4} aria-label="Đi xuống" />
    );
  }
  const text = rawVal === '-' ? '−' : String(rawVal).replace(/^-/, '−');
  return <span className="tabular-nums">{text}</span>;
}

/**
 * Reusable SGK-style interactive Variation Table (Bảng biến thiên).
 * Supports any number of interior nodes (1, 2, 3...), double-bar discontinuities ("||"),
 * hatched undefined intervals (skip_intervals), signs, arrows, and optional y extrema slots.
 */
export default function InteractiveBbt({
  bbt,
  values = {},
  completed = false,
  disabled = false,
  onChangeValues,
  onComplete,
}) {
  const slots = bbt?.slots || [];
  const slotMap = Object.fromEntries(slots.map((s) => [s.id, s]));
  const [activeSlotId, setActiveSlotId] = useState(() => {
    const firstEmpty = slots.find((s) => !values[s.id]);
    return firstEmpty ? firstEmpty.id : slots[0]?.id || null;
  });
  const [checkResults, setCheckResults] = useState({});
  const [showError, setShowError] = useState(false);

  // Reset active slot and check feedback when switching to a different table
  useEffect(() => {
    const firstEmpty = (bbt?.slots || []).find((s) => !values[s.id]);
    setActiveSlotId(firstEmpty ? firstEmpty.id : (bbt?.slots || [])[0]?.id || null);
    setCheckResults({});
    setShowError(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bbt?.title, (bbt?.x_values || []).join('|')]);

  const xVals = bbt?.x_values || [];
  const nodeCount = Math.max(0, xVals.length - 2);
  const gapCount = nodeCount + 1;
  const nodeMarks = bbt?.node_marks || Array(nodeCount).fill('0');
  const skipSet = new Set(bbt?.skip_intervals || []);
  const yEnds = bbt?.y_ends || ['', ''];
  const yEndPositions = bbt?.y_end_positions || ['top', 'bottom'];
  const yPositions = bbt?.y_positions || [];
  const yFixed = bbt?.y_fixed || [];

  const activeSlot = slotMap[activeSlotId] || slots[0];
  const allFilled = slots.length > 0 && slots.every((s) => Boolean(values[s.id]));

  const choicesForActive = (() => {
    if (!activeSlot) return [];
    if (activeSlot.kind === 'sign') {
      return [
        { value: '+', label: '+' },
        { value: '-', label: '−' },
      ];
    }
    if (activeSlot.kind === 'arrow') {
      return [
        { value: 'up', label: 'Đi lên', icon: 'up' },
        { value: 'down', label: 'Đi xuống', icon: 'down' },
      ];
    }
    return (bbt?.value_choices || []).map((v) => ({
      value: String(v),
      label: String(v).replace(/^-/, '−'),
    }));
  })();

  const handlePickChip = (chipVal) => {
    if (disabled || completed || !activeSlot) return;
    const nextValues = { ...values, [activeSlot.id]: chipVal };
    setShowError(false);
    setCheckResults((prev) => {
      if (!(activeSlot.id in prev)) return prev;
      const copy = { ...prev };
      delete copy[activeSlot.id];
      return copy;
    });
    if (onChangeValues) onChangeValues(nextValues);

    const curIdx = slots.findIndex((s) => s.id === activeSlot.id);
    const nextEmptyAfter = slots.find((s, idx) => idx > curIdx && !nextValues[s.id]);
    const anyEmpty = nextEmptyAfter || slots.find((s) => !nextValues[s.id]);
    if (anyEmpty) setActiveSlotId(anyEmpty.id);
  };

  const handleVerify = () => {
    const nextResults = {};
    let allCorrect = true;
    for (const s of slots) {
      const ok = String(values[s.id] ?? '') === String(s.correct);
      nextResults[s.id] = ok;
      if (!ok) allCorrect = false;
    }
    setCheckResults(nextResults);
    if (allCorrect) {
      setShowError(false);
      if (onComplete) onComplete(values);
    } else {
      setShowError(true);
      const firstWrong = slots.find((s) => !nextResults[s.id]);
      if (firstWrong) setActiveSlotId(firstWrong.id);
    }
  };

  const renderSlotBtn = (slotId) => {
    const slot = slotMap[slotId];
    if (!slot) return null;
    const val = values[slotId];
    const isActive = !completed && activeSlotId === slotId;
    const res = checkResults[slotId];
    const statusClass = completed || res === true ? 'is-ok' : res === false ? 'is-wrong' : '';

    return (
      <button
        type="button"
        disabled={disabled || completed}
        onClick={() => setActiveSlotId(slotId)}
        className={`arena-bbt-slot is-${slot.kind} ${isActive ? 'is-active' : ''} ${
          val ? 'is-filled' : ''
        } ${statusClass}`}
        aria-label={`Ô ${
          slot.kind === 'sign'
            ? 'dấu đạo hàm'
            : slot.kind === 'arrow'
              ? 'chiều biến thiên'
              : 'giá trị cực trị'
        }`}
      >
        {renderBbtDisplay(slot, val)}
      </button>
    );
  };

  // Interleaved column indices: 0 = left end, 1 = gap 0, 2 = node 0, 3 = gap 1, ..., 2*nodeCount+2 = right end
  const getNodePosClass = (nodeIdx) => {
    const custom = yPositions[nodeIdx];
    if (custom === 'high') return 'is-top';
    if (custom === 'low') return 'is-bottom';
    return 'is-mid';
  };

  return (
    <div className={`arena-bbt-gate ${completed ? 'is-completed' : ''}`}>
      <div className="arena-bbt-gate-head">
        <span className="arena-bbt-gate-title">
          {completed ? (
            <>
              <CheckCircle2 size={16} />
              <span>Đã hoàn thiện bảng biến thiên</span>
            </>
          ) : (
            <span>{bbt?.title || 'Hoàn thiện bảng biến thiên'}</span>
          )}
        </span>
        {!completed && (
          <span className="arena-bbt-gate-hint">Chạm ô ? rồi chọn thẻ bên dưới</span>
        )}
      </div>

      <div className="arena-bbt-table-scroll">
        <table className="arena-bbt-table">
          <tbody>
            <tr className="arena-bbt-row-x">
              <th scope="row">
                <ArenaMathText text="$x$" inline />
              </th>
              <td className="is-end">
                <ArenaMathText text={xVals[0]} inline />
              </td>
              {Array.from({ length: nodeCount }).map((_, idx) => (
                <React.Fragment key={`x-${idx}`}>
                  <td className="is-gap" />
                  <td className="is-node">
                    <ArenaMathText text={xVals[idx + 1]} inline />
                  </td>
                </React.Fragment>
              ))}
              <td className="is-gap" />
              <td className="is-end">
                <ArenaMathText text={xVals[xVals.length - 1]} inline />
              </td>
            </tr>

            <tr className="arena-bbt-row-yp">
              <th scope="row">
                <ArenaMathText text="$y'$" inline />
              </th>
              <td className="is-end" />
              {Array.from({ length: gapCount }).map((_, gIdx) => (
                <React.Fragment key={`yp-${gIdx}`}>
                  <td className={`is-gap ${skipSet.has(gIdx) ? 'is-hatched' : ''}`}>
                    {!skipSet.has(gIdx) && renderSlotBtn(`s${gIdx + 1}`)}
                  </td>
                  {gIdx < nodeCount && (
                    <td
                      className={`is-node is-zero ${
                        nodeMarks[gIdx] === '||' ? 'is-double-bar' : ''
                      }`}
                    >
                      {nodeMarks[gIdx] === '||' ? (
                        <span className="arena-bbt-dbar" aria-label="Không xác định" />
                      ) : nodeMarks[gIdx] === 'blank' ? null : (
                        nodeMarks[gIdx] || '0'
                      )}
                    </td>
                  )}
                </React.Fragment>
              ))}
              <td className="is-end" />
            </tr>

            <tr className="arena-bbt-row-y">
              <th scope="row">
                <ArenaMathText text="$y$" inline />
              </th>
              <td className={`is-end is-${yEndPositions[0] || 'top'}`}>
                {yEnds[0] ? <ArenaMathText text={yEnds[0]} inline /> : null}
              </td>
              {Array.from({ length: gapCount }).map((_, gIdx) => (
                <React.Fragment key={`y-${gIdx}`}>
                  <td className={`is-gap is-mid ${skipSet.has(gIdx) ? 'is-hatched' : ''}`}>
                    {!skipSet.has(gIdx) && renderSlotBtn(`a${gIdx + 1}`)}
                  </td>
                  {gIdx < nodeCount && (
                    <td
                      className={`is-node ${getNodePosClass(gIdx)} ${
                        nodeMarks[gIdx] === '||' ? 'is-double-bar' : ''
                      }`}
                    >
                      {nodeMarks[gIdx] === '||' ? (
                        <span className="arena-bbt-dbar" aria-label="Tiệm cận đứng" />
                      ) : slotMap[`y${gIdx + 1}`] ? (
                        renderSlotBtn(`y${gIdx + 1}`)
                      ) : yFixed[gIdx] ? (
                        <ArenaMathText text={yFixed[gIdx]} inline />
                      ) : null}
                    </td>
                  )}
                </React.Fragment>
              ))}
              <td className={`is-end is-${yEndPositions[1] || 'bottom'}`}>
                {yEnds[1] ? <ArenaMathText text={yEnds[1]} inline /> : null}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {!completed && (
        <div className="arena-bbt-controls">
          <div className="arena-bbt-chips">
            <span className="arena-bbt-chips-label">
              {activeSlot?.kind === 'sign'
                ? "Chọn dấu y':"
                : activeSlot?.kind === 'arrow'
                  ? 'Chọn chiều mũi tên:'
                  : 'Chọn giá trị y:'}
            </span>
            <div className="arena-bbt-chips-list">
              {choicesForActive.map((ch) => (
                <button
                  key={ch.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => handlePickChip(ch.value)}
                  className={`arena-bbt-chip ${
                    values[activeSlot?.id] === ch.value ? 'is-picked' : ''
                  }`}
                >
                  {ch.icon === 'up' && <ArrowUpRight size={17} strokeWidth={2.4} />}
                  {ch.icon === 'down' && <ArrowDownRight size={17} strokeWidth={2.4} />}
                  <span>{ch.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="arena-bbt-verify-row">
            {showError && (
              <p className="arena-bbt-err">
                Một vài ô chưa đúng.{' '}
                {bbt?.hint ? <ArenaMathText text={bbt.hint} inline /> : null}
              </p>
            )}
            <button
              type="button"
              disabled={!allFilled || disabled}
              onClick={handleVerify}
              className="arena-bbt-check-btn"
            >
              <Check size={16} strokeWidth={2.4} />
              <span>Kiểm tra bảng biến thiên</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
