import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import './LogoIntroSplash.css';

const EASE_OUT = [0.22, 1, 0.36, 1];

const LogoIntroSplash = ({ onRadiate, onFinish }) => {
  const [isLeaving, setIsLeaving] = useState(false);
  const doneRef = useRef(false);

  const triggerDismiss = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setIsLeaving(true);
    if (onRadiate) onRadiate();

    setTimeout(() => {
      if (onFinish) onFinish();
    }, 340);
  }, [onRadiate, onFinish]);

  useEffect(() => {
    const timer = setTimeout(() => {
      triggerDismiss();
    }, 950);

    return () => clearTimeout(timer);
  }, [triggerDismiss]);

  return (
    <motion.div
      className="logo-intro-overlay"
      onClick={triggerDismiss}
      initial={false}
      animate={{ opacity: isLeaving ? 0 : 1 }}
      transition={{ duration: 0.32, ease: EASE_OUT }}
    >
      <div className="intro-grid-backdrop" aria-hidden="true" />

      <motion.div
        className="intro-center-stage"
        initial={{ opacity: 1, y: 0 }}
        animate={
          isLeaving
            ? { opacity: 0, y: -8, transition: { duration: 0.28, ease: EASE_OUT } }
            : { opacity: 1, y: 0 }
        }
      >
        <div className="intro-emblem">
          <span className="emblem-text">LC</span>
        </div>

        <div className="intro-brand-wrapper">
          <h1 className="intro-brand-title">Toán thầy Chức</h1>
          <p className="intro-brand-sub">Kỷ luật mỗi ngày · Làm chủ phòng thi</p>
        </div>

        <span className="intro-tap-hint">Chạm để vào ngay</span>
      </motion.div>
    </motion.div>
  );
};

export default LogoIntroSplash;
