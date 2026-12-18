import React from 'react';
import { motion } from 'framer-motion';
import { LogIn, ArrowLeft, Sun, Moon } from 'lucide-react';

const LandingNavbar = ({
  slides,
  activeIndex,
  onSelectSlide,
  landingTheme,
  onToggleTheme,
  isRevisitMode,
  onOpenLogin,
  onReturnToApp,
}) => {
  return (
    <header className="lp-navbar">
      <div className="lp-navbar-inner">
        <button
          type="button"
          className="lp-brand-btn"
          onClick={() => onSelectSlide(0)}
          title="Về đầu trang chủ"
        >
          <span className="lp-brand-badge">LC</span>
          <span className="lp-brand-text">
            <span className="lp-brand-title">Toán thầy Chức</span>
            <span className="lp-brand-sub">Kỷ luật mỗi ngày · Làm chủ phòng thi</span>
          </span>
        </button>

        <nav className="lp-nav-links" aria-label="Điều hướng trang chủ">
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                className={`lp-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectSlide(idx)}
              >
                {isActive && (
                  <motion.span
                    layoutId="landing-nav-pill"
                    className="lp-nav-pill"
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}
                {slide.shortLabel}
              </button>
            );
          })}
        </nav>

        <div className="lp-nav-actions">
          <button
            type="button"
            className="lp-icon-btn"
            onClick={onToggleTheme}
            title={landingTheme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            aria-label="Chuyển đổi giao diện Sáng / Tối"
          >
            {landingTheme === 'dark' ? <Sun size={16} strokeWidth={1.6} /> : <Moon size={16} strokeWidth={1.6} />}
          </button>

          {isRevisitMode ? (
            <button type="button" className="lp-nav-cta is-return" onClick={onReturnToApp}>
              <ArrowLeft size={15} strokeWidth={1.75} />
              <span>Quay lại lớp</span>
            </button>
          ) : (
            <button type="button" className="lp-nav-cta" onClick={onOpenLogin}>
              <LogIn size={15} strokeWidth={1.75} />
              <span>Vào lớp</span>
            </button>
          )}
        </div>
      </div>

      {/* Thanh chuyển mục cuộn ngang trên Mobile / Tablet */}
      <div className="lp-mobile-strip" data-horizontal-scroll="true">
        {slides.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            className={`lp-mobile-strip-pill ${idx === activeIndex ? 'active' : ''}`}
            onClick={() => onSelectSlide(idx)}
          >
            {slide.shortLabel}
          </button>
        ))}
      </div>
    </header>
  );
};

export default LandingNavbar;
