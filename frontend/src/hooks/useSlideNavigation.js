import { useState, useRef, useEffect, useCallback } from 'react';

const WHEEL_COOLDOWN_MS = 680;
const TOUCH_COOLDOWN_MS = 520;
const WHEEL_MIN_DELTA = 14;
const SWIPE_MIN_DISTANCE = 42;

/**
 * Check if an inner scrollable container can still scroll in the requested direction
 * (`dir > 0` means moving down / next slide, `dir < 0` means moving up / previous slide).
 */
function canInnerScroll(target, dir) {
  if (!(target instanceof Element)) return false;
  const scroller = target.closest('[data-slide-scroll="true"]');
  if (!scroller) return false;

  const { scrollTop, scrollHeight, clientHeight } = scroller;
  if (scrollHeight <= clientHeight + 4) return false;

  if (dir > 0) {
    return scrollTop + clientHeight < scrollHeight - 4;
  }
  return scrollTop > 4;
}

/**
 * Hook quản lý điều hướng trang chủ dạng Morph Slide Deck:
 * - Lăn chuột 1 nấc hoặc gạt trackpad -> chuyển đúng 1 tab (có chống trôi quán tính).
 * - Vuốt dọc 1 cái trên điện thoại -> chuyển đúng 1 tab (bỏ qua vuốt ngang).
 * - Phím ArrowUp/ArrowDown/PageUp/PageDown/Home/End.
 * - Tự khóa khi đang mở Modal hoặc Lightbox.
 */
export function useSlideNavigation({ totalSlides, isEnabled = true, isLocked = false }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  const containerRef = useRef(null);
  const activeIndexRef = useRef(0);
  const lastTriggerTimeRef = useRef(0);
  const lastWheelTimeRef = useRef(0);
  const lastWheelDeltaRef = useRef(0);
  const touchStartRef = useRef(null);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const goToSlide = useCallback((nextIndex) => {
    const clamped = Math.max(0, Math.min(totalSlides - 1, nextIndex));
    const current = activeIndexRef.current;
    if (clamped === current) return;

    setDirection(clamped > current ? 1 : -1);
    activeIndexRef.current = clamped;
    setActiveIndex(clamped);
    lastTriggerTimeRef.current = Date.now();
  }, [totalSlides]);

  const stepSlide = useCallback((delta) => {
    const current = activeIndexRef.current;
    const next = Math.max(0, Math.min(totalSlides - 1, current + delta));
    if (next === current) return false;
    goToSlide(next);
    return true;
  }, [totalSlides, goToSlide]);

  useEffect(() => {
    if (!isEnabled || isLocked) return undefined;
    const el = containerRef.current;
    if (!el) return undefined;

    const handleWheel = (e) => {
      const absY = Math.abs(e.deltaY);
      const absX = Math.abs(e.deltaX);
      if (absY < WHEEL_MIN_DELTA || absY <= absX) return;

      const dir = e.deltaY > 0 ? 1 : -1;
      if (canInnerScroll(e.target, dir)) return;

      e.preventDefault();

      const now = Date.now();
      const sinceTrigger = now - lastTriggerTimeRef.current;
      const sinceLastWheel = now - lastWheelTimeRef.current;
      const prevDelta = lastWheelDeltaRef.current;

      lastWheelTimeRef.current = now;
      lastWheelDeltaRef.current = absY;

      if (sinceTrigger < WHEEL_COOLDOWN_MS) return;

      // Chống trôi quán tính kéo dài của trackpad: chỉ kích hoạt thêm nếu có khoảng nghỉ hoặc lực tăng vọt mới
      if (sinceLastWheel < 85 && absY <= prevDelta * 1.15 && sinceTrigger < 1050) {
        return;
      }

      stepSlide(dir);
    };

    const handleTouchStart = (e) => {
      if (e.touches.length !== 1) {
        touchStartRef.current = null;
        return;
      }
      const touch = e.touches[0];
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        target: e.target,
      };
    };

    const handleTouchEnd = (e) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || e.changedTouches.length === 0) return;

      if (start.target instanceof Element) {
        if (start.target.closest('input, textarea, select')) {
          return;
        }
      }

      const touch = e.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;

      if (Math.abs(dy) < SWIPE_MIN_DISTANCE) return;
      if (Math.abs(dy) <= Math.abs(dx) * 1.2) return;

      const dir = dy < 0 ? 1 : -1;
      if (canInnerScroll(start.target, dir)) return;

      const now = Date.now();
      if (now - lastTriggerTimeRef.current < TOUCH_COOLDOWN_MS) return;

      stepSlide(dir);
    };

    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        if (canInnerScroll(document.activeElement, 1)) return;
        e.preventDefault();
        stepSlide(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        if (canInnerScroll(document.activeElement, -1)) return;
        e.preventDefault();
        stepSlide(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSlide(totalSlides - 1);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isEnabled, isLocked, stepSlide, goToSlide, totalSlides]);

  return {
    containerRef,
    activeIndex,
    direction,
    goToSlide,
    goNext: () => stepSlide(1),
    goPrev: () => stepSlide(-1),
  };
}
