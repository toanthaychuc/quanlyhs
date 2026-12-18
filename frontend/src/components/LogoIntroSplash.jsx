import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import './LogoIntroSplash.css';

const EASE_OUT = [0.22, 1, 0.36, 1];
const BOOT_HOLD_MS = 820;
const REPLAY_HOLD_MS = 1250;
const LEAVE_DURATION_MS = 440;

const LogoIntroSplash = ({ isReplay = false, onRadiate, onFinish }) => {
  const [isLeaving, setIsLeaving] = useState(false);
  const doneRef = useRef(false);
  const finishTimerRef = useRef(null);
  const onRadiateRef = useRef(onRadiate);
  const onFinishRef = useRef(onFinish);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    onRadiateRef.current = onRadiate;
    onFinishRef.current = onFinish;
  }, [onRadiate, onFinish]);

  useEffect(() => {
    return () => {
      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const animateEntrance = isReplay && !shouldReduceMotion;
  const holdDurationMs = shouldReduceMotion ? 420 : isReplay ? REPLAY_HOLD_MS : BOOT_HOLD_MS;

  const triggerDismiss = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setIsLeaving(true);
    if (onRadiateRef.current) onRadiateRef.current();

    finishTimerRef.current = setTimeout(() => {
      if (onFinishRef.current) onFinishRef.current();
    }, shouldReduceMotion ? 160 : LEAVE_DURATION_MS);
  }, [shouldReduceMotion]);

  useEffect(() => {
    const timer = setTimeout(() => {
      triggerDismiss();
    }, holdDurationMs);

    return () => clearTimeout(timer);
  }, [triggerDismiss, holdDurationMs]);

  return (
    <motion.div
      className="logo-intro-overlay"
      onClick={triggerDismiss}
      style={{ pointerEvents: isLeaving ? 'none' : 'auto' }}
      initial={animateEntrance ? { opacity: 0 } : false}
      animate={{ opacity: isLeaving ? 0 : 1 }}
      transition={{ duration: isLeaving ? 0.42 : 0.32, ease: EASE_OUT }}
    >
      <motion.div
        className="intro-grid-backdrop"
        aria-hidden="true"
        initial={animateEntrance ? { opacity: 0, scale: 1.04 } : false}
        animate={isLeaving ? { opacity: 0, scale: 0.98 } : { opacity: 1, scale: 1 }}
        transition={{ duration: 0.55, ease: EASE_OUT }}
      />

      <motion.div
        className="intro-center-stage"
        initial={false}
        animate={
          isLeaving
            ? {
                opacity: 0,
                y: shouldReduceMotion ? 0 : -14,
                scale: shouldReduceMotion ? 1 : 0.96,
                transition: { duration: 0.38, ease: EASE_OUT },
              }
            : { opacity: 1, y: 0, scale: 1 }
        }
      >
        <div className="intro-emblem-stage">
          {!shouldReduceMotion && (
            <motion.div
              className="intro-emblem-ring"
              aria-hidden="true"
              initial={{ opacity: 0.15, scale: 0.84 }}
              animate={{ opacity: [0.25, 0.52, 0], scale: [0.84, 1.48, 1.64] }}
              transition={{ duration: 0.95, ease: EASE_OUT }}
            />
          )}

          <motion.div
            className="intro-emblem"
            initial={animateEntrance ? { opacity: 0, y: 14, scale: 0.84 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.48, ease: EASE_OUT }}
          >
            <span className="emblem-text">LC</span>
          </motion.div>
        </div>

        <div className="intro-brand-wrapper">
          <motion.h1
            className="intro-brand-title"
            initial={animateEntrance ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: animateEntrance ? 0.12 : 0, ease: EASE_OUT }}
          >
            Toán thầy Chức
          </motion.h1>

          <motion.p
            className="intro-brand-sub"
            initial={animateEntrance ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: animateEntrance ? 0.2 : 0, ease: EASE_OUT }}
          >
            Kỷ luật mỗi ngày · Làm chủ phòng thi
          </motion.p>
        </div>

        <div className="intro-footer-slot">
          {!shouldReduceMotion && (
            <div className="intro-progress-track" aria-hidden="true">
              <motion.div
                className="intro-progress-fill"
                initial={{ scaleX: isReplay ? 0 : 0.28 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: holdDurationMs / 1000, ease: EASE_OUT }}
              />
            </div>
          )}

          <motion.span
            className="intro-tap-hint"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: isReplay ? 0.28 : 0.08, ease: EASE_OUT }}
          >
            Chạm để vào ngay
          </motion.span>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default LogoIntroSplash;
