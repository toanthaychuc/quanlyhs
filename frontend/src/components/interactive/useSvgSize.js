import { useState, useEffect } from 'react';

/**
 * Observes a ref element's clientWidth/clientHeight via ResizeObserver + window resize
 * so interactive SVGs always fill and redraw across the full container dimensions.
 */
export function useSvgSize(ref, initialSize = { width: 800, height: 600 }) {
  const [svgSize, setSvgSize] = useState(initialSize);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const updateSize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setSvgSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [ref]);

  return svgSize;
}
