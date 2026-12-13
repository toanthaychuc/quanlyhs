import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { normalizeLatexString, extractBalancedGroupAt } from '../utils/latexUtils';
import { renderLatexInlineNodes, KATEX_MACROS } from '../utils/latexRenderer';
import { parseTikzToSvgData, getSmoothSvgPath } from '../utils/tikzParser';
import { getTikzHash, compileSingleTikzAsset, isLocalCompilerAvailable } from '../utils/tikzCacheUtils';
import {
  fetchTikzAssetFromCdn,
  getInMemoryTikzAsset,
  normalizeRenderAsset,
  uploadTikzAssetToCdn,
} from '../services/tikzAssetService';
import { useRole } from '../context/RoleContext';

// ErrorBoundary cục bộ cho TikZ: Tránh làm sập toàn bộ ứng dụng khi 1 hình TikZ bị lỗi
class TikzErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err) {
    console.warn("TikZ render error caught by TikzErrorBoundary:", err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <span style={{ display: 'inline-block', padding: '4px 8px', borderRadius: '4px', background: '#fef2f2', color: '#b91c1c', fontSize: '0.85rem' }}>
          ⚠️ Lỗi hiển thị hình TikZ
        </span>
      );
    }
    return this.props.children;
  }
}

// Component hiển thị hình vẽ TikZ & Đồ thị hàm số chuẩn xác 100% bằng Vector SVG / PNG CDN siêu nhẹ
const TikzDiagramViewer = ({ tikzCode, initialSvg = null }) => {
  const { isTeacher } = useRole();
  const tikzHash = React.useMemo(() => getTikzHash(tikzCode), [tikzCode]);
  const normalizedInitial = React.useMemo(() => normalizeRenderAsset(initialSvg), [initialSvg]);
  const [svgData, setSvgData] = React.useState(null);

  // Phân tích dữ liệu SVG Canvas fallback (chỉ dùng khi chưa có trên CDN và không có backend)
  React.useEffect(() => {
    if (normalizedInitial) return;
    if (tikzCode) {
      try {
        const data = parseTikzToSvgData(tikzCode);
        setSvgData(data);
      } catch (err) {
        console.warn("Parse TikZ error:", err);
      }
    }
  }, [tikzCode, normalizedInitial]);

  // Tính toán vẽ SVG Canvas fallback trực tiếp
  const renderFallbackSvg = () => {
    if (!svgData) return null;
    const { lines = [], curves = [], circles = [], labels = [], polygons = [] } = svgData;

    const allPoints = [];
    lines.forEach(l => {
      if (l && l.from && typeof l.from.x === 'number' && typeof l.from.y === 'number') allPoints.push(l.from);
      if (l && l.to && typeof l.to.x === 'number' && typeof l.to.y === 'number') allPoints.push(l.to);
    });
    curves.forEach(pts => {
      if (Array.isArray(pts)) {
        pts.forEach(p => {
          if (p && typeof p.x === 'number' && typeof p.y === 'number') allPoints.push(p);
        });
      }
    });
    circles.forEach(c => {
      if (c && typeof c.cx === 'number' && typeof c.cy === 'number') allPoints.push({ x: c.cx, y: c.cy });
    });
    labels.forEach(lb => {
      if (lb && typeof lb.x === 'number' && typeof lb.y === 'number') allPoints.push({ x: lb.x, y: lb.y });
    });

    const hasValidPoints = allPoints.length >= 2;
    let minX = 0, maxX = 1, minY = 0, maxY = 1;

    if (hasValidPoints) {
      minX = Math.min(...allPoints.map(p => p.x));
      maxX = Math.max(...allPoints.map(p => p.x));
      minY = Math.min(...allPoints.map(p => p.y));
      maxY = Math.max(...allPoints.map(p => p.y));
    }

    const rangeX = Math.max(maxX - minX, 0.001);
    const rangeY = Math.max(maxY - minY, 0.001);
    const isStraightLine = rangeY < 0.001;

    const hasCurves = curves.length > 0;
    const padding = 42;
    const targetWidth = hasCurves ? 420 : 320;
    const targetHeight = hasCurves ? 280 : 220;

    const scaleX = isStraightLine ? 1 : (targetWidth - 2 * padding) / rangeX;
    const scaleY = isStraightLine ? 1 : (targetHeight - 2 * padding) / rangeY;
    const scale = isStraightLine ? 1 : Math.min(scaleX, scaleY, 52);

    const drawWidth = isStraightLine ? 300 : rangeX * scale;
    const drawHeight = isStraightLine ? 0 : rangeY * scale;

    const svgWidth = isStraightLine ? 320 : Math.max(drawWidth + 2 * padding, 260);
    const svgHeight = isStraightLine ? 80 : Math.max(drawHeight + 2 * padding, 200);

    const offsetX = isStraightLine ? padding : (svgWidth - drawWidth) / 2;
    const offsetY = isStraightLine ? svgHeight / 2 : (svgHeight - drawHeight) / 2;

    const toScreenX = (x) => {
      if (typeof x !== 'number' || isNaN(x)) return svgWidth / 2;
      if (isStraightLine) return padding + ((x - minX) / rangeX) * (svgWidth - 2 * padding);
      return offsetX + (x - minX) * scale;
    };

    const toScreenY = (y) => {
      if (typeof y !== 'number' || isNaN(y)) return svgHeight / 2;
      if (isStraightLine) return svgHeight / 2 - 2;
      return (svgHeight - offsetY) - (y - minY) * scale;
    };

    if (!hasValidPoints) return null;

    return (
      <svg className="custom-fallback-svg" viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: svgWidth, height: svgHeight, maxWidth: '100%', opacity: 0.4 }}>
        <defs>
          <marker id="tikz-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 2 L 8 5 L 0 8 z" fill="#0f172a" />
          </marker>
        </defs>

        <rect width={svgWidth} height={svgHeight} rx="8" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />

        {polygons && polygons.map((poly, pIdx) => (
          <polygon key={`poly-${pIdx}`} points={poly.map(pt => `${toScreenX(pt?.x)},${toScreenY(pt?.y)}`).join(' ')} fill="rgba(59, 130, 246, 0.05)" />
        ))}

        {lines.map((l, idx) => (
          <line
            key={`l-${idx}`}
            x1={toScreenX(l.from.x)}
            y1={toScreenY(l.from.y)}
            x2={toScreenX(l.to.x)}
            y2={toScreenY(l.to.y)}
            stroke="#0f172a"
            strokeWidth={l.dashed ? '1.2' : '1.5'}
            strokeLinecap="round"
            strokeDasharray={l.dashed ? '3,3' : undefined}
            markerEnd={l.hasArrow ? 'url(#tikz-arr)' : undefined}
          />
        ))}

        {curves.map((curvePts, cIdx) => (
          <path key={`cv-${cIdx}`} d={getSmoothSvgPath(curvePts, toScreenX, toScreenY)} stroke="#2563eb" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        ))}

        {circles.map((c, idx) => (
          <circle key={`c-${idx}`} cx={toScreenX(c.cx)} cy={toScreenY(c.cy)} r="2.5" fill="#0f172a" stroke="#ffffff" strokeWidth="1" />
        ))}

        {labels.map((lb, idx) => {
          const sx = toScreenX(lb.x);
          const sy = toScreenY(lb.y);
          let ox = 0, oy = 0;
          const t = lb.text.trim();
          if (t === 'O' || t === '0') { ox = -10; oy = 14; }
          else if (t === 'x') { ox = 0; oy = 18; }
          else if (t === 'y') { ox = -18; oy = 0; }
          else {
            const rad = ((lb.angle !== undefined ? lb.angle : -90) * Math.PI) / 180;
            ox = 15 * Math.cos(rad);
            oy = -15 * Math.sin(rad);
          }

          let katexHtml = t;
          try {
            const mathExpr = t.startsWith('$') ? t.slice(1, -1) : t;
            katexHtml = katex.renderToString(mathExpr, { throwOnError: false, displayMode: false, macros: KATEX_MACROS });
          } catch {
            katexHtml = t;
          }

          return (
            <foreignObject key={`lbl-${idx}`} x={sx + ox - 20} y={sy + oy - 12} width="40" height="24" style={{ overflow: 'visible', pointerEvents: 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', fontSize: '13px', color: '#0f172a', fontFamily: 'KaTeX_Main, serif' }} dangerouslySetInnerHTML={{ __html: katexHtml }} />
            </foreignObject>
          );
        })}
      </svg>
    );
  };

  const containerRef = React.useRef(null);
  const [renderAsset, setRenderAsset] = React.useState(() => normalizedInitial || getInMemoryTikzAsset(tikzHash));
  const [loading, setLoading] = React.useState(() => Boolean(tikzCode && !normalizedInitial && !getInMemoryTikzAsset(tikzHash)));
  const [errorMsg, setErrorMsg] = React.useState('');
  const [useFallback, setUseFallback] = React.useState(false);
  const [retryTick, setRetryTick] = React.useState(0);
  const [showLightbox, setShowLightbox] = React.useState(false);
  const [zoomScale, setZoomScale] = React.useState(1);
  const lightboxSvgRef = React.useRef(null);

  // Sync SVG/PNG vào lightbox khi mở hoặc thay đổi zoom
  React.useEffect(() => {
    if (showLightbox && lightboxSvgRef.current) {
      if (useFallback) {
        const displayedSvg = containerRef.current?.querySelector('svg');
        if (displayedSvg) {
          lightboxSvgRef.current.innerHTML = displayedSvg.outerHTML;
        }
      } else if (renderAsset?.format === 'png') {
        lightboxSvgRef.current.innerHTML = '';
        const img = document.createElement('img');
        img.src = renderAsset.value;
        img.alt = 'Hình TikZ phóng to';
        lightboxSvgRef.current.appendChild(img);
      } else if (renderAsset?.format === 'svg') {
        lightboxSvgRef.current.innerHTML = renderAsset.value;
      } else if (containerRef.current) {
        lightboxSvgRef.current.innerHTML = containerRef.current.innerHTML;
      }

      const mediaEl = lightboxSvgRef.current.querySelector('svg, img');
      if (mediaEl) {
        mediaEl.style.width = 'auto';
        mediaEl.style.height = 'auto';
        mediaEl.style.minWidth = mediaEl.tagName === 'IMG' ? '480px' : '650px';
        mediaEl.style.maxWidth = '100%';
        mediaEl.style.transition = 'transform 0.15s ease-out';
        mediaEl.style.transform = `scale(${zoomScale})`;
        mediaEl.style.transformOrigin = 'top center';
        mediaEl.style.display = 'block';
      }
    }
  }, [showLightbox, zoomScale, useFallback, renderAsset]);

  // Đóng bằng phím Escape, phím +/- để zoom
  React.useEffect(() => {
    if (!showLightbox) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setShowLightbox(false);
      if (e.key === '+' || e.key === '=') setZoomScale(s => Math.min(s + 0.25, 4));
      if (e.key === '-' || e.key === '_') setZoomScale(s => Math.max(s - 0.25, 0.5));
      if (e.key === '0') setZoomScale(1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showLightbox]);

  // Nạp theo tầng ưu tiên: initialSvg (cũ) -> Browser Cache API & Supabase CDN -> Chỉ biên dịch backend ở phía Giáo viên
  React.useEffect(() => {
    if (normalizedInitial) {
      setRenderAsset(normalizedInitial);
      setLoading(false);
      setErrorMsg('');
      setUseFallback(false);
      return;
    }

    if (!tikzCode) return;

    const memHit = getInMemoryTikzAsset(tikzHash);
    if (memHit) {
      setRenderAsset(memHit);
      setLoading(false);
      setErrorMsg('');
      setUseFallback(false);
      return;
    }

    let cancelled = false;
    let debounceTimer = null;

    const loadAsset = async () => {
      setLoading(true);
      setErrorMsg('');
      setUseFallback(false);

      // 1. Thử tải từ Browser Cache API hoặc Supabase Storage CDN (~30-80ms, không đánh thức Render)
      const cdnHit = await fetchTikzAssetFromCdn(tikzHash);
      if (cancelled) return;
      if (cdnHit) {
        setRenderAsset(cdnHit);
        setLoading(false);
        return;
      }

      // 2. Học sinh: không bao giờ đánh thức Render Free, nhưng vẫn tận dụng localhost:3001 nếu đang chạy local
      let compilerApiOverride = '';
      if (!isTeacher) {
        const localUp = await isLocalCompilerAvailable();
        if (cancelled) return;
        if (!localUp) {
          setRenderAsset(null);
          setUseFallback(true);
          setLoading(false);
          return;
        }
        compilerApiOverride = 'http://localhost:3001';
      }

      // 3. Biên dịch qua pdflatex (ưu tiên localhost:3001) & đẩy thẳng lên CDN
      debounceTimer = setTimeout(async () => {
        if (cancelled) return;
        try {
          const storedPreamble = localStorage.getItem('app_teacher_latex_preamble');
          const compiled = await compileSingleTikzAsset(tikzCode, storedPreamble || undefined, compilerApiOverride);
          if (cancelled) return;
          const normalized = normalizeRenderAsset(compiled);
          if (!normalized) throw new Error('Empty render output');

          setRenderAsset(normalized);
          setUseFallback(false);
          setErrorMsg('');
          uploadTikzAssetToCdn(tikzHash, compiled).catch(() => {});
        } catch (err) {
          if (cancelled) return;
          console.warn('TikZ compile error:', err?.message);
          setRenderAsset(null);
          if (isTeacher) {
            const msg = String(err?.message || '');
            setErrorMsg(
              /failed to fetch|networkerror|load failed/i.test(msg)
                ? 'Chưa kết nối được máy chủ biên dịch LaTeX (cổng 3001).'
                : `Lỗi biên dịch TikZ: ${msg}`
            );
            setUseFallback(false);
          } else {
            setUseFallback(true);
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      }, 300);
    };

    loadAsset();

    return () => {
      cancelled = true;
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [tikzCode, tikzHash, normalizedInitial, isTeacher, retryTick]);

  const hasSvg = Boolean(renderAsset) || (!loading && useFallback && Boolean(svgData));

  const handleZoomIn = (e) => {
    e.stopPropagation();
    setZoomScale(s => Math.min(Math.round((s + 0.25) * 100) / 100, 4));
  };

  const handleZoomOut = (e) => {
    e.stopPropagation();
    setZoomScale(s => Math.max(Math.round((s - 0.25) * 100) / 100, 0.5));
  };

  const handleResetZoom = (e) => {
    e.stopPropagation();
    setZoomScale(1);
  };

  if (!tikzCode) return null;

  return (
    <>
      <div className="tikz-diagram-container" style={{ margin: '0.35rem', display: 'inline-flex', verticalAlign: 'middle', maxWidth: '100%', justifyContent: 'center' }}>
        <div
          className="tikz-render-output-box"
          onClick={() => {
            if (hasSvg) {
              setZoomScale(1);
              setShowLightbox(true);
            }
          }}
          style={{
            background: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '1rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            display: 'inline-flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '120px',
            minWidth: '200px',
            maxWidth: '100%',
            overflowX: 'auto',
            position: 'relative',
            cursor: hasSvg ? 'zoom-in' : 'default',
            transition: 'box-shadow 0.2s, transform 0.15s',
          }}
          onMouseEnter={e => { if (hasSvg) { e.currentTarget.style.boxShadow = '0 4px 20px rgba(99,102,241,0.18)'; e.currentTarget.style.transform = 'scale(1.01)'; } }}
          onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; e.currentTarget.style.transform = 'scale(1)'; }}
          title={hasSvg ? 'Nhấn để phóng to hình vẽ' : ''}
        >
          {loading && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.8)', zIndex: 20 }}>
              <span style={{ fontSize: '0.85rem', color: '#4f46e5', fontWeight: 600 }}>Đang biên dịch pdflatex...</span>
            </div>
          )}

          {errorMsg && !useFallback && (
            <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.75rem 1rem', background: 'rgba(254, 226, 226, 0.85)', borderRadius: '8px', zIndex: 20 }}>
              <span style={{ fontSize: '0.8rem', color: '#b91c1c', textAlign: 'center', fontWeight: 500 }}>{errorMsg}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setErrorMsg('');
                  setRetryTick(t => t + 1);
                }}
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: '#ffffff',
                  background: '#dc2626',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '4px 10px',
                  cursor: 'pointer',
                }}
              >
                Thử biên dịch lại
              </button>
            </div>
          )}

          {/* Icon zoom gợi ý */}
          {hasSvg && (
            <div style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(99,102,241,0.1)', borderRadius: '6px', padding: '3px 6px', fontSize: '0.7rem', color: '#4f46e5', fontWeight: 600, pointerEvents: 'none', opacity: 0.7 }}>
              🔍 Phóng to
            </div>
          )}

          {renderAsset?.format === 'png' ? (
            <div
              ref={containerRef}
              className="tikzjax-wrapper"
              style={{ position: 'relative', display: 'flex', justifyContent: 'center', width: '100%', overflow: 'visible', opacity: loading ? 0.3 : 1 }}
            >
              <img
                src={renderAsset.value}
                alt="Hình vẽ TikZ"
                style={{ maxWidth: '100%', height: 'auto', display: 'block', borderRadius: '6px' }}
              />
            </div>
          ) : renderAsset?.format === 'svg' ? (
            <div
              ref={containerRef}
              className="tikzjax-wrapper"
              dangerouslySetInnerHTML={{ __html: renderAsset.value }}
              style={{ position: 'relative', display: 'flex', justifyContent: 'center', width: '100%', overflow: 'visible', opacity: loading ? 0.3 : 1 }}
            />
          ) : useFallback && !errorMsg ? (
            <div
              ref={containerRef}
              className="tikzjax-wrapper"
              style={{ position: 'relative', display: 'flex', justifyContent: 'center', width: '100%', overflow: 'visible', opacity: loading ? 0.3 : 1 }}
            >
              {renderFallbackSvg()}
            </div>
          ) : null}
        </div>
      </div>

      {/* Lightbox popup phóng to có bộ điều khiển zoom */}
      {showLightbox && (
        <div
          onClick={() => setShowLightbox(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 99999,
            background: 'rgba(15, 23, 42, 0.85)',
            backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            animation: 'fadeIn 0.18s ease',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            onWheel={(e) => {
              if (e.deltaY < 0) handleZoomIn(e);
              else handleZoomOut(e);
            }}
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '1.25rem 1.5rem',
              boxShadow: '0 25px 80px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '92vw',
              maxWidth: '1200px',
              height: '88vh',
              maxHeight: '920px',
              overflow: 'hidden',
              position: 'relative',
              animation: 'scaleIn 0.18s ease',
            }}
          >
            {/* Header thanh công cụ lightbox */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: '100%', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
              {/* Nhóm nút điều khiển Zoom (+ / - / Reset / Đóng) */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', background: '#f1f5f9', borderRadius: '8px', padding: '2px', border: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    disabled={zoomScale <= 0.5}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      borderRadius: '6px',
                      width: '28px',
                      height: '28px',
                      fontSize: '1rem',
                      fontWeight: 700,
                      color: zoomScale <= 0.5 ? '#cbd5e1' : '#334155',
                      cursor: zoomScale <= 0.5 ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'background 0.15s'
                    }}
                    onMouseEnter={e => { if (zoomScale > 0.5) e.currentTarget.style.background = '#e2e8f0'; }}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    title="Thu nhỏ (-)"
                  >
                    −
                  </button>

                  <button
                    type="button"
                    onClick={handleResetZoom}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: '0 8px',
                      height: '28px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: '#4f46e5',
                      cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                    title="Đặt lại kích thước (0)"
                  >
                    {Math.round(zoomScale * 100)}%
                  </button>

                  <button
                    type="button"
                    onClick={handleZoomIn}
                    disabled={zoomScale >= 4}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      borderRadius: '6px',
                      width: '28px',
                      height: '28px',
                      fontSize: '1rem',
                      fontWeight: 700,
                      color: zoomScale >= 4 ? '#cbd5e1' : '#334155',
                      cursor: zoomScale >= 4 ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'background 0.15s'
                    }}
                    onMouseEnter={e => { if (zoomScale < 4) e.currentTarget.style.background = '#e2e8f0'; }}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    title="Phóng to (+)"
                  >
                    +
                  </button>
                </div>

                {/* Nút đóng */}
                <button
                  type="button"
                  onClick={() => setShowLightbox(false)}
                  style={{
                    background: 'rgba(100,116,139,0.12)',
                    border: 'none',
                    borderRadius: '8px',
                    width: '32px',
                    height: '32px',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    color: '#475569',
                    fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    marginLeft: '0.4rem',
                    transition: 'background 0.15s, color 0.15s'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.15)'; e.currentTarget.style.color = '#dc2626'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(100,116,139,0.12)'; e.currentTarget.style.color = '#475569'; }}
                  title="Đóng (Esc)"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Vùng hiển thị SVG có hỗ trợ cuộn đầy đủ cả trên lẫn dưới khi zoom to */}
            <div
              style={{
                width: '100%',
                flex: 1,
                overflow: 'auto',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'flex-start',
                padding: '1.5rem 1rem 3rem 1rem'
              }}
            >
              <div
                ref={lightboxSvgRef}
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'flex-start',
                  overflow: 'visible',
                  transition: 'all 0.15s ease-out'
                }}
              />
            </div>
          </div>

          <style>{`
            @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
            @keyframes scaleIn { from { transform: scale(0.92); opacity: 0 } to { transform: scale(1); opacity: 1 } }
          `}</style>
        </div>
      )}
    </>
  );
};




const TabularViewer = ({ code, cachedSvgs = null }) => {
  if (!code) return null;

  let safeCode = code
    .replace(/\\cline\s*\{[^}]*\}/g, '')
    .replace(/\\cmidrule(?:\([^)]*\))?(?:\[[^\]]*\])?\s*\{[^}]*\}/g, '')
    .replace(/\\(?:toprule|midrule|bottomrule|addlinespace)(?:\[[^\]]*\])?/g, '')
    .replace(/\\(?:rowcolor|cellcolor|columncolor)(?:\[[^\]]*\])?\s*(?:\[[^\]]*\])?\s*\{[^}]*\}/g, '')
    .replace(/\\arraybackslash\b/g, '')
    .replace(/\\(?:endfirsthead|endhead|endfoot|endlastfoot)\b/g, '');

  const unwrapMacro = (macroName, numSkipArgs = 0) => {
    const token = `\\${macroName}`;
    let currentIndex = 0;
    while ((currentIndex = safeCode.indexOf(token, currentIndex)) !== -1) {
      const nextCh = safeCode[currentIndex + token.length];
      if (nextCh && /[a-zA-Z]/.test(nextCh)) {
        currentIndex += token.length;
        continue;
      }
      let pos = currentIndex + token.length;
      while (pos < safeCode.length && /\s/.test(safeCode[pos])) pos++;
      while (pos < safeCode.length && safeCode[pos] === '[') {
        const opt = extractBalancedGroupAt(safeCode, pos, '[', ']');
        if (opt) pos = opt.endPos;
        else break;
      }
      let valid = true;
      for (let a = 0; a < numSkipArgs; a++) {
        const skipGrp = extractBalancedGroupAt(safeCode, pos, '{', '}');
        if (!skipGrp) { valid = false; break; }
        pos = skipGrp.endPos;
      }
      if (!valid) { currentIndex += token.length; continue; }
      const contentGrp = extractBalancedGroupAt(safeCode, pos, '{', '}');
      if (contentGrp) {
        const before = safeCode.substring(0, currentIndex);
        const inner = contentGrp.content.replace(/\\\\/g, '\\newline ');
        const after = safeCode.substring(contentGrp.endPos);
        safeCode = before + inner + after;
        currentIndex = before.length + inner.length;
      } else {
        currentIndex += token.length;
      }
    }
  };

  unwrapMacro('makecell', 0);
  unwrapMacro('thead', 0);
  unwrapMacro('multirow', 2);

  // Unwrap inner tabulars used for multi-line cells (like \begin{tabular}{c} ... \\ ... \end{tabular})
  safeCode = safeCode.replace(/\\begin\{tabular\*?\}\s*(?:\[[^\]]*\])?\s*\{[^{}]*\}\s*([\s\S]*?)\\end\{tabular\*?\}/gi, (match, inner) => {
    return inner.replace(/\\\\/g, '\\newline ');
  });

  const isEscaped = (str, idx) => {
    let slashes = 0;
    for (let k = idx - 1; k >= 0 && str[k] === '\\'; k--) slashes++;
    return slashes % 2 === 1;
  };

  const splitTableRows = (source) => {
    const rows = [];
    let currentRow = '';
    let i = 0;
    let braceDepth = 0;
    let envDepth = 0;
    let inTikz = false;

    while (i < source.length) {
      if (source.startsWith('__BEGIN_TIKZ__', i)) {
        inTikz = true;
        currentRow += '__BEGIN_TIKZ__';
        i += '__BEGIN_TIKZ__'.length;
        continue;
      }
      if (source.startsWith('__END_TIKZ__', i)) {
        inTikz = false;
        currentRow += '__END_TIKZ__';
        i += '__END_TIKZ__'.length;
        continue;
      }
      if (!inTikz) {
        if (source.startsWith('\\begin{', i)) {
          envDepth++;
        } else if (source.startsWith('\\end{', i) && envDepth > 0) {
          envDepth--;
        }
        if (source[i] === '{' && !isEscaped(source, i)) braceDepth++;
        else if (source[i] === '}' && !isEscaped(source, i)) { if (braceDepth > 0) braceDepth--; }
        else if (braceDepth === 0 && envDepth === 0 && source.startsWith('\\\\', i) && !isEscaped(source, i)) {
          rows.push(currentRow.trim());
          currentRow = '';
          i += 2;
          if (source[i] === '[') {
            const opt = extractBalancedGroupAt(source, i, '[', ']');
            if (opt) i = opt.endPos;
          }
          continue;
        }
      }
      currentRow += source[i];
      i++;
    }
    if (currentRow.trim()) {
      rows.push(currentRow.trim());
    }
    return rows;
  };

  const splitTableCells = (rowStr) => {
    const cells = [];
    let currentCell = '';
    let i = 0;
    let braceDepth = 0;
    let inTikz = false;

    while (i < rowStr.length) {
      if (rowStr.startsWith('__BEGIN_TIKZ__', i)) {
        inTikz = true;
        currentCell += '__BEGIN_TIKZ__';
        i += '__BEGIN_TIKZ__'.length;
        continue;
      }
      if (rowStr.startsWith('__END_TIKZ__', i)) {
        inTikz = false;
        currentCell += '__END_TIKZ__';
        i += '__END_TIKZ__'.length;
        continue;
      }
      if (!inTikz) {
        if (rowStr[i] === '{' && !isEscaped(rowStr, i)) braceDepth++;
        else if (rowStr[i] === '}' && !isEscaped(rowStr, i)) { if (braceDepth > 0) braceDepth--; }
        else if (braceDepth === 0 && rowStr[i] === '&' && !isEscaped(rowStr, i)) {
          cells.push(currentCell.trim());
          currentCell = '';
          i++;
          continue;
        }
      }
      currentCell += rowStr[i];
      i++;
    }
    cells.push(currentCell.trim());
    return cells;
  };

  const parseMulticolumnCell = (cellText) => {
    const trimmed = cellText.trim();
    if (!trimmed.startsWith('\\multicolumn')) return null;
    const afterCmd = trimmed.slice('\\multicolumn'.length);
    const colsGrp = extractBalancedGroupAt(afterCmd, 0, '{', '}');
    if (!colsGrp) return null;
    const alignGrp = extractBalancedGroupAt(afterCmd, colsGrp.endPos, '{', '}');
    if (!alignGrp) return null;
    const bodyGrp = extractBalancedGroupAt(afterCmd, alignGrp.endPos, '{', '}');
    if (!bodyGrp) return null;
    if (afterCmd.slice(bodyGrp.endPos).trim() !== '') return null;
    const colSpan = parseInt(colsGrp.content.trim(), 10);
    return Number.isFinite(colSpan) && colSpan > 0 ? { colSpan, content: bodyGrp.content } : null;
  };

  const rows = splitTableRows(safeCode).map(r => r.trim()).filter(Boolean);
  return (
    <div style={{ overflowX: 'auto', margin: '1rem 0' }}>
      <table className="latex-tabular-table" style={{ borderCollapse: 'collapse', margin: '0 auto', fontSize: '0.95em', width: '100%', whiteSpace: 'normal' }}>
        <tbody>
          {rows.map((row, rIdx) => {
            if (row === '\\hline') return null;
            const cleanRow = row.replace(/\\hline/g, '').trim();
            if (!cleanRow) return null;
            const cells = splitTableCells(cleanRow).map(c => c.trim());
            return (
              <tr key={rIdx}>
                {cells.map((cell, cIdx) => {
                  let colSpan = 1;
                  let content = cell.trim();

                  // Unwrap outer braces if the entire cell content is wrapped in {}
                  while (content.startsWith('{') && content.endsWith('}')) {
                    const grp = extractBalancedGroupAt(content, 0, '{', '}');
                    if (grp && grp.endPos === content.length) {
                      content = grp.content.trim();
                    } else {
                      break;
                    }
                  }

                  // Phân tích \multicolumn{cols}{align}{content} bằng balanced group
                  const mcParsed = parseMulticolumnCell(content);
                  if (mcParsed) {
                    colSpan = mcParsed.colSpan;
                    content = mcParsed.content;
                  }

                  return (
                    <td key={cIdx} colSpan={colSpan} style={{ border: '1px solid #cbd5e1', padding: '10px 16px', textAlign: 'center', verticalAlign: 'middle' }}>
                      <RenderMathSegment rawText={content} isNormalized={false} cachedSvgs={cachedSvgs} />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const RenderMathSegment = ({ rawText = '', className = '', isNormalized = false, cachedSvgs = null, style = {} }) => {
  if (!rawText) return null;

  const normalized = isNormalized ? rawText : normalizeLatexString(rawText);

  // Helper to parse nested block environments correctly
  const parseNestedEnvironments = (text) => {
    const envTypes = ['MULTICOLS', 'BOX', 'CHUY', 'LUUY', 'NX', 'TC', 'LIST', 'IMMINI_LEFT', 'IMMINI_RIGHT', 'CENTER', 'TABULAR', 'TIKZ'];
    const segs = [];
    let currentIndex = 0;

    while (currentIndex < text.length) {
      let firstMatch = null;
      let minIndex = Infinity;

      for (const type of envTypes) {
        const beginTag = `__BEGIN_${type}__`;
        const idx = text.indexOf(beginTag, currentIndex);
        if (idx !== -1 && idx < minIndex) {
          minIndex = idx;
          firstMatch = { type, beginTag, idx };
        }
      }

      if (!firstMatch) {
        const textSegment = text.substring(currentIndex);
        if (textSegment.trim() !== '') {
          segs.push({ type: 'content', value: textSegment.trim() });
        }
        break;
      }

      if (minIndex > currentIndex) {
        const textSegment = text.substring(currentIndex, minIndex);
        if (textSegment.trim() !== '') {
          segs.push({ type: 'content', value: textSegment.trim() });
        }
      }

      const beginTag = firstMatch.beginTag;
      const endTag = `__END_${firstMatch.type}__`;

      let depth = 1;
      let searchIndex = minIndex + beginTag.length;
      let endIndex = -1;

      while (searchIndex < text.length) {
        const nextBegin = text.indexOf(beginTag, searchIndex);
        const nextEnd = text.indexOf(endTag, searchIndex);

        if (nextEnd === -1) {
          break;
        }

        if (nextBegin !== -1 && nextBegin < nextEnd) {
          depth++;
          searchIndex = nextBegin + beginTag.length;
        } else {
          depth--;
          if (depth === 0) {
            endIndex = nextEnd;
            break;
          }
          searchIndex = nextEnd + endTag.length;
        }
      }

      if (endIndex !== -1) {
        const innerContent = text.substring(minIndex + beginTag.length, endIndex);
        let segType = firstMatch.type.toLowerCase();
        if (firstMatch.type === 'IMMINI_LEFT' || firstMatch.type === 'IMMINI_RIGHT') {
          segType = 'immini';
        }

        if (segType === 'immini') {
          const parts = innerContent.split('__MID_IMMINI__');
          segs.push({ type: 'immini', isLeftMode: firstMatch.type === 'IMMINI_LEFT', leftPart: parts[0] || '', rightPart: parts[1] || '' });
        } else {
          segs.push({ type: segType, value: innerContent.trim() });
        }
        currentIndex = endIndex + endTag.length;
      } else {
        segs.push({ type: 'content', value: text.substring(minIndex, minIndex + beginTag.length) });
        currentIndex = minIndex + beginTag.length;
      }
    }

    return segs;
  };

  let parsedSegments = [];
  try {
    parsedSegments = parseNestedEnvironments(normalized);
  } catch (err) {
    console.error("Lỗi khi parseNestedEnvironments:", err);
    parsedSegments = [{ type: 'content', value: normalized }];
  }

  // Extract section, subsection and subsubsection AFTER parsing environments
  const headingRegex = /\s*(?:__SECTION__([\s\S]*?)__END_SECTION__|__(SUBSECTION|SUBSUBSECTION)__([^_]+)__([\s\S]*?)__END_\2__)\s*/g;
  let segments = [];
  parsedSegments.forEach(seg => {
    if (seg.type !== 'content') { segments.push(seg); return; }
    let lastIdx = 0;
    let match;
    while ((match = headingRegex.exec(seg.value)) !== null) {
      if (match.index > lastIdx) {
        const textSegment = seg.value.substring(lastIdx, match.index).trim();
        if (textSegment) segments.push({ type: 'content', value: textSegment });
      }
      if (match[1] !== undefined) {
        segments.push({ type: 'section', title: match[1].trim() });
      } else {
        segments.push({ type: match[2].toLowerCase(), number: match[3], title: match[4].trim() });
      }
      lastIdx = match.index + match[0].length;
    }
    if (lastIdx < seg.value.length) {
      const textSegment = seg.value.substring(lastIdx).trim();
      if (textSegment) segments.push({ type: 'content', value: textSegment });
    }
  });

  return (
    <span className={`math-rendered-container ${className}`} style={style}>
      {segments.map((seg, segIdx) => {
        const dataSourceAttr = encodeURIComponent(seg.value || '');
        if (seg.type === 'tikz') {
          const rawCode = (seg.value || '').replace(/__(?:BEGIN|END)_TIKZ__/g, '').trim();
          const hash = getTikzHash(rawCode);
          let precompiledSvg = null;
          if (cachedSvgs) {
            let map = cachedSvgs;
            if (typeof map === 'string') {
              try { map = JSON.parse(map); } catch { map = null; }
            }
            if (map && typeof map === 'object') {
              precompiledSvg = map[hash] || map[rawCode] || map[seg.value] || null;
            }
          }
          return (
            <span
              key={segIdx}
              data-source={dataSourceAttr}
              className="math-source-block"
              style={{ display: 'inline-flex', verticalAlign: 'middle', margin: '0.25rem', maxWidth: '100%', justifyContent: 'center' }}
            >
              <TikzErrorBoundary>
                <TikzDiagramViewer tikzCode={rawCode} initialSvg={precompiledSvg} />
              </TikzErrorBoundary>
            </span>
          );
        }
        if (seg.type === 'tabular') {
          return <div key={segIdx} data-source={dataSourceAttr} className="math-source-block" style={{ width: '100%', overflowX: 'auto' }}><TabularViewer code={seg.value} cachedSvgs={cachedSvgs} /></div>;
        }
        if (seg.type === 'section') {
          return (
            <div key={segIdx} data-source={dataSourceAttr} className="latex-section math-source-block" style={{ margin: '1.5rem 0 0.85rem', padding: '0.65rem 1rem', backgroundColor: 'var(--sub-heading-bg)', borderLeft: '5px solid var(--primary-color)', borderRadius: '6px', fontWeight: 800, color: 'var(--sub-heading-color)', fontSize: '1.15em' }}>
              <RenderMathSegment rawText={seg.title} isNormalized={true} cachedSvgs={cachedSvgs} />
            </div>
          );
        }
        if (seg.type === 'subsection') {
          return (
            <div key={segIdx} data-source={dataSourceAttr} className="latex-subsection math-source-block" style={{ margin: '1.5rem 0 0.75rem', padding: '0.6rem 0.85rem', backgroundColor: 'var(--sub-heading-bg)', borderLeft: '4px solid var(--primary-color)', borderRadius: '4px', fontWeight: 700, color: 'var(--sub-heading-color)', fontSize: '1.1em' }}>
              {seg.number}. <RenderMathSegment rawText={seg.title} isNormalized={true} cachedSvgs={cachedSvgs} />
            </div>
          );
        }
        if (seg.type === 'subsubsection') {
          return (
            <div key={segIdx} data-source={dataSourceAttr} className="latex-subsubsection math-source-block" style={{ margin: '1rem 0 0.5rem', padding: '0.5rem 0.75rem', backgroundColor: 'var(--sub-heading-bg)', borderLeft: '4px solid var(--primary-color)', borderRadius: '4px', fontWeight: 700, color: 'var(--sub-heading-color)' }}>
              {seg.number}. <RenderMathSegment rawText={seg.title} isNormalized={true} cachedSvgs={cachedSvgs} />
            </div>
          );
        }
        if (seg.type === 'multicols') {
          return (
            <div key={segIdx} data-source={dataSourceAttr} className="latex-multicols math-source-block" style={{ columnCount: 2, columnGap: '2rem' }}>
              <RenderMathSegment rawText={seg.value} isNormalized={true} cachedSvgs={cachedSvgs} />
            </div>
          );
        }
        if (seg.type === 'box') {
          return (
            <div key={segIdx} data-source={dataSourceAttr} className="latex-framed-box math-source-block" style={{ border: '2px solid var(--primary-color)', padding: '0.75rem 1rem', borderRadius: '8px', margin: '0.75rem 0', backgroundColor: 'rgba(99, 102, 241, 0.03)', breakInside: 'avoid' }}>
              <RenderMathSegment rawText={seg.value} isNormalized={true} cachedSvgs={cachedSvgs} />
            </div>
          );
        }
        if (seg.type === 'luuy') {
          return (
            <div key={segIdx} data-source={dataSourceAttr} className="latex-luuy-box math-source-block" style={{ borderLeft: '4px solid #f59e0b', padding: '0.75rem 1rem', margin: '0.75rem 0', backgroundColor: 'var(--chuy-bg, rgba(245, 158, 11, 0.1))', borderRadius: '0 8px 8px 0' }}>
              <strong style={{ color: 'var(--chuy-title-color, #f59e0b)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '1.1em' }}>📌</span> Lưu ý
              </strong>
              <RenderMathSegment rawText={seg.value} isNormalized={true} cachedSvgs={cachedSvgs} />
            </div>
          );
        }
        if (seg.type === 'chuy') {
          return (
            <div key={segIdx} data-source={dataSourceAttr} className="latex-chuy-box math-source-block" style={{ borderLeft: '4px solid #f59e0b', padding: '0.75rem 1rem', margin: '0.75rem 0', backgroundColor: 'var(--chuy-bg, rgba(245, 158, 11, 0.1))', borderRadius: '0 8px 8px 0' }}>
              <strong style={{ color: 'var(--chuy-title-color, #f59e0b)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '1.1em' }}>💡</span> Chú ý
              </strong>
              <RenderMathSegment rawText={seg.value} isNormalized={true} cachedSvgs={cachedSvgs} />
            </div>
          );
        }
        if (seg.type === 'nx') {
          return (
            <div key={segIdx} data-source={dataSourceAttr} className="latex-nx-box math-source-block" style={{ borderLeft: '4px solid #3b82f6', padding: '0.75rem 1rem', margin: '0.75rem 0', backgroundColor: 'var(--nx-bg, rgba(59, 130, 246, 0.1))', borderRadius: '0 8px 8px 0' }}>
              <strong style={{ color: 'var(--nx-title-color, #3b82f6)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '1.1em' }}>💬</span> Nhận xét
              </strong>
              <RenderMathSegment rawText={seg.value} isNormalized={true} cachedSvgs={cachedSvgs} />
            </div>
          );
        }
        if (seg.type === 'tc') {
          return (
            <div key={segIdx} data-source={dataSourceAttr} className="latex-tc-box math-source-block" style={{ borderLeft: '4px solid #10b981', padding: '0.75rem 1rem', margin: '0.75rem 0', backgroundColor: 'var(--tc-bg, rgba(16, 185, 129, 0.1))', borderRadius: '0 8px 8px 0' }}>
              <strong style={{ color: 'var(--tc-title-color, #10b981)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '1.1em' }}>✨</span> Tính chất
              </strong>
              <RenderMathSegment rawText={seg.value} isNormalized={true} cachedSvgs={cachedSvgs} />
            </div>
          );
        }
        if (seg.type === 'list') {
          return (
            <div key={segIdx} data-source={dataSourceAttr} className="latex-list math-source-block" style={{ paddingLeft: '2rem', margin: '0.5rem 0' }}>
              <RenderMathSegment rawText={seg.value} isNormalized={true} cachedSvgs={cachedSvgs} />
            </div>
          );
        }
        if (seg.type === 'immini') {
          return (
            <div key={segIdx} className={`immini-side-by-side-container ${seg.isLeftMode ? 'immini-left-mode' : ''} math-source-block`}>
              <div className="immini-text-pane">
                <RenderMathSegment rawText={seg.leftPart} isNormalized={true} cachedSvgs={cachedSvgs} />
              </div>
              <div className="immini-diagram-pane">
                <RenderMathSegment rawText={seg.rightPart} isNormalized={true} cachedSvgs={cachedSvgs} />
              </div>
            </div>
          );
        }
        if (seg.type === 'center') {
          return (
            <div
              key={segIdx}
              data-source={dataSourceAttr}
              className="latex-center math-source-block"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '1.25rem',
                margin: '1.25rem 0',
                width: '100%',
                textAlign: 'center',
              }}
            >
              <RenderMathSegment
                rawText={seg.value}
                isNormalized={true}
                cachedSvgs={cachedSvgs}
                className="latex-center-inner"
                style={{
                  display: 'inline-flex',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '1.25rem',
                  maxWidth: '100%',
                }}
              />
            </div>
          );
        }

        return (
          <span key={segIdx} data-source={encodeURIComponent(seg.value || '')} className="math-inline-segment math-source-block" style={{ whiteSpace: 'pre-wrap' }}>
            {renderLatexInlineNodes(seg.value, `seg-${segIdx}`)}
          </span>
        );
      })}
    </span>
  );
};

const MathView = ({ text = '', className = '', cachedSvgs = null }) => {
  if (!text) return null;

  return <RenderMathSegment rawText={text} className={className} cachedSvgs={cachedSvgs} />;
};

export default React.memo(MathView);

