import React, { useState, useEffect } from 'react';
import { ZoomIn, ZoomOut, Download, X, RotateCcw } from 'lucide-react';

const InfographicLightboxInner = ({ infographic, onClose }) => {
  const [zoomPercent, setZoomPercent] = useState(100);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div className="lp-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="lp-lightbox-box" onClick={(e) => e.stopPropagation()}>
        <div className="lp-lightbox-toolbar">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
            <strong style={{ fontSize: '0.95rem' }}>{infographic.title}</strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--lp-text-muted)' }}>
              Bản thiết kế Infographic gốc — Kéo cuộn để xem chi tiết
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="lp-icon-btn"
              onClick={() => setZoomPercent((z) => Math.max(70, z - 25))}
              title="Thu nhỏ"
            >
              <ZoomOut size={16} />
            </button>
            <span style={{ fontSize: '12px', fontWeight: 600, minWidth: '44px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
              {zoomPercent}%
            </span>
            <button
              type="button"
              className="lp-icon-btn"
              onClick={() => setZoomPercent((z) => Math.min(200, z + 25))}
              title="Phóng to"
            >
              <ZoomIn size={16} />
            </button>
            <button
              type="button"
              className="lp-icon-btn"
              onClick={() => setZoomPercent(100)}
              title="Đặt lại kích thước"
            >
              <RotateCcw size={15} />
            </button>
            <a
              href={infographic.src}
              download={infographic.downloadName || 'infographic-toan-thay-chuc.webp'}
              className="lp-btn-emerald"
              style={{ textDecoration: 'none', padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
            >
              <Download size={15} />
              <span>Tải ảnh</span>
            </a>
            <button type="button" className="lp-icon-btn" onClick={onClose} title="Đóng (Esc)">
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="lp-lightbox-canvas">
          <img
            src={infographic.src}
            alt={infographic.title}
            style={{ width: `${zoomPercent}%`, maxWidth: 'none' }}
          />
        </div>
      </div>
    </div>
  );
};

const InfographicLightbox = ({ infographic, onClose }) => {
  if (!infographic) return null;
  return <InfographicLightboxInner key={infographic.src} infographic={infographic} onClose={onClose} />;
};

export default InfographicLightbox;
