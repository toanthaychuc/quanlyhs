import React, { useState, useEffect, useMemo } from 'react';
import { ArrowUpRight, ArrowDownRight, Check, CheckCircle2 } from 'lucide-react';
import ArenaMathText from '../../common/ArenaMathText';
import { isNumericAnswerMatch } from '../../../utils/gradingEngine';

function readBraceGroup(str, openIdx) {
  if (str[openIdx] !== '{') return null;
  let depth = 0;
  for (let i = openIdx; i < str.length; i += 1) {
    if (str[i] === '{') depth += 1;
    else if (str[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        return { content: str.slice(openIdx + 1, i), nextIdx: i + 1 };
      }
    }
  }
  return null;
}

function parseMathSegmentWithSlots(mathContent) {
  const parts = [];
  let buf = '';
  const flush = () => {
    if (buf) {
      parts.push({ type: 'math', content: buf });
      buf = '';
    }
  };

  let i = 0;
  while (i < mathContent.length) {
    if (mathContent.startsWith('\\placeholder[', i)) {
      const m = mathContent.slice(i).match(/^\\placeholder\[([a-zA-Z0-9_-]+)\]\{([^}]*)\}/);
      if (m) {
        flush();
        parts.push({ type: 'slot', slotId: m[1] });
        i += m[0].length;
        continue;
      }
    }

    const fracMatch = mathContent.slice(i).match(/^\\(d|t)?frac(?![a-zA-Z])\s*/);
    if (fracMatch) {
      const numGrp = readBraceGroup(mathContent, i + fracMatch[0].length);
      if (numGrp) {
        let denStart = numGrp.nextIdx;
        while (denStart < mathContent.length && mathContent[denStart] === ' ') denStart += 1;
        const denGrp = readBraceGroup(mathContent, denStart);
        if (denGrp) {
          const hasSlot =
            numGrp.content.includes('\\placeholder[') ||
            denGrp.content.includes('\\placeholder[');
          if (hasSlot) {
            flush();
            parts.push({
              type: 'frac',
              num: parseMathSegmentWithSlots(numGrp.content),
              den: parseMathSegmentWithSlots(denGrp.content),
            });
            i = denGrp.nextIdx;
            continue;
          }
          buf += mathContent.slice(i, denGrp.nextIdx);
          i = denGrp.nextIdx;
          continue;
        }
      }
    }

    const sqrtMatch = mathContent.slice(i).match(/^\\sqrt(?![a-zA-Z])\s*/);
    if (sqrtMatch) {
      const argGrp = readBraceGroup(mathContent, i + sqrtMatch[0].length);
      if (argGrp && argGrp.content.includes('\\placeholder[')) {
        flush();
        parts.push({
          type: 'sqrt',
          inner: parseMathSegmentWithSlots(argGrp.content),
        });
        i = argGrp.nextIdx;
        continue;
      }
      if (argGrp) {
        buf += mathContent.slice(i, argGrp.nextIdx);
        i = argGrp.nextIdx;
        continue;
      }
    }

    buf += mathContent[i];
    i += 1;
  }
  flush();
  return parts;
}

/**
 * Splits a proof line into text runs and $...$ math runs (allowing \placeholder[id]{} inside math).
 */
function parseProofLine(text = '') {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const start = text.indexOf('$', i);
    if (start === -1) {
      tokens.push({ type: 'text', content: text.slice(i) });
      break;
    }
    if (start > i) {
      tokens.push({ type: 'text', content: text.slice(i, start) });
    }
    const end = text.indexOf('$', start + 1);
    if (end === -1) {
      tokens.push({ type: 'text', content: text.slice(start) });
      break;
    }
    const mathBody = text.slice(start + 1, end);
    tokens.push({ type: 'math_group', children: parseMathSegmentWithSlots(mathBody) });
    i = end + 1;
  }
  return tokens;
}

export function getGuidedProofSlotOrder(guidedProof) {
  const order = [];
  if (!guidedProof) return order;
  const lines = guidedProof.lines || [];
  for (const line of lines) {
    if (line.kind === 'bbt') {
      for (const s of line.slots || []) {
        order.push({
          id: s.id,
          source: 'bbt',
          kind: s.kind,
          correct: s.correct,
          valueChoices: line.value_choices || [],
        });
      }
    } else if (line.text) {
      const matches = [...line.text.matchAll(/\\placeholder\[([a-zA-Z0-9_-]+)\]\{[^}]*\}/g)];
      for (const m of matches) {
        const sid = m[1];
        const meta = guidedProof.slots?.[sid] || {};
        order.push({
          id: sid,
          source: 'inline',
          kind: 'expr',
          accepted: meta.accepted || [],
          bank: meta.bank || null,
        });
      }
    }
  }
  return order;
}

function renderSlotDisplay(slotMeta, rawVal) {
  if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') {
    return <span className="arena-bbt-placeholder">?</span>;
  }
  if (slotMeta?.kind === 'arrow') {
    return rawVal === 'up' ? (
      <ArrowUpRight size={19} strokeWidth={2.5} aria-label="Đi lên" />
    ) : (
      <ArrowDownRight size={19} strokeWidth={2.5} aria-label="Đi xuống" />
    );
  }
  const s = String(rawVal);
  if (s === '-') return '−';
  if (slotMeta?.source === 'bbt') {
    return <span className="tabular-nums">{s.replace(/^-/, '−')}</span>;
  }
  if (s.includes('\\') || s.includes('^') || s.includes('_') || s.includes('{') || s.includes('$')) {
    const wrapped = s.startsWith('$') ? s : `$${s}$`;
    return <ArenaMathText text={wrapped} inline />;
  }
  return <span className="tabular-nums">{s.replace(/^-/, '−')}</span>;
}

export default function GuidedProofView({
  question,
  proofOverride = null,
  value,
  onChange,
  disabled,
  isChecked,
  gradeResult,
  gateMode = false,
  gateCompleted = false,
  onGateComplete,
}) {
  const proof = proofOverride || question?.interaction_data?.guided_proof;
  const slotOrder = useMemo(() => getGuidedProofSlotOrder(proof), [proof]);
  const slotMetaMap = useMemo(
    () => Object.fromEntries(slotOrder.map((s) => [s.id, s])),
    [slotOrder]
  );

  const values = value?.values || {};
  const [gateResults, setGateResults] = useState({});
  const [gateError, setGateError] = useState(false);
  const slotResults = gateMode ? gateResults : gradeResult?.slotResults || {};
  const effectiveChecked = gateMode ? gateCompleted || Object.keys(gateResults).length > 0 : isChecked;
  const effectiveDisabled = disabled || (gateMode && gateCompleted);

  const [activeSlotId, setActiveSlotId] = useState(() => {
    const firstEmpty = slotOrder.find((s) => !values[s.id]);
    return firstEmpty ? firstEmpty.id : slotOrder[0]?.id || null;
  });

  useEffect(() => {
    const firstEmpty = slotOrder.find((s) => !(value?.values || {})[s.id]);
    setActiveSlotId(firstEmpty ? firstEmpty.id : slotOrder[0]?.id || null);
    setGateResults({});
    setGateError(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question?.id]);

  const activeMeta = slotMetaMap[activeSlotId] || slotOrder[0] || null;

  const handlePickChip = (chipVal) => {
    if (effectiveDisabled || !activeMeta) return;
    const nextValues = { ...values, [activeMeta.id]: chipVal };
    if (gateMode) {
      setGateError(false);
      setGateResults((prev) => {
        if (!(activeMeta.id in prev)) return prev;
        const copy = { ...prev };
        delete copy[activeMeta.id];
        return copy;
      });
    }
    const filledCount = slotOrder.filter(
      (s) => String(nextValues[s.id] ?? '').trim() !== ''
    ).length;

    onChange({
      ...value,
      values: nextValues,
      allFilled: slotOrder.length > 0 && filledCount === slotOrder.length,
    });

    const curIdx = slotOrder.findIndex((s) => s.id === activeMeta.id);
    const nextAfter = slotOrder.find(
      (s, idx) => idx > curIdx && String(nextValues[s.id] ?? '').trim() === ''
    );
    const anyEmpty =
      nextAfter || slotOrder.find((s) => String(nextValues[s.id] ?? '').trim() === '');
    if (anyEmpty) setActiveSlotId(anyEmpty.id);
  };

  const handleVerifyGate = () => {
    const results = {};
    let allOk = true;
    for (const s of slotOrder) {
      let ok = false;
      if (s.source === 'bbt') {
        ok = String(values[s.id] ?? '').trim() === String(s.correct);
      } else {
        ok = isNumericAnswerMatch(values[s.id] ?? '', s.accepted || [], 0);
      }
      results[s.id] = ok;
      if (!ok) allOk = false;
    }
    setGateResults(results);
    if (allOk) {
      setGateError(false);
      if (onGateComplete) onGateComplete(values);
    } else {
      setGateError(true);
      const firstWrong = slotOrder.find((s) => !results[s.id]);
      if (firstWrong) setActiveSlotId(firstWrong.id);
    }
  };

  const renderSlotBtn = (slotId, isBbt = false) => {
    const meta = slotMetaMap[slotId];
    if (!meta) return null;
    const val = values[slotId];
    const isActive = !effectiveDisabled && !(effectiveChecked && !gateMode) && activeSlotId === slotId;
    const res = effectiveChecked ? (gateCompleted ? true : slotResults[slotId]) : undefined;
    const statusCls = res === true ? 'is-ok' : res === false ? 'is-wrong' : '';

    return (
      <button
        type="button"
        disabled={effectiveDisabled}
        onClick={() => setActiveSlotId(slotId)}
        className={`${isBbt ? `arena-bbt-slot is-${meta.kind}` : 'arena-proof-slot'} ${
          val !== undefined && String(val).trim() !== '' ? 'is-filled' : ''
        } ${isActive ? 'is-active' : ''} ${statusCls}`}
      >
        {renderSlotDisplay(meta, val)}
      </button>
    );
  };

  const renderMathNode = (seg, key) => {
    if (seg.type === 'math') {
      return seg.content.trim() ? (
        <ArenaMathText key={key} text={`$${seg.content}$`} inline />
      ) : null;
    }
    if (seg.type === 'slot') {
      return <React.Fragment key={key}>{renderSlotBtn(seg.slotId, false)}</React.Fragment>;
    }
    if (seg.type === 'frac') {
      return (
        <span key={key} className="arena-frac-slot">
          <span className="arena-frac-num">
            {seg.num.map((child, ci) => renderMathNode(child, `${key}_n${ci}`))}
          </span>
          <span className="arena-frac-bar" aria-hidden="true" />
          <span className="arena-frac-den">
            {seg.den.map((child, ci) => renderMathNode(child, `${key}_d${ci}`))}
          </span>
        </span>
      );
    }
    if (seg.type === 'sqrt') {
      return (
        <span key={key} className="arena-sqrt-slot">
          <svg
            className="arena-sqrt-sign"
            viewBox="0 0 14 36"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 1 20 L 5 20 L 9 34 L 13.5 1.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="arena-sqrt-inner">
            {seg.inner.map((child, ci) => renderMathNode(child, `${key}_r${ci}`))}
          </span>
        </span>
      );
    }
    return null;
  };

  const renderBbtBlock = (line, lineIdx) => {
    const xVals = line.x_values || [];
    const nodeCount = Math.max(0, xVals.length - 2);
    const gapCount = nodeCount + 1;
    const nodeMarks = line.node_marks || Array(nodeCount).fill('0');
    const skipSet = new Set(line.skip_intervals || []);
    const yEnds = line.y_ends || ['', ''];
    const yEndPositions = line.y_end_positions || ['top', 'bottom'];
    const yPositions = line.y_positions || [];
    const yFixed = line.y_fixed || [];
    const lineSlotIds = new Set((line.slots || []).map((s) => s.id));

    const getPosClass = (idx) => {
      if (yPositions[idx] === 'high') return 'is-top';
      if (yPositions[idx] === 'low') return 'is-bottom';
      return 'is-mid';
    };

    return (
      <div key={`bbt-${lineIdx}`} className="arena-proof-bbt-block">
        {line.label && (
          <div className="arena-proof-bbt-label">
            <ArenaMathText text={line.label} inline />
          </div>
        )}
        <div className="arena-bbt-table-scroll">
          <table
            className="arena-bbt-table"
            style={{ minWidth: `${Math.max(310, xVals.length * 64)}px` }}
          >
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
                      {!skipSet.has(gIdx) && lineSlotIds.has(`s${gIdx + 1}`)
                        ? renderSlotBtn(`s${gIdx + 1}`, true)
                        : null}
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
                      {!skipSet.has(gIdx) && lineSlotIds.has(`a${gIdx + 1}`)
                        ? renderSlotBtn(`a${gIdx + 1}`, true)
                        : null}
                    </td>
                    {gIdx < nodeCount && (
                      <td
                        className={`is-node ${getPosClass(gIdx)} ${
                          nodeMarks[gIdx] === '||' ? 'is-double-bar' : ''
                        }`}
                      >
                        {nodeMarks[gIdx] === '||' ? (
                          <span className="arena-bbt-dbar" aria-label="Tiệm cận đứng" />
                        ) : lineSlotIds.has(`y${gIdx + 1}`) ? (
                          renderSlotBtn(`y${gIdx + 1}`, true)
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
      </div>
    );
  };

  const activeChips = (() => {
    if (!activeMeta) return [];
    if (activeMeta.kind === 'sign') {
      return [
        { value: '+', label: '+' },
        { value: '-', label: '−' },
      ];
    }
    if (activeMeta.kind === 'arrow') {
      return [
        { value: 'up', label: 'Đi lên', icon: 'up' },
        { value: 'down', label: 'Đi xuống', icon: 'down' },
      ];
    }
    if (activeMeta.kind === 'value') {
      return (activeMeta.valueChoices || []).map((v) => ({
        value: String(v),
        label: String(v).replace(/^-/, '−'),
      }));
    }
    const list = activeMeta.bank || proof?.word_bank || [];
    return list.map((raw) => ({ value: String(raw), label: String(raw), math: true }));
  })();

  const filledCount = slotOrder.filter(
    (s) => String(values[s.id] ?? '').trim() !== ''
  ).length;

  const allSlotsFilled = slotOrder.length > 0 && filledCount === slotOrder.length;

  return (
    <div className="arena-proof-wrap">
      <div className={`arena-proof-card ${gateMode && gateCompleted ? 'is-completed' : ''}`}>
        <div className="arena-proof-card-head">
          <span>
            {gateMode && gateCompleted ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#15803d' }}>
                <CheckCircle2 size={15} /> Đã hoàn thiện lời giải
              </span>
            ) : (
              proof?.title || 'Lời giải trình bày'
            )}
          </span>
          <span className="arena-proof-progress tabular-nums">
            Đã điền {filledCount}/{slotOrder.length}
          </span>
        </div>

        <div className="arena-proof-lines">
          {(proof?.lines || []).map((line, lineIdx) => {
            if (line.kind === 'bbt') {
              return renderBbtBlock(line, lineIdx);
            }
            const tokens = parseProofLine(line.text || '');
            return (
              <div key={`line-${lineIdx}`} className="arena-proof-line">
                {tokens.map((tok, ti) => {
                  if (tok.type === 'text') {
                    return <ArenaMathText key={`t-${ti}`} text={tok.content} inline />;
                  }
                  return (
                    <span key={`m-${ti}`} className="arena-proof-math-run">
                      {tok.children.map((ch, ci) => renderMathNode(ch, `m-${ti}-${ci}`))}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {!effectiveChecked || (gateMode && !gateCompleted) ? (
        !effectiveDisabled && activeMeta && (
          <div className="arena-proof-chip-bar">
            <div className="arena-proof-chip-label">
              {activeMeta.kind === 'sign'
                ? "Chọn dấu y' cho ô đang chọn:"
                : activeMeta.kind === 'arrow'
                  ? 'Chọn chiều mũi tên cho ô đang chọn:'
                  : activeMeta.kind === 'value'
                    ? 'Chọn giá trị y cho ô đang chọn:'
                    : 'Chạm thẻ để điền vào ô đang chọn:'}
            </div>
            <div className="arena-proof-chip-list">
              {activeChips.map((ch) => (
                <button
                  key={ch.value}
                  type="button"
                  onClick={() => handlePickChip(ch.value)}
                  className={`arena-bbt-chip ${
                    values[activeMeta.id] === ch.value ? 'is-picked' : ''
                  }`}
                >
                  {ch.icon === 'up' && <ArrowUpRight size={17} strokeWidth={2.4} />}
                  {ch.icon === 'down' && <ArrowDownRight size={17} strokeWidth={2.4} />}
                  {ch.math ? (
                    ch.label.includes('\\') ||
                    ch.label.includes('^') ||
                    ch.label.includes('_') ||
                    ch.label.includes('{') ||
                    ch.label.includes('$') ? (
                      <ArenaMathText
                        text={ch.label.startsWith('$') ? ch.label : `$${ch.label}$`}
                        inline
                      />
                    ) : (
                      <span>{ch.label}</span>
                    )
                  ) : (
                    <span>{ch.label}</span>
                  )}
                </button>
              ))}
            </div>
            {gateMode && (
              <div className="arena-bbt-verify-row">
                {gateError && (
                  <p className="arena-bbt-err">
                    Một vài ô chưa đúng.{' '}
                    {proof?.hint ? <ArenaMathText text={proof.hint} inline /> : null}
                  </p>
                )}
                <button
                  type="button"
                  disabled={!allSlotsFilled}
                  onClick={handleVerifyGate}
                  className="arena-bbt-check-btn"
                >
                  <Check size={16} strokeWidth={2.4} />
                  <span>Kiểm tra lời giải</span>
                </button>
              </div>
            )}
          </div>
        )
      ) : null}
    </div>
  );
}
