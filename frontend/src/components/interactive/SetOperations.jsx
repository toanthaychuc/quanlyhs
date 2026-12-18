import React, { useState, useRef, useEffect } from 'react';
import './SetOperations.css';
import { useSvgSize } from './useSvgSize';
import { useDarkTheme, getInteractivePalette } from '../../hooks/useDarkTheme';

const compileExpression = (expr) => {
  if (!expr || expr.trim() === '') return () => false;
  
  let s = expr.toUpperCase();
  s = s.replace(/U/g, '∪');
  s = s.replace(/VÀ/g, '∩');
  s = s.replace(/HOẶC/g, '∪');
  s = s.replace(/C_E/g, ' ! ');
  
  // Convert math operators to JS boolean operators
  s = s.replace(/∪/g, ' || ');
  s = s.replace(/∩/g, ' && ');
  s = s.replace(/\\/g, ' && ! ');
  
  s = s.replace(/E/g, ' true ');
  
  try {
    const fn = new Function('A', 'B', 'C', `return !!(${s});`);
    fn(true, true, true); // test
    return fn;
  } catch {
    return null; // Invalid expression
  }
};

const REGION_KEYS = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8'];

const fnToMask = (fn) => {
  const combos = [
    [true, false, false],  // R1
    [false, true, false],  // R2
    [false, false, true],  // R3
    [true, true, false],   // R4
    [false, true, true],   // R5
    [true, false, true],   // R6
    [true, true, true],    // R7
    [false, false, false], // R8
  ];
  let mask = 0;
  for (let i = 0; i < 8; i++) {
    if (fn(combos[i][0], combos[i][1], combos[i][2])) mask |= 1 << i;
  }
  return mask;
};

const solveMinimalTable = (reachableMask = 255) => {
  const best = new Array(256).fill(null);
  const byCost = Array.from({ length: 7 }, () => []);
  const norm = (m) => m & reachableMask;

  const wrap = (node, minPrec) => (node.prec < minPrec ? `(${node.expr})` : node.expr);

  const register = (rawMask, expr, cost, prec) => {
    const mask = norm(rawMask);
    if (mask === 0) return;
    const prev = best[mask];
    if (prev && (prev.cost < cost || (prev.cost === cost && prev.expr.length <= expr.length))) {
      return;
    }
    const entry = { mask, expr, cost, prec };
    best[mask] = entry;
    if (cost < byCost.length) byCost[cost].push(entry);
  };

  // Base sets (prec: 4 = atomic, 3 = inter, 2 = diff/comp, 1 = union)
  register(fnToMask((a) => a), 'A', 0, 4);
  register(fnToMask((_, b) => b), 'B', 0, 4);
  register(fnToMask((_, __, c) => c), 'C', 0, 4);
  register(255, 'E', 0, 4);

  const reachableNonZero = [];
  for (let m = 1; m < 256; m++) {
    if ((m & reachableMask) === m) reachableNonZero.push(m);
  }

  for (let targetCost = 1; targetCost <= 5; targetCost++) {
    if (reachableNonZero.every((m) => best[m] !== null)) break;

    // Complement E \ X
    for (const x of byCost[targetCost - 1]) {
      const compMask = reachableMask ^ x.mask;
      const rightStr = x.prec === 4 ? x.expr : `(${x.expr})`;
      register(compMask, `E \\ ${rightStr}`, targetCost, 2);
    }

    // Binary combinations of cost c1 + c2 + 1 = targetCost
    for (let c1 = 0; c1 < targetCost; c1++) {
      const c2 = targetCost - 1 - c1;
      for (const left of byCost[c1]) {
        for (const right of byCost[c2]) {
          register(
            left.mask & right.mask,
            `${wrap(left, 3)} ∩ ${wrap(right, 3)}`,
            targetCost,
            3
          );
          register(
            left.mask & (reachableMask ^ right.mask),
            `${wrap(left, 2)} \\ ${wrap(right, 4)}`,
            targetCost,
            2
          );
          register(
            left.mask | right.mask,
            `${wrap(left, 1)} ∪ ${wrap(right, 1)}`,
            targetCost,
            1
          );
        }
      }
    }
  }

  // Fallback for any rare 6+ op subset using reachable atoms
  const allNodes = [];
  for (let m = 1; m < 256; m++) if (best[m]) allNodes.push(best[m]);
  allNodes.sort((a, b) => a.cost - b.cost || a.expr.length - b.expr.length);

  for (const m of reachableNonZero) {
    if (!best[m]) {
      const parts = [];
      let rem = m;
      for (const c of allNodes) {
        if ((c.mask & m) === c.mask && (c.mask & rem) !== 0) {
          parts.push(c);
          rem &= ~c.mask;
          if (rem === 0) break;
        }
      }
      best[m] = { mask: m, expr: parts.map((p) => wrap(p, 1)).join(' ∪ '), cost: 6, prec: 1 };
    }
  }

  return best.map((entry) => (entry ? entry.expr : ''));
};

const SOLVE_CACHE = new Map();
const getMinimalExprForRegions = (targetMask, reachableMask = 255) => {
  const effectiveTarget = targetMask & reachableMask;
  if (effectiveTarget === 0) return '';
  let table = SOLVE_CACHE.get(reachableMask);
  if (!table) {
    table = solveMinimalTable(reachableMask);
    SOLVE_CACHE.set(reachableMask, table);
  }
  return table[effectiveTarget] || '';
};

const computeReachableMask = (posA, posB, posC, radius, width, height) => {
  const r2 = radius * radius;
  let mask = 1 << 7; // R8 (universe outside circles) is always present
  const minX = Math.max(0, Math.floor(Math.min(posA.x, posB.x, posC.x) - radius - 4));
  const maxX = Math.min(width, Math.ceil(Math.max(posA.x, posB.x, posC.x) + radius + 4));
  const minY = Math.max(0, Math.floor(Math.min(posA.y, posB.y, posC.y) - radius - 4));
  const maxY = Math.min(height, Math.ceil(Math.max(posA.y, posB.y, posC.y) + radius + 4));

  const checkPt = (x, y) => {
    if (x < 0 || x > width || y < 0 || y > height) return;
    const inA = (x - posA.x) ** 2 + (y - posA.y) ** 2 <= r2;
    const inB = (x - posB.x) ** 2 + (y - posB.y) ** 2 <= r2;
    const inC = (x - posC.x) ** 2 + (y - posC.y) ** 2 <= r2;
    if (inA && !inB && !inC) mask |= 1 << 0;
    else if (!inA && inB && !inC) mask |= 1 << 1;
    else if (!inA && !inB && inC) mask |= 1 << 2;
    else if (inA && inB && !inC) mask |= 1 << 3;
    else if (!inA && inB && inC) mask |= 1 << 4;
    else if (inA && !inB && inC) mask |= 1 << 5;
    else if (inA && inB && inC) mask |= 1 << 6;
  };

  // Sample bounding box + exact centers and midpoints
  const step = 6;
  for (let x = minX; x <= maxX; x += step) {
    for (let y = minY; y <= maxY; y += step) {
      checkPt(x, y);
    }
  }
  const specials = [
    posA,
    posB,
    posC,
    { x: (posA.x + posB.x) / 2, y: (posA.y + posB.y) / 2 },
    { x: (posB.x + posC.x) / 2, y: (posB.y + posC.y) / 2 },
    { x: (posA.x + posC.x) / 2, y: (posA.y + posC.y) / 2 },
    { x: (posA.x + posB.x + posC.x) / 3, y: (posA.y + posB.y + posC.y) / 3 },
  ];
  for (const p of specials) checkPt(p.x, p.y);
  return mask;
};

const regionsToMask = (reg) =>
  REGION_KEYS.reduce((acc, k, idx) => (reg[k] ? acc | (1 << idx) : acc), 0);

const SetOperations = () => {
  const isDark = useDarkTheme();
  const palette = getInteractivePalette(isDark);
  // Normalized offsets relative to SVG center in units of `radius`
  const [relPos, setRelPos] = useState({
    A: { rx: -0.68, ry: -0.45 },
    B: { rx: 0.68, ry: -0.45 },
    C: { rx: 0, ry: 0.72 },
  });

  const [dragging, setDragging] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef({ x: 0, y: 0, moved: false, target: null });
  const isRegionDrivenRef = useRef(false);

  const [customExpr, setCustomExpr] = useState('');
  const [isValidExpr, setIsValidExpr] = useState(true);

  const svgRef = useRef(null);
  const inputRef = useRef(null);
  const svgSize = useSvgSize(svgRef, { width: 800, height: 500 });

  const cx = svgSize.width / 2;
  const cy = svgSize.height / 2;
  const minDim = Math.max(240, Math.min(svgSize.width, svgSize.height));
  const radius = Math.round(minDim * 0.22);

  const posA = { x: cx + relPos.A.rx * radius, y: cy + relPos.A.ry * radius };
  const posB = { x: cx + relPos.B.rx * radius, y: cy + relPos.B.ry * radius };
  const posC = { x: cx + relPos.C.rx * radius, y: cy + relPos.C.ry * radius };

  const reachableMask = React.useMemo(
    () => computeReachableMask(posA, posB, posC, radius, svgSize.width, svgSize.height),
    [posA.x, posA.y, posB.x, posB.y, posC.x, posC.y, radius, svgSize.width, svgSize.height]
  );

  const [regions, setRegions] = useState({
    R1: false, R2: false, R3: false, R4: false,
    R5: false, R6: false, R7: false, R8: false
  });

  useEffect(() => {
    const fn = compileExpression(customExpr);
    if (fn) {
      setIsValidExpr(true);
      setRegions({
        R1: fn(true, false, false),
        R2: fn(false, true, false),
        R3: fn(false, false, true),
        R4: fn(true, true, false),
        R5: fn(false, true, true),
        R6: fn(true, false, true),
        R7: fn(true, true, true),
        R8: fn(false, false, false),
      });
    } else {
      setIsValidExpr(false);
      setRegions({ R1:false, R2:false, R3:false, R4:false, R5:false, R6:false, R7:false, R8:false });
    }
  }, [customExpr]);

  // If user selected regions by clicking and then dragged a set away/apart, re-simplify expression automatically
  useEffect(() => {
    if (!isRegionDrivenRef.current) return;
    const currentMask = regionsToMask(regions);
    const effectiveMask = currentMask & reachableMask;
    if (effectiveMask === 0) return;
    const simplified = getMinimalExprForRegions(effectiveMask, reachableMask);
    if (simplified && simplified !== customExpr) {
      setCustomExpr(simplified);
    }
  }, [reachableMask, regions, customExpr]);

  const getPointerPos = (e) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };

    const pt = svg.createSVGPoint();
    if (e.touches && e.touches.length > 0) {
      pt.x = e.touches[0].clientX;
      pt.y = e.touches[0].clientY;
    } else {
      pt.x = e.clientX;
      pt.y = e.clientY;
    }

    const ctm = svg.getScreenCTM();
    if (ctm) {
      return pt.matrixTransform(ctm.inverse());
    }
    return { x: pt.x, y: pt.y };
  };

  const getRegionAtPoint = (x, y) => {
    const inA = (x - posA.x) ** 2 + (y - posA.y) ** 2 <= radius * radius;
    const inB = (x - posB.x) ** 2 + (y - posB.y) ** 2 <= radius * radius;
    const inC = (x - posC.x) ** 2 + (y - posC.y) ** 2 <= radius * radius;
    if (inA && !inB && !inC) return 'R1';
    if (!inA && inB && !inC) return 'R2';
    if (!inA && !inB && inC) return 'R3';
    if (inA && inB && !inC) return 'R4';
    if (!inA && inB && inC) return 'R5';
    if (inA && !inB && inC) return 'R6';
    if (inA && inB && inC) return 'R7';
    return 'R8';
  };

  const toggleRegionAtPoint = (x, y) => {
    const regionKey = getRegionAtPoint(x, y);
    const nextRegions = { ...regions, [regionKey]: !regions[regionKey] };
    // Zero out unreachable regions so disconnected sets don't linger in the mask
    const nextMask = regionsToMask(nextRegions) & reachableMask;
    const nextExpr = getMinimalExprForRegions(nextMask, reachableMask);
    isRegionDrivenRef.current = nextMask !== 0;
    setRegions(nextRegions);
    setCustomExpr(nextExpr);
    setIsValidExpr(true);
  };

  const handleDragStart = (e, circle) => {
    e.stopPropagation();
    const posSVG = getPointerPos(e);
    const pos = circle === 'B' ? posB : circle === 'C' ? posC : posA;
    dragStartRef.current = { x: posSVG.x, y: posSVG.y, moved: false, target: circle };
    setOffset({ x: posSVG.x - pos.x, y: posSVG.y - pos.y });
    setDragging(circle);
  };

  const handleSvgPointerDown = (e) => {
    const posSVG = getPointerPos(e);
    dragStartRef.current = { x: posSVG.x, y: posSVG.y, moved: false, target: 'E' };
  };

  const handleDragMove = (e) => {
    const posSVG = getPointerPos(e);
    const dx = posSVG.x - dragStartRef.current.x;
    const dy = posSVG.y - dragStartRef.current.y;
    if (dx * dx + dy * dy > 25) {
      dragStartRef.current.moved = true;
    }
    if (!dragging || radius <= 0 || !dragStartRef.current.moved) return;
    const x = posSVG.x - offset.x;
    const y = posSVG.y - offset.y;
    setRelPos((prev) => ({
      ...prev,
      [dragging]: { rx: (x - cx) / radius, ry: (y - cy) / radius },
    }));
  };

  const handleDragEnd = (e) => {
    const wasClick = dragStartRef.current.target && !dragStartRef.current.moved;
    if (wasClick) {
      const posSVG = getPointerPos(e);
      toggleRegionAtPoint(posSVG.x, posSVG.y);
    }
    dragStartRef.current.target = null;
    dragStartRef.current.moved = false;
    setDragging(null);
  };

  const insertChar = (char) => {
    isRegionDrivenRef.current = false;
    if (inputRef.current) {
      const start = inputRef.current.selectionStart;
      const end = inputRef.current.selectionEnd;
      const newExpr = customExpr.substring(0, start) + char + customExpr.substring(end);
      setCustomExpr(newExpr);
      setTimeout(() => {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(start + char.length, start + char.length);
      }, 0);
    } else {
      setCustomExpr(customExpr + char);
    }
  };

  const fillColor = "rgba(59, 130, 246, 0.4)";

  const activeMask = regionsToMask(regions) & reachableMask;
  const detectedFormula =
    activeMask > 0
      ? (isValidExpr && customExpr.trim() ? customExpr.trim() : getMinimalExprForRegions(activeMask, reachableMask))
      : '';

  return (
    <div className="set-ops-container">
      <div className="set-ops-controls">
        <h3>Các Phép Toán Trên Tập Hợp</h3>
        
        <div className="custom-expr-area">
          <label className="expr-label">Nhập phép toán (Ví dụ: <span className="math-text">A ∪ (B \ C)</span>):</label>
          <div className={`expr-input-wrapper ${!isValidExpr && customExpr !== '' ? 'invalid' : ''}`}>
            <input
              ref={inputRef}
              type="text"
              value={customExpr}
              onChange={(e) => {
                isRegionDrivenRef.current = false;
                setCustomExpr(e.target.value);
              }}
              className="expr-input math-text"
              placeholder="A, B, C, E, ∪, ∩, \, (, )"
            />
          </div>
          
          <div className="expr-keyboard">
            <button onClick={() => insertChar('A')} className="math-text">A</button>
            <button onClick={() => insertChar('B')} className="math-text">B</button>
            <button onClick={() => insertChar('C')} className="math-text">C</button>
            <button onClick={() => insertChar('E')} className="math-text" title="Tập vũ trụ">E</button>
            <div className="kbd-divider"></div>
            <button onClick={() => insertChar(' ∪ ')}>∪</button>
            <button onClick={() => insertChar(' ∩ ')}>∩</button>
            <button onClick={() => insertChar(' \\ ')}>\</button>
            <button onClick={() => insertChar('C_E ')}>C<sub>E</sub></button>
            <button onClick={() => insertChar('(')}>(</button>
            <button onClick={() => insertChar(')')}>)</button>
            <div className="kbd-divider"></div>
            <button className="clear-btn" onClick={() => setCustomExpr('')}>Xóa</button>
          </div>
        </div>

      </div>
      
      <div className="svg-container">
        {detectedFormula && (
          <div className="set-ops-canvas-formula-pill math-text">
            {detectedFormula}
          </div>
        )}
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={() => setDragging(null)}
          className="set-ops-svg"
          style={{ touchAction: 'none', cursor: 'pointer' }}
        >
          <defs>
            <clipPath id="clipA"><circle cx={posA.x} cy={posA.y} r={radius} /></clipPath>
            <clipPath id="clipB"><circle cx={posB.x} cy={posB.y} r={radius} /></clipPath>
            <clipPath id="clipC"><circle cx={posC.x} cy={posC.y} r={radius} /></clipPath>
            
            <mask id="mask_notA">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              <circle cx={posA.x} cy={posA.y} r={radius} fill="black" />
            </mask>
            <mask id="mask_notB">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              <circle cx={posB.x} cy={posB.y} r={radius} fill="black" />
            </mask>
            <mask id="mask_notC">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              <circle cx={posC.x} cy={posC.y} r={radius} fill="black" />
            </mask>
            
            <mask id="mask_notB_notC">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              <circle cx={posB.x} cy={posB.y} r={radius} fill="black" />
              <circle cx={posC.x} cy={posC.y} r={radius} fill="black" />
            </mask>
            <mask id="mask_notA_notC">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              <circle cx={posA.x} cy={posA.y} r={radius} fill="black" />
              <circle cx={posC.x} cy={posC.y} r={radius} fill="black" />
            </mask>
            <mask id="mask_notA_notB">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              <circle cx={posA.x} cy={posA.y} r={radius} fill="black" />
              <circle cx={posB.x} cy={posB.y} r={radius} fill="black" />
            </mask>
            <mask id="mask_notA_notB_notC">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              <circle cx={posA.x} cy={posA.y} r={radius} fill="black" />
              <circle cx={posB.x} cy={posB.y} r={radius} fill="black" />
              <circle cx={posC.x} cy={posC.y} r={radius} fill="black" />
            </mask>
          </defs>

          {/* Universe Background fills 100% of frame */}
          <rect x="0" y="0" width={svgSize.width} height={svgSize.height} fill={palette.canvasBg} rx="8" />
          <text x="18" y="30" fill={palette.axisLabel} fontWeight="bold" fontSize="20">E</text>

          {/* Render the 8 mutually exclusive regions based on logic evaluation */}
          {regions.R1 && <circle cx={posA.x} cy={posA.y} r={radius} fill={fillColor} mask="url(#mask_notB_notC)" />}
          {regions.R2 && <circle cx={posB.x} cy={posB.y} r={radius} fill={fillColor} mask="url(#mask_notA_notC)" />}
          {regions.R3 && <circle cx={posC.x} cy={posC.y} r={radius} fill={fillColor} mask="url(#mask_notA_notB)" />}
          
          {regions.R4 && <circle cx={posA.x} cy={posA.y} r={radius} fill={fillColor} clipPath="url(#clipB)" mask="url(#mask_notC)" />}
          {regions.R5 && <circle cx={posB.x} cy={posB.y} r={radius} fill={fillColor} clipPath="url(#clipC)" mask="url(#mask_notA)" />}
          {regions.R6 && <circle cx={posC.x} cy={posC.y} r={radius} fill={fillColor} clipPath="url(#clipA)" mask="url(#mask_notB)" />}
          
          {regions.R7 && <g clipPath="url(#clipC)"><circle cx={posA.x} cy={posA.y} r={radius} fill={fillColor} clipPath="url(#clipB)" /></g>}
          
          {regions.R8 && <rect x="0" y="0" width={svgSize.width} height={svgSize.height} fill={fillColor} mask="url(#mask_notA_notB_notC)" />}

          {/* Base outlines (dashed) */}
          <circle cx={posA.x} cy={posA.y} r={radius} fill="none" stroke={palette.gridMajor} strokeWidth="2" strokeDasharray="4" />
          <circle cx={posB.x} cy={posB.y} r={radius} fill="none" stroke={palette.gridMajor} strokeWidth="2" strokeDasharray="4" />
          <circle cx={posC.x} cy={posC.y} r={radius} fill="none" stroke={palette.gridMajor} strokeWidth="2" strokeDasharray="4" />

          {/* Interactive Overlays */}
          <g
            onPointerDown={(e) => handleDragStart(e, 'A')}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={posA.x} cy={posA.y} r={radius} fill="transparent" stroke="#3b82f6" strokeWidth="3" />
            <text x={posA.x - radius - 22} y={posA.y - radius + 10} fill={isDark ? '#60a5fa' : '#1e40af'} fontWeight="bold" fontSize="24">A</text>
          </g>

          <g
            onPointerDown={(e) => handleDragStart(e, 'B')}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={posB.x} cy={posB.y} r={radius} fill="transparent" stroke="#ef4444" strokeWidth="3" />
            <text x={posB.x + radius + 10} y={posB.y - radius + 10} fill={isDark ? '#f87171' : '#991b1b'} fontWeight="bold" fontSize="24">B</text>
          </g>

          <g
            onPointerDown={(e) => handleDragStart(e, 'C')}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={posC.x} cy={posC.y} r={radius} fill="transparent" stroke="#22c55e" strokeWidth="3" />
            <text x={posC.x - 9} y={posC.y + radius + 30} fill={isDark ? '#4ade80' : '#166534'} fontWeight="bold" fontSize="24">C</text>
          </g>
        </svg>
      </div>
    </div>
  );
};

export default SetOperations;
