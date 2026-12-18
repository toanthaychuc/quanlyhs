import React from 'react';
import { motion } from 'framer-motion';
import { ChevronUp, ChevronDown } from 'lucide-react';

const LandingSlideRail = ({ slides, activeIndex, onSelectSlide, onPrev, onNext }) => {
  const isLast = activeIndex >= slides.length - 1;

  return (
    <aside className="lp-rail" aria-label="Tiến trình xem trang chủ">
      <button
        type="button"
        className="lp-rail-arrow"
        onClick={onPrev}
        disabled={activeIndex <= 0}
        title="Mục trước (↑)"
        aria-label="Mục trước"
      >
        <ChevronUp size={15} />
      </button>

      {slides.map((slide, idx) => {
        const isActive = idx === activeIndex;
        return (
          <button
            key={slide.id}
            type="button"
            className="lp-rail-dot-btn"
            onClick={() => onSelectSlide(idx)}
            aria-label={`Chuyển tới ${slide.shortLabel}`}
          >
            <span className="lp-rail-tooltip">{slide.shortLabel}</span>
            {isActive ? (
              <motion.span
                layoutId="landing-rail-pill"
                className="lp-rail-active-pill"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            ) : (
              <span className="lp-rail-dot" />
            )}
          </button>
        );
      })}

      <button
        type="button"
        className="lp-rail-arrow"
        onClick={onNext}
        disabled={isLast}
        title="Mục tiếp theo (↓)"
        aria-label="Mục tiếp theo"
      >
        <ChevronDown size={15} />
      </button>
    </aside>
  );
};

export default LandingSlideRail;
