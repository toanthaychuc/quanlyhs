import React, { useRef, useState, useEffect, useCallback } from 'react';
import { getStroke } from 'perfect-freehand';
import { Pencil, Eraser, Undo2, Trash2, X } from 'lucide-react';

function getSvgPathFromStroke(stroke) {
  if (!stroke.length) return '';
  const d = stroke.reduce(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length];
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      return acc;
    },
    ['M', ...stroke[0], 'Q']
  );
  d.push('Z');
  return d.join(' ');
}

function getInkColors() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  return isDark
    ? [
        { id: 'ink', label: 'Trắng xanh', hex: '#ccd6f6' },
        { id: 'mint', label: 'Bạc hà', hex: '#3ec6a8' },
        { id: 'amber', label: 'Vàng ấm', hex: '#fbbf24' },
      ]
    : [
        { id: 'ink', label: 'Nâu mực', hex: '#3f2a2b' },
        { id: 'rose', label: 'Hồng đất', hex: '#9d5c63' },
        { id: 'green', label: 'Xanh lá', hex: '#15803d' },
      ];
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function doesStrokeHitPoint(strokePoints, x, y, radius = 16) {
  for (let i = 0; i < strokePoints.length; i++) {
    const [x1, y1] = strokePoints[i];
    if (i === 0 && Math.hypot(x - x1, y - y1) <= radius) return true;
    if (i > 0) {
      const [x0, y0] = strokePoints[i - 1];
      if (distToSegment(x, y, x0, y0, x1, y1) <= radius) return true;
    }
  }
  return false;
}

/**
 * Bảng nháp nhanh (Scratchpad Overlay):
 * - Đè bán trong suốt trực tiếp lên đề bài
 * - Giữ nét vẽ theo từng câu hỏi khi tạm ẩn, xóa khi đổi câu
 * - Làm mượt nét bằng perfect-freehand + Palm Rejection khi dùng bút
 */
export default function ScratchpadOverlay({
  isOpen,
  strokes = [],
  onChangeStrokes,
  onClose,
}) {
  const canvasRef = useRef(null);
  const [tool, setTool] = useState('pen'); // 'pen' | 'eraser'
  const [colors, setColors] = useState(getInkColors);
  const [colorHex, setColorHex] = useState(() => getInkColors()[0].hex);
  const [activePoints, setActivePoints] = useState(null);
  const activePointerTypeRef = useRef(null);

  useEffect(() => {
    const nextColors = getInkColors();
    setColors(nextColors);
    if (!nextColors.some((c) => c.hex === colorHex)) {
      setColorHex(nextColors[0].hex);
    }
  }, [isOpen, colorHex]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const allToRender = activePoints
      ? [...strokes, { points: activePoints, color: colorHex }]
      : strokes;

    for (const item of allToRender) {
      if (!item?.points?.length) continue;
      const outline = getStroke(item.points, {
        size: 4.5,
        thinning: 0.45,
        smoothing: 0.5,
        streamline: 0.5,
      });
      const pathStr = getSvgPathFromStroke(outline);
      if (!pathStr) continue;
      ctx.fillStyle = item.color || colorHex;
      ctx.fill(new Path2D(pathStr));
    }
  }, [strokes, activePoints, colorHex]);

  useEffect(() => {
    if (!isOpen) return;
    redraw();
    const handleResize = () => redraw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen, redraw]);

  if (!isOpen) return null;

  const getLocalPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top, e.pressure || 0.5];
  };

  const handlePointerDown = (e) => {
    // Palm rejection: nếu đã phát hiện bút cảm ứng (pen), bỏ qua chạm lòng bàn tay/ngón tay
    if (e.pointerType === 'pen') {
      activePointerTypeRef.current = 'pen';
    } else if (activePointerTypeRef.current === 'pen' && e.pointerType === 'touch') {
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y, p] = getLocalPos(e);

    if (tool === 'eraser') {
      const remaining = strokes.filter((s) => !doesStrokeHitPoint(s.points, x, y));
      if (remaining.length !== strokes.length) {
        onChangeStrokes(remaining);
      }
      return;
    }

    setActivePoints([[x, y, p]]);
  };

  const handlePointerMove = (e) => {
    if (activePointerTypeRef.current === 'pen' && e.pointerType === 'touch') return;
    const [x, y, p] = getLocalPos(e);

    if (tool === 'eraser') {
      if (e.buttons === 0 && e.pointerType === 'mouse') return;
      const remaining = strokes.filter((s) => !doesStrokeHitPoint(s.points, x, y));
      if (remaining.length !== strokes.length) {
        onChangeStrokes(remaining);
      }
      return;
    }

    if (!activePoints) return;
    setActivePoints((prev) => (prev ? [...prev, [x, y, p]] : null));
  };

  const finishStroke = () => {
    if (!activePoints) return;
    if (activePoints.length > 0) {
      onChangeStrokes([...strokes, { points: activePoints, color: colorHex }]);
    }
    setActivePoints(null);
  };

  return (
    <div className="arena-scratchpad-overlay" role="dialog" aria-label="Bảng nháp nhanh">
      <canvas
        ref={canvasRef}
        className={`arena-scratchpad-canvas ${tool === 'eraser' ? 'is-eraser' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
      />

      <div className="arena-scratchpad-toolbar">
        <button
          type="button"
          className={`arena-sp-btn ${tool === 'pen' ? 'is-active' : ''}`}
          onClick={() => setTool('pen')}
          title="Bút viết"
        >
          <Pencil size={16} />
        </button>

        <div className="arena-sp-colors">
          {colors.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`arena-sp-color-dot ${colorHex === c.hex && tool === 'pen' ? 'is-active' : ''}`}
              style={{ backgroundColor: c.hex }}
              onClick={() => {
                setTool('pen');
                setColorHex(c.hex);
              }}
              title={c.label}
              aria-label={c.label}
            />
          ))}
        </div>

        <button
          type="button"
          className={`arena-sp-btn ${tool === 'eraser' ? 'is-active' : ''}`}
          onClick={() => setTool('eraser')}
          title="Tẩy theo nét"
        >
          <Eraser size={16} />
        </button>

        <button
          type="button"
          className="arena-sp-btn"
          disabled={strokes.length === 0}
          onClick={() => onChangeStrokes(strokes.slice(0, -1))}
          title="Hoàn tác (Undo)"
        >
          <Undo2 size={16} />
        </button>

        <button
          type="button"
          className="arena-sp-btn"
          disabled={strokes.length === 0}
          onClick={() => onChangeStrokes([])}
          title="Xóa sạch"
        >
          <Trash2 size={16} />
        </button>

        <button
          type="button"
          className="arena-sp-btn is-close"
          onClick={onClose}
          title="Ẩn nháp (giữ lại nét vẽ)"
        >
          <X size={16} />
          <span>Ẩn nháp</span>
        </button>
      </div>
    </div>
  );
}
