import React, { useState, useEffect, useRef } from 'react';
import 'mathlive';
import './ConicSections.css';
import { useDarkTheme, getInteractivePalette } from '../../hooks/useDarkTheme';

const ConicSections = () => {
  const isDark = useDarkTheme();
  const palette = getInteractivePalette(isDark);
  const [activeTab, setActiveTab] = useState('ellipse');
  
  // Ellipse state
  const [a_el, setA_el] = useState(5);
  const [b_el, setB_el] = useState(3);
  
  // Hyperbola state
  const [a_hyp, setA_hyp] = useState(4);
  const [b_hyp, setB_hyp] = useState(3);
  
  // Parabola state
  const [p_par, setP_par] = useState(2); // y^2 = 2px -> focus at (p/2, 0)
  
  const [angle, setAngle] = useState(45);
  const [isPlaying, setIsPlaying] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [svgSize, setSvgSize] = useState({ width: 640, height: 520 });
  
  // Display Options
  const [showVertices, setShowVertices] = useState(false);
  const [showBaseRect, setShowBaseRect] = useState(false);
  const [showDirectrix, setShowDirectrix] = useState(false);
  const [showEccentricity, setShowEccentricity] = useState(false);
  const [showFocalRadii, setShowFocalRadii] = useState(false);

  const requestRef = useRef();
  const svgRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [labelOffsets, setLabelOffsets] = useState({});
  const [draggingLabel, setDraggingLabel] = useState(null);

  const animate = () => {
    if (isPlaying) {
      setAngle(prev => (prev + 0.5) % 360);
    }
    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [isPlaying]);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const updateSize = () => {
      if (svgRef.current) {
        const w = svgRef.current.clientWidth;
        const h = svgRef.current.clientHeight;
        if (w > 0 && h > 0) {
          setSvgSize({ width: w, height: h });
        }
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Coordinate system limits mapped 1:1 to real CSS pixels (no viewBox stretch or whitespace gaps)
  const cx = svgSize.width / 2;
  const cy = svgSize.height / 2;
  const minDim = Math.max(240, Math.min(svgSize.width, svgSize.height));
  const scale = (minDim / 18) * zoom;
  const toSvgX = (x) => cx + x * scale;
  const toSvgY = (y) => cy - y * scale;
  const xHalfUnits = svgSize.width / (2 * scale);
  const yHalfUnits = svgSize.height / (2 * scale);

  const fmt = (v, precision = 1) => {
    let numStr = Number(v.toFixed(precision)).toString();
    if (numStr === '-0') numStr = '0';
    return numStr.replace('.', ',');
  };

  const fmtFixed = (v, precision = 2) => {
    const fixed = Number(v).toFixed(precision);
    return (Number(fixed) === 0 ? (0).toFixed(precision) : fixed).replace('.', ',');
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const zoomFactor = 0.08;
    if (e.deltaY < 0) {
      setZoom(prev => Math.min(prev + zoomFactor, 4));
    } else {
      setZoom(prev => Math.max(prev - zoomFactor, 0.25));
    }
  };

  const handleMouseDownM = (e) => {
    if (isPlaying) return;
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleLabelMouseDown = (e, id, defDx, defDy) => {
    e.stopPropagation();
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = e.clientX - rect.left;
    const svgY = e.clientY - rect.top;
    const currentOffset = labelOffsets[id] || { dx: defDx, dy: defDy };
    setDraggingLabel({
      id,
      startSvgX: svgX,
      startSvgY: svgY,
      startDx: currentOffset.dx,
      startDy: currentOffset.dy
    });
  };

  const handleMouseMove = (e) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = e.clientX - rect.left;
    const svgY = e.clientY - rect.top;
    
    if (draggingLabel) {
      const dx = draggingLabel.startDx + (svgX - draggingLabel.startSvgX);
      const dy = draggingLabel.startDy + (svgY - draggingLabel.startSvgY);
      setLabelOffsets(prev => ({ ...prev, [draggingLabel.id]: { dx, dy } }));
      return;
    }

    if (!isDragging) return;
    
    const mx = (svgX - cx) / scale;
    const my = (cy - svgY) / scale;

    if (activeTab === 'ellipse') {
      const rad = Math.atan2(my / b_el, mx / a_el);
      let deg = (rad * 180) / Math.PI;
      if (deg < 0) deg += 360;
      setAngle(deg);
    } 
    else if (activeTab === 'hyperbola') {
      let t = Math.asinh(my / b_hyp);
      t = Math.max(-2, Math.min(2, t));
      let rad = Math.asin(t / 2);
      if (mx < 0) {
        rad = Math.PI - rad;
      }
      let deg = (rad * 180) / Math.PI;
      if (deg < 0) deg += 360;
      setAngle(deg);
    }
    else if (activeTab === 'parabola') {
      let t = my;
      t = Math.max(-8, Math.min(8, t));
      const rad = Math.asin(t / 8);
      let deg = (rad * 180) / Math.PI;
      if (deg < 0) deg += 360;
      setAngle(deg);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDraggingLabel(null);
  };

  const renderLabel = (id, px, py, defDx, defDy, fill, text, textAnchor="start", fontSize="12") => {
    const offset = labelOffsets[id] || { dx: defDx, dy: defDy };
    return (
      <text
        key={id}
        x={toSvgX(px) + offset.dx}
        y={toSvgY(py) + offset.dy}
        fill={fill}
        stroke={palette.canvasBg}
        strokeWidth="3"
        paintOrder="stroke"
        fontSize={fontSize}
        fontWeight="600"
        textAnchor={textAnchor}
        style={{ cursor: 'move', userSelect: 'none' }}
        onMouseDown={(e) => handleLabelMouseDown(e, id, defDx, defDy)}
      >
        {text}
      </text>
    );
  };

  const renderGridAndAxes = () => {
    const visibleSpan = Math.max(xHalfUnits * 2, yHalfUnits * 2);
    const idealLabelStep = visibleSpan / 11;
    const pow10 = Math.pow(10, Math.floor(Math.log10(Math.max(0.01, idealLabelStep))));
    const fraction = idealLabelStep / pow10;
    
    let nice = 1;
    if (fraction <= 1.5) nice = 1;
    else if (fraction <= 3.5) nice = 2;
    else if (fraction <= 7.5) nice = 5;
    else nice = 10;
    
    const labelStep = nice * pow10;
    const gridStep = labelStep;
    
    const xLines = [];
    const yLines = [];
    const labels = [];
    
    const startX = Math.floor(-xHalfUnits / gridStep) * gridStep;
    for (let val = startX; val <= xHalfUnits + gridStep; val += gridStep) {
      const v = parseFloat(val.toFixed(2));
      const sx = toSvgX(v);
      xLines.push(<line key={`gx-${v}`} x1={sx} y1={0} x2={sx} y2={svgSize.height} />);
      if (v !== 0 && Math.abs(v % labelStep) < gridStep * 0.1) {
        labels.push(
          <text key={`lx-${v}`} x={sx} y={cy + 14} fill={palette.textMuted} fontSize="11" textAnchor="middle">
            {v.toString().replace('.', ',')}
          </text>
        );
      }
    }

    const startY = Math.floor(-yHalfUnits / gridStep) * gridStep;
    for (let val = startY; val <= yHalfUnits + gridStep; val += gridStep) {
      const v = parseFloat(val.toFixed(2));
      const sy = toSvgY(v);
      yLines.push(<line key={`gy-${v}`} x1={0} y1={sy} x2={svgSize.width} y2={sy} />);
      if (v !== 0 && Math.abs(v % labelStep) < gridStep * 0.1) {
        labels.push(
          <text key={`ly-${v}`} x={cx - 8} y={sy + 4} fill={palette.textMuted} fontSize="11" textAnchor="end">
            {v.toString().replace('.', ',')}
          </text>
        );
      }
    }
    
    return (
      <>
        <g className="grid" stroke={palette.gridMinor} strokeWidth="1">
          {xLines}
          {yLines}
        </g>
        <line x1={0} y1={cy} x2={svgSize.width} y2={cy} stroke={palette.axis} strokeWidth="1.75" />
        <line x1={cx} y1={0} x2={cx} y2={svgSize.height} stroke={palette.axis} strokeWidth="1.75" />
        <g className="axis-labels">
          {labels}
        </g>
        <text x={svgSize.width - 14} y={cy - 8} fill={palette.axisLabel} fontSize="13" fontWeight="bold">x</text>
        <text x={cx + 8} y={16} fill={palette.axisLabel} fontSize="13" fontWeight="bold">y</text>
        <text x={cx - 14} y={cy + 15} fill={palette.axisLabel} fontSize="12" fontWeight="bold">O</text>
      </>
    );
  };

  const mCursorStyle = { cursor: isPlaying ? 'default' : (isDragging ? 'grabbing' : 'grab') };

  const renderEllipse = () => {
    const isHorizontal = a_el >= b_el;
    const a = isHorizontal ? a_el : b_el; // major axis
    const c = Math.sqrt(Math.abs(a_el * a_el - b_el * b_el));
    const e_val = c / a;
    
    const F1 = isHorizontal ? { x: -c, y: 0 } : { x: 0, y: -c };
    const F2 = isHorizontal ? { x: c, y: 0 } : { x: 0, y: c };
    
    const rad = angle * Math.PI / 180;
    const M = { x: a_el * Math.cos(rad), y: b_el * Math.sin(rad) };
    
    const mf1 = Math.sqrt(Math.pow(M.x - F1.x, 2) + Math.pow(M.y - F1.y, 2));
    const mf2 = Math.sqrt(Math.pow(M.x - F2.x, 2) + Math.pow(M.y - F2.y, 2));

    const dirVal = a * a / c; // a/e

    return {
      svg: (
        <>
          {showBaseRect && (
            <>
              <rect x={toSvgX(-a_el)} y={toSvgY(b_el)} width={(2*a_el)*scale} height={(2*b_el)*scale} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4,4" />
              {renderLabel('el_P', -a_el, b_el, -10, -10, palette.textSecondary, 'P', 'end', '14')}
              {renderLabel('el_Q', -a_el, -b_el, -10, 20, palette.textSecondary, 'Q', 'end', '14')}
              {renderLabel('el_R', a_el, -b_el, 10, 20, palette.textSecondary, 'R', 'start', '14')}
              {renderLabel('el_S', a_el, b_el, 10, -10, palette.textSecondary, 'S', 'start', '14')}
            </>
          )}

          {showDirectrix && c > 0 && (
            <>
              {isHorizontal ? (
                <>
                  <line x1={toSvgX(-dirVal)} y1={0} x2={toSvgX(-dirVal)} y2={svgSize.height} stroke={isDark ? '#60a5fa' : '#2563eb'} strokeWidth="1.8" strokeDasharray="5,5" />
                  <line x1={toSvgX(dirVal)} y1={0} x2={toSvgX(dirVal)} y2={svgSize.height} stroke={isDark ? '#60a5fa' : '#2563eb'} strokeWidth="1.8" strokeDasharray="5,5" />
                  {renderLabel('el_D1', -dirVal, yHalfUnits * 0.78, -8, 0, isDark ? '#60a5fa' : '#2563eb', `Δ₁: x=${fmt(-dirVal)}`, 'end', '12')}
                  {renderLabel('el_D2', dirVal, yHalfUnits * 0.78, 8, 0, isDark ? '#60a5fa' : '#2563eb', `Δ₂: x=${fmt(dirVal)}`, 'start', '12')}
                </>
              ) : (
                <>
                  <line x1={0} y1={toSvgY(-dirVal)} x2={svgSize.width} y2={toSvgY(-dirVal)} stroke={isDark ? '#60a5fa' : '#2563eb'} strokeWidth="1.8" strokeDasharray="5,5" />
                  <line x1={0} y1={toSvgY(dirVal)} x2={svgSize.width} y2={toSvgY(dirVal)} stroke={isDark ? '#60a5fa' : '#2563eb'} strokeWidth="1.8" strokeDasharray="5,5" />
                  {renderLabel('el_D1_v', -xHalfUnits * 0.78, -dirVal, 0, -8, isDark ? '#60a5fa' : '#2563eb', `Δ₁: y=${fmt(-dirVal)}`, 'start', '12')}
                  {renderLabel('el_D2_v', xHalfUnits * 0.78, dirVal, 0, 16, isDark ? '#60a5fa' : '#2563eb', `Δ₂: y=${fmt(dirVal)}`, 'end', '12')}
                </>
              )}
            </>
          )}

          <ellipse cx={cx} cy={cy} rx={a_el * scale} ry={b_el * scale} fill="rgba(79, 70, 229, 0.1)" stroke="#4f46e5" strokeWidth="2.5" />
          
          <line x1={toSvgX(F1.x)} y1={toSvgY(F1.y)} x2={toSvgX(M.x)} y2={toSvgY(M.y)} stroke="#ef4444" strokeWidth="1.8" strokeDasharray="5,5" />
          <line x1={toSvgX(F2.x)} y1={toSvgY(F2.y)} x2={toSvgX(M.x)} y2={toSvgY(M.y)} stroke="#ef4444" strokeWidth="1.8" strokeDasharray="5,5" />
          
          <circle cx={toSvgX(F1.x)} cy={toSvgY(F1.y)} r="4" fill="#ef4444" />
          <circle cx={toSvgX(F2.x)} cy={toSvgY(F2.y)} r="4" fill="#ef4444" />
          {renderLabel('el_F1', F1.x, F1.y, 8, 16, '#ef4444', showVertices ? `F₁(${fmt(F1.x)}; ${fmt(F1.y)})` : 'F₁', 'start', '12')}
          {renderLabel('el_F2', F2.x, F2.y, -8, 16, '#ef4444', showVertices ? `F₂(${fmt(F2.x)}; ${fmt(F2.y)})` : 'F₂', 'end', '12')}

          {showVertices && (
            <>
              <circle cx={toSvgX(-a_el)} cy={toSvgY(0)} r="3.5" fill="#10b981" />
              {renderLabel('el_A1', -a_el, 0, -8, 16, '#10b981', `A₁(${fmt(-a_el)}; 0)`, 'end', '12')}
              <circle cx={toSvgX(a_el)} cy={toSvgY(0)} r="3.5" fill="#10b981" />
              {renderLabel('el_A2', a_el, 0, 8, 16, '#10b981', `A₂(${fmt(a_el)}; 0)`, 'start', '12')}
              <circle cx={toSvgX(0)} cy={toSvgY(-b_el)} r="3.5" fill="#10b981" />
              {renderLabel('el_B1', 0, -b_el, 8, 16, '#10b981', `B₁(0; ${fmt(-b_el)})`, 'start', '12')}
              <circle cx={toSvgX(0)} cy={toSvgY(b_el)} r="3.5" fill="#10b981" />
              {renderLabel('el_B2', 0, b_el, 8, -8, '#10b981', `B₂(0; ${fmt(b_el)})`, 'start', '12')}
            </>
          )}

          <g onMouseDown={handleMouseDownM} style={mCursorStyle}>
            <circle cx={toSvgX(M.x)} cy={toSvgY(M.y)} r="12" fill="transparent" />
            <circle cx={toSvgX(M.x)} cy={toSvgY(M.y)} r="5.5" fill={palette.textPrimary} />
          </g>
          {renderLabel('el_M', M.x, M.y, 9, -9, palette.textPrimary, `M(${fmt(M.x)}; ${fmt(M.y)})`, 'start', '13')}
        </>
      ),
      sidebar: (
        <>
          <div className="control-group">
            <label>Bán trục lớn (a): {fmt(a_el, 1)}</label>
            <input type="range" min="1" max="11" step="0.5" value={a_el} onChange={(e) => setA_el(Number(e.target.value))} className="conic-slider" />
          </div>
          <div className="control-group">
            <label>Bán trục nhỏ (b): {fmt(b_el, 1)}</label>
            <input type="range" min="1" max="11" step="0.5" value={b_el} onChange={(e) => setB_el(Number(e.target.value))} className="conic-slider" />
          </div>
          <div className="math-panel">
            <h4>Định nghĩa Elip:</h4>
            <div className="math-display highlighted">
              <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                {`MF_1 + MF_2 = 2${isHorizontal ? 'a' : 'b'} = ${fmt((2*a), 2)}`}
              </math-field>
            </div>
            <div className="math-calc">
              <span>MF₁ = {fmtFixed(mf1)}</span><span>+</span><span>MF₂ = {fmtFixed(mf2)}</span><span>=</span>
              <strong>{fmtFixed(mf1 + mf2)}</strong>
            </div>

            <h4>Phương trình chính tắc:</h4>
            <div className="math-display">
              <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                {`\\frac{x^2}{${fmt((a_el*a_el), 2)}} + \\frac{y^2}{${fmt((b_el*b_el), 2)}} = 1`}
              </math-field>
            </div>
            
            <h4>Tiêu cự (2c):</h4>
            <div className="math-display">
              <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                {`c = \\sqrt{|${fmt(a_el, 1)}^2 - ${fmt(b_el, 1)}^2|} = ${fmt(c, 2)}`}
              </math-field>
            </div>

            {showVertices && (
              <>
                <h4>Tọa độ:</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`A_1(-a; 0) = A_1(${fmt(-a_el)}; 0), \\; A_2(a; 0) = A_2(${fmt(a_el)}; 0)`}
                  </math-field>
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`B_1(0; -b) = B_1(0; ${fmt(-b_el)}), \\; B_2(0; b) = B_2(0; ${fmt(b_el)})`}
                  </math-field>
                </div>
              </>
            )}

            {showBaseRect && (
              <>
                <h4>Hình chữ nhật cơ sở PQRS:</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`2a \\times 2b = ${fmt((2*a_el), 1)} \\times ${fmt((2*b_el), 1)}`}
                  </math-field>
                </div>
              </>
            )}

            {showFocalRadii && (
              <>
                <h4>Bán kính qua tiêu:</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`MF_1 = a + e${isHorizontal ? 'x_M' : 'y_M'} = ${fmt((a + e_val * (isHorizontal ? M.x : M.y)), 2)}`}
                  </math-field>
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`MF_2 = a - e${isHorizontal ? 'x_M' : 'y_M'} = ${fmt((a - e_val * (isHorizontal ? M.x : M.y)), 2)}`}
                  </math-field>
                </div>
              </>
            )}

            {showEccentricity && (
              <>
                <h4>Tâm sai (e):</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`e = \\frac{c}{${isHorizontal ? 'a' : 'b'}} = \\frac{${fmt(c, 2)}}{${fmt(isHorizontal ? a_el.toFixed(1) : b_el, 1)}} = ${fmt(e_val, 2)}`}
                  </math-field>
                </div>
              </>
            )}

            {showDirectrix && c > 0 && (
              <>
                <h4>Đường chuẩn (Δ):</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`\\Delta_{1,2}: ${isHorizontal ? 'x' : 'y'} = \\pm \\frac{${isHorizontal ? 'a' : 'b'}}{e} = \\pm \\frac{${fmt((isHorizontal ? a_el : b_el), 1)}}{${fmt(e_val, 2)}} = \\pm ${fmt(dirVal, 2)}`}
                  </math-field>
                </div>
              </>
            )}
          </div>
        </>
      )
    };
  };

  const renderHyperbola = () => {
    const c = Math.sqrt(a_hyp * a_hyp + b_hyp * b_hyp);
    const e_val = c / a_hyp;
    const F1 = { x: -c, y: 0 };
    const F2 = { x: c, y: 0 };
    const dirVal = a_hyp * a_hyp / c;
    
    // Hyperbola parametric: x = +/- a cosh(t), y = b sinh(t)
    const tRaw = Math.sin(angle * Math.PI / 180) * 2; // t from -2 to 2
    const branch = Math.cos(angle * Math.PI / 180) > 0 ? 1 : -1;
    const M = { x: branch * a_hyp * Math.cosh(tRaw), y: b_hyp * Math.sinh(tRaw) };
    
    const mf1 = Math.sqrt(Math.pow(M.x - F1.x, 2) + Math.pow(M.y - F1.y, 2));
    const mf2 = Math.sqrt(Math.pow(M.x - F2.x, 2) + Math.pow(M.y - F2.y, 2));

    const pts1 = [];
    const pts2 = [];
    for (let t = -3; t <= 3; t += 0.1) {
      pts1.push(`${toSvgX(a_hyp * Math.cosh(t))},${toSvgY(b_hyp * Math.sinh(t))}`);
      pts2.push(`${toSvgX(-a_hyp * Math.cosh(t))},${toSvgY(b_hyp * Math.sinh(t))}`);
    }

    return {
      svg: (
        <>
          {showBaseRect && (
            <>
              <rect x={toSvgX(-a_hyp)} y={toSvgY(b_hyp)} width={(2*a_hyp)*scale} height={(2*b_hyp)*scale} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4,4" />
              {renderLabel('hyp_P', -a_hyp, b_hyp, -10, -10, palette.textSecondary, 'P', 'end', '14')}
              {renderLabel('hyp_Q', -a_hyp, -b_hyp, -10, 20, palette.textSecondary, 'Q', 'end', '14')}
              {renderLabel('hyp_R', a_hyp, -b_hyp, 10, 20, palette.textSecondary, 'R', 'start', '14')}
              {renderLabel('hyp_S', a_hyp, b_hyp, 10, -10, palette.textSecondary, 'S', 'start', '14')}
            </>
          )}

          {showDirectrix && (
            <>
              <line x1={toSvgX(-dirVal)} y1={0} x2={toSvgX(-dirVal)} y2={svgSize.height} stroke={isDark ? '#60a5fa' : '#2563eb'} strokeWidth="1.8" strokeDasharray="5,5" />
              <line x1={toSvgX(dirVal)} y1={0} x2={toSvgX(dirVal)} y2={svgSize.height} stroke={isDark ? '#60a5fa' : '#2563eb'} strokeWidth="1.8" strokeDasharray="5,5" />
              {renderLabel('hyp_D1', -dirVal, yHalfUnits * 0.78, -8, 0, isDark ? '#60a5fa' : '#2563eb', `Δ₁: x=${fmt(-dirVal)}`, 'end', '12')}
              {renderLabel('hyp_D2', dirVal, yHalfUnits * 0.78, 8, 0, isDark ? '#60a5fa' : '#2563eb', `Δ₂: x=${fmt(dirVal)}`, 'start', '12')}
            </>
          )}

          <line x1={toSvgX(-xHalfUnits * 1.1)} y1={toSvgY(-xHalfUnits * 1.1 * b_hyp / a_hyp)} x2={toSvgX(xHalfUnits * 1.1)} y2={toSvgY(xHalfUnits * 1.1 * b_hyp / a_hyp)} stroke={isDark ? 'rgba(148, 163, 184, 0.55)' : '#cbd5e1'} strokeWidth="1.8" strokeDasharray="5,5" />
          <line x1={toSvgX(-xHalfUnits * 1.1)} y1={toSvgY(xHalfUnits * 1.1 * b_hyp / a_hyp)} x2={toSvgX(xHalfUnits * 1.1)} y2={toSvgY(-xHalfUnits * 1.1 * b_hyp / a_hyp)} stroke={isDark ? 'rgba(148, 163, 184, 0.55)' : '#cbd5e1'} strokeWidth="1.8" strokeDasharray="5,5" />

          <polyline points={pts1.join(' ')} fill="none" stroke="#4f46e5" strokeWidth="2.5" />
          <polyline points={pts2.join(' ')} fill="none" stroke="#4f46e5" strokeWidth="2.5" />
          
          <line x1={toSvgX(F1.x)} y1={toSvgY(F1.y)} x2={toSvgX(M.x)} y2={toSvgY(M.y)} stroke="#ef4444" strokeWidth="1.8" strokeDasharray="5,5" />
          <line x1={toSvgX(F2.x)} y1={toSvgY(F2.y)} x2={toSvgX(M.x)} y2={toSvgY(M.y)} stroke="#ef4444" strokeWidth="1.8" strokeDasharray="5,5" />
          
          <circle cx={toSvgX(F1.x)} cy={toSvgY(F1.y)} r="4" fill="#ef4444" />
          <circle cx={toSvgX(F2.x)} cy={toSvgY(F2.y)} r="4" fill="#ef4444" />
          {renderLabel('hyp_F1', F1.x, F1.y, -8, 16, '#ef4444', showVertices ? `F₁(${fmt(F1.x)}; ${fmt(F1.y)})` : 'F₁', 'end', '12')}
          {renderLabel('hyp_F2', F2.x, F2.y, 8, 16, '#ef4444', showVertices ? `F₂(${fmt(F2.x)}; ${fmt(F2.y)})` : 'F₂', 'start', '12')}

          {showVertices && (
            <>
              <circle cx={toSvgX(-a_hyp)} cy={toSvgY(0)} r="3.5" fill="#10b981" />
              {renderLabel('hyp_A1', -a_hyp, 0, 8, 16, '#10b981', `A₁(${fmt(-a_hyp)}; 0)`, 'start', '12')}
              <circle cx={toSvgX(a_hyp)} cy={toSvgY(0)} r="3.5" fill="#10b981" />
              {renderLabel('hyp_A2', a_hyp, 0, -8, 16, '#10b981', `A₂(${fmt(a_hyp)}; 0)`, 'end', '12')}
            </>
          )}

          <g onMouseDown={handleMouseDownM} style={mCursorStyle}>
            <circle cx={toSvgX(M.x)} cy={toSvgY(M.y)} r="12" fill="transparent" />
            <circle cx={toSvgX(M.x)} cy={toSvgY(M.y)} r="5.5" fill={palette.textPrimary} />
          </g>
          {renderLabel('hyp_M', M.x, M.y, 9, -9, palette.textPrimary, `M(${fmt(M.x)}; ${fmt(M.y)})`, 'start', '13')}
        </>
      ),
      sidebar: (
        <>
          <div className="control-group">
            <label>Bán trục thực (a): {fmt(a_hyp, 1)}</label>
            <input type="range" min="1" max="10" step="0.5" value={a_hyp} onChange={(e) => setA_hyp(Number(e.target.value))} className="conic-slider" />
          </div>
          <div className="control-group">
            <label>Bán trục ảo (b): {fmt(b_hyp, 1)}</label>
            <input type="range" min="1" max="10" step="0.5" value={b_hyp} onChange={(e) => setB_hyp(Number(e.target.value))} className="conic-slider" />
          </div>
          <div className="math-panel">
            <h4>Định nghĩa Hypebol:</h4>
            <div className="math-display highlighted">
              <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                {`|MF_1 - MF_2| = 2a = ${fmt((2*a_hyp), 2)}`}
              </math-field>
            </div>
            <div className="math-calc">
              <span>| {fmtFixed(mf1)} - {fmtFixed(mf2)} |</span><span>=</span>
              <strong>{fmtFixed(Math.abs(mf1 - mf2))}</strong>
            </div>

            <h4>Phương trình chính tắc:</h4>
            <div className="math-display">
              <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                {`\\frac{x^2}{${fmt((a_hyp*a_hyp), 2)}} - \\frac{y^2}{${fmt((b_hyp*b_hyp), 2)}} = 1`}
              </math-field>
            </div>
            
            <h4>Tiêu cự (2c):</h4>
            <div className="math-display">
              <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                {`c = \\sqrt{${fmt(a_hyp, 1)}^2 + ${fmt(b_hyp, 1)}^2} = ${fmt(c, 2)}`}
              </math-field>
            </div>

            {showVertices && (
              <>
                <h4>Tọa độ:</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`A_1(-a; 0) = A_1(${fmt(-a_hyp)}; 0), \\; A_2(a; 0) = A_2(${fmt(a_hyp)}; 0)`}
                  </math-field>
                </div>
              </>
            )}

            {showBaseRect && (
              <>
                <h4>Hình chữ nhật cơ sở PQRS:</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`2a \\times 2b = ${fmt((2*a_hyp), 1)} \\times ${fmt((2*b_hyp), 1)}`}
                  </math-field>
                </div>
              </>
            )}

            {showFocalRadii && (
              <>
                <h4>Bán kính qua tiêu:</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`MF_1 = |a + ex_M| = ${fmt(Math.abs(a_hyp + e_val * M.x), 2)}`}
                  </math-field>
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`MF_2 = |a - ex_M| = ${fmt(Math.abs(a_hyp - e_val * M.x), 2)}`}
                  </math-field>
                </div>
              </>
            )}

            {showEccentricity && (
              <>
                <h4>Tâm sai (e):</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`e = \\frac{c}{a} = \\frac{${fmt(c, 2)}}{${fmt(a_hyp, 1)}} = ${fmt(e_val, 2)}`}
                  </math-field>
                </div>
              </>
            )}

            {showDirectrix && (
              <>
                <h4>Đường chuẩn (Δ):</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`\\Delta_{1,2}: x = \\pm \\frac{a}{e} = \\pm \\frac{${fmt(a_hyp, 1)}}{${fmt(e_val, 2)}} = \\pm ${fmt(dirVal, 2)}`}
                  </math-field>
                </div>
              </>
            )}
          </div>
        </>
      )
    };
  };

  const renderParabola = () => {
    const p = p_par;
    const F = { x: p / 2, y: 0 };
    const directrixX = -p / 2;
    
    // Parabola parametric: y^2 = 2px -> y = t, x = t^2 / (2p)
    const t = Math.sin(angle * Math.PI / 180) * 8; // y from -8 to 8
    const M = { x: (t * t) / (2 * p), y: t };
    
    const mf = Math.sqrt(Math.pow(M.x - F.x, 2) + Math.pow(M.y - F.y, 2));
    const md = Math.abs(M.x - directrixX);

    const pts = [];
    for (let y = -12; y <= 12; y += 0.2) {
      pts.push(`${toSvgX((y * y) / (2 * p))},${toSvgY(y)}`);
    }

    return {
      svg: (
        <>
          {showDirectrix && (
            <>
              <line x1={toSvgX(directrixX)} y1={0} x2={toSvgX(directrixX)} y2={svgSize.height} stroke={isDark ? '#60a5fa' : '#2563eb'} strokeWidth="1.8" strokeDasharray="5,5" />
              {renderLabel('par_D', directrixX, yHalfUnits * 0.78, -8, 0, isDark ? '#60a5fa' : '#2563eb', `Δ: x=${fmt(directrixX)}`, 'end', '12')}
            </>
          )}

          <polyline points={pts.join(' ')} fill="none" stroke="#4f46e5" strokeWidth="2.5" />
          
          <line x1={toSvgX(F.x)} y1={toSvgY(F.y)} x2={toSvgX(M.x)} y2={toSvgY(M.y)} stroke="#ef4444" strokeWidth="1.8" strokeDasharray="5,5" />
          <line x1={toSvgX(directrixX)} y1={toSvgY(M.y)} x2={toSvgX(M.x)} y2={toSvgY(M.y)} stroke="#ef4444" strokeWidth="1.8" strokeDasharray="5,5" />
          <circle cx={toSvgX(directrixX)} cy={toSvgY(M.y)} r="3" fill="#ef4444" />
          <text x={toSvgX(directrixX) - 13} y={toSvgY(M.y) + 4} fill="#ef4444" fontSize="12" fontWeight="600">H</text>
          
          <circle cx={toSvgX(F.x)} cy={toSvgY(F.y)} r="4" fill="#ef4444" />
          {renderLabel('par_F', F.x, F.y, 8, 16, '#ef4444', showVertices ? `F(${fmt(F.x)}; ${fmt(F.y)})` : 'F', 'start', '12')}

          {showVertices && (
            <>
              <circle cx={toSvgX(0)} cy={toSvgY(0)} r="3.5" fill="#10b981" />
              {renderLabel('par_O', 0, 0, -8, 16, '#10b981', 'O(0; 0)', 'end', '12')}
            </>
          )}

          <g onMouseDown={handleMouseDownM} style={mCursorStyle}>
            <circle cx={toSvgX(M.x)} cy={toSvgY(M.y)} r="12" fill="transparent" />
            <circle cx={toSvgX(M.x)} cy={toSvgY(M.y)} r="5.5" fill={palette.textPrimary} />
          </g>
          {renderLabel('par_M', M.x, M.y, 9, -9, palette.textPrimary, `M(${fmt(M.x)}; ${fmt(M.y)})`, 'start', '13')}
        </>
      ),
      sidebar: (
        <>
          <div className="control-group">
            <label>Tham số tiêu (p): {fmt(p_par, 1)}</label>
            <input type="range" min="1" max="10" step="0.5" value={p_par} onChange={(e) => setP_par(Number(e.target.value))} className="conic-slider" />
          </div>
          
          <div className="math-panel">
            <h4>Định nghĩa Parabol:</h4>
            <div className="math-display highlighted">
              <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                {`MF = d(M, \\Delta)`}
              </math-field>
            </div>
            <div className="math-calc">
              <span>MF = {fmtFixed(mf)}</span><span>;</span><span>MH = {fmtFixed(md)}</span>
            </div>

            <h4>Phương trình chính tắc:</h4>
            <div className="math-display">
              <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                {`y^2 = 2px = ${fmt((2*p_par), 1)}x`}
              </math-field>
            </div>
            
            <h4>Tiêu điểm F:</h4>
            <div className="math-display">
              <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                {`F(\\frac{p}{2}; 0) = F(${fmt(p_par/2)}; 0)`}
              </math-field>
            </div>

            {showVertices && (
              <>
                <h4>Tọa độ:</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    O(0; 0)
                  </math-field>
                </div>
              </>
            )}

            {showFocalRadii && (
              <>
                <h4>Bán kính qua tiêu:</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`MF = x_M + \\frac{p}{2} = ${fmt((M.x + p_par/2), 2)}`}
                  </math-field>
                </div>
              </>
            )}

            {showEccentricity && (
              <>
                <h4>Tâm sai (e):</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    e = 1
                  </math-field>
                </div>
              </>
            )}

            {showDirectrix && (
              <>
                <h4>Đường chuẩn (Δ):</h4>
                <div className="math-display">
                  <math-field read-only style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '1.2rem' }}>
                    {`\\Delta: x = -\\frac{p}{2} = -\\frac{${fmt(p_par, 1)}}{2} = ${fmt(directrixX)}`}
                  </math-field>
                </div>
              </>
            )}
          </div>
        </>
      )
    };
  };

  const getActiveContent = () => {
    switch (activeTab) {
      case 'ellipse': return renderEllipse();
      case 'hyperbola': return renderHyperbola();
      case 'parabola': return renderParabola();
      default: return renderEllipse();
    }
  };

  const content = getActiveContent();

  return (
    <div className="conic-wrapper">
      <h3 className="math-title conic-title">Ba đường conic</h3>
      <div className="conic-tabs">
        <button className={`conic-tab ${activeTab === 'ellipse' ? 'active' : ''}`} onClick={() => setActiveTab('ellipse')}>Elip</button>
        <button className={`conic-tab ${activeTab === 'hyperbola' ? 'active' : ''}`} onClick={() => setActiveTab('hyperbola')}>Hypebol</button>
        <button className={`conic-tab ${activeTab === 'parabola' ? 'active' : ''}`} onClick={() => setActiveTab('parabola')}>Parabol</button>
      </div>

      <div className="conic-container">
        <div className="conic-sidebar">
          <div className="control-group">
            <label>Tùy chọn hiển thị:</label>
            <div className="checkbox-grid">
              <label><input type="checkbox" checked={showVertices} onChange={e => setShowVertices(e.target.checked)} /> Hiển thị tọa độ</label>
              {(activeTab === 'ellipse' || activeTab === 'hyperbola') && (
                <label><input type="checkbox" checked={showBaseRect} onChange={e => setShowBaseRect(e.target.checked)} /> Hình chữ nhật cơ sở</label>
              )}
              <label><input type="checkbox" checked={showFocalRadii} onChange={e => setShowFocalRadii(e.target.checked)} /> Bán kính qua tiêu</label>
              <label><input type="checkbox" checked={showEccentricity} onChange={e => setShowEccentricity(e.target.checked)} /> Tâm sai (e)</label>
              <label><input type="checkbox" checked={showDirectrix} onChange={e => setShowDirectrix(e.target.checked)} /> Đường chuẩn (Δ)</label>
            </div>
          </div>

          {content.sidebar}
        </div>

        <div className="conic-visualizer" onWheel={handleWheel}>
          <button
            type="button"
            className={`btn-toggle-play conic-play-floating ${isPlaying ? 'playing' : ''}`}
            onClick={() => setIsPlaying(!isPlaying)}
          >
            {isPlaying ? 'Tạm dừng M' : 'Di chuyển M'}
          </button>
          
          <svg 
            ref={svgRef}
            width="100%" 
            height="100%" 
            style={{ background: palette.canvasBg, display: 'block' }}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            {renderGridAndAxes()}
            {content.svg}
          </svg>
        </div>
      </div>
    </div>
  );
};

export default ConicSections;
