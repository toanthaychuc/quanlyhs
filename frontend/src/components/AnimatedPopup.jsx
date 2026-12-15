import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';

export const POPUP_OVERLAY_MOTION = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.24, ease: [0.4, 0, 1, 1] },
  },
};

export const POPUP_CARD_MOTION = {
  initial: { opacity: 0, scale: 0.96, y: 12 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 16,
    transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
  },
};

export const POPUP_FULLSCREEN_CARD_MOTION = {
  initial: { opacity: 0, scale: 0.965, y: 20 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.26, ease: [0.16, 1, 0.3, 1] },
  },
  exit: {
    opacity: 0,
    scale: 0.955,
    y: 26,
    transition: { duration: 0.23, ease: [0.4, 0, 1, 1] },
  },
};

export const POPUP_MOBILE_SHEET_MOTION = {
  initial: { opacity: 0, y: 72 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 420, damping: 36, mass: 0.8 },
  },
  exit: {
    opacity: 0,
    y: 72,
    transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
  },
};

const HOLD_TRANSITION = { duration: 0 };

/**
 * AnimatedPopup: Wrapper đồng bộ hiệu ứng đóng/mở mượt cho mọi cửa sổ popup trong ứng dụng.
 * Với chế độ fullscreen (nặng DOM như trình soạn LaTeX/KaTeX), đợi 2 animation frame sau khi
 * dựng DOM ở trạng thái initial (opacity: 0) rồi mới kích hoạt chuyển động GPU để không bị chớp.
 */
export default function AnimatedPopup({
  isOpen,
  onClose,
  overlayClassName = 'modal-overlay',
  overlayStyle,
  containerClassName = 'modal-content',
  containerStyle,
  portal = true,
  stopPropagation = true,
  fullscreen = false,
  overlayProps = {},
  containerProps = {},
  children,
}) {
  const isCompactMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
  const cardMotion = fullscreen
    ? POPUP_FULLSCREEN_CARD_MOTION
    : (isCompactMobile ? POPUP_MOBILE_SHEET_MOTION : POPUP_CARD_MOTION);
  const isOpenRef = React.useRef(isOpen);

  const [prevIsOpen, setPrevIsOpen] = React.useState(isOpen);
  const [readyToAnimate, setReadyToAnimate] = React.useState(() => !fullscreen && isOpen);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setReadyToAnimate(!fullscreen);
    }
  }

  React.useEffect(() => {
    isOpenRef.current = isOpen;
    if (!isOpen || !fullscreen) return;

    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (isOpenRef.current) {
          setReadyToAnimate(true);
        }
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [isOpen, fullscreen]);

  const handleOverlayClick = (e) => {
    if (onClose && e.target === e.currentTarget) {
      onClose(e);
    }
  };

  const handleExitComplete = React.useCallback(() => {
    if (fullscreen && !isOpenRef.current) {
      setReadyToAnimate(false);
    }
  }, [fullscreen]);

  const overlayAnimate = readyToAnimate
    ? POPUP_OVERLAY_MOTION.animate
    : { ...POPUP_OVERLAY_MOTION.initial, transition: HOLD_TRANSITION };

  const cardAnimate = readyToAnimate
    ? cardMotion.animate
    : { ...cardMotion.initial, transition: HOLD_TRANSITION };

  const tree = (
    <AnimatePresence onExitComplete={handleExitComplete}>
      {isOpen && (
        <motion.div
          key="animated-popup-overlay"
          className={overlayClassName}
          style={overlayStyle}
          initial={POPUP_OVERLAY_MOTION.initial}
          animate={overlayAnimate}
          exit={POPUP_OVERLAY_MOTION.exit}
          onClick={handleOverlayClick}
          {...overlayProps}
        >
          <motion.div
            key="animated-popup-card"
            className={containerClassName}
            style={containerStyle}
            initial={cardMotion.initial}
            animate={cardAnimate}
            exit={cardMotion.exit}
            onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
            {...containerProps}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (portal && typeof document !== 'undefined') {
    return createPortal(tree, document.body);
  }
  return tree;
}
