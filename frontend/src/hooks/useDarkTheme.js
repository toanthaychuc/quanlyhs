import { useState, useEffect } from 'react';

export function isDocumentDark() {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

export function useDarkTheme() {
  const [isDark, setIsDark] = useState(isDocumentDark);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    const update = () => setIsDark(root.getAttribute('data-theme') === 'dark');
    update();

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'data-theme') {
          update();
          break;
        }
      }
    });
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

export function getInteractivePalette(isDark) {
  if (isDark) {
    return {
      canvasBg: '#0f1f3a',
      surface: '#112240',
      surfaceAlt: '#172a45',
      surfaceRaised: '#233554',
      border: 'rgba(204, 214, 246, 0.14)',
      borderStrong: 'rgba(62, 198, 168, 0.34)',
      gridMinor: 'rgba(148, 163, 184, 0.12)',
      gridMajor: 'rgba(148, 163, 184, 0.24)',
      axis: '#94a3b8',
      axisLabel: '#cbd5e1',
      textPrimary: '#ccd6f6',
      textSecondary: '#a8b2d1',
      textMuted: '#8892b0',
      pointStroke: '#0f1f3a',
      labelBg: 'rgba(17, 34, 64, 0.9)',
      accent: '#3ec6a8',
      threeBg: '#0f1f3a',
    };
  }
  return {
    canvasBg: '#ffffff',
    surface: '#ffffff',
    surfaceAlt: '#f8fafc',
    surfaceRaised: '#f1f5f9',
    border: '#e2e8f0',
    borderStrong: '#cbd5e1',
    gridMinor: '#f1f5f9',
    gridMajor: '#e2e8f0',
    axis: '#475569',
    axisLabel: '#334155',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    textMuted: '#64748b',
    pointStroke: '#ffffff',
    labelBg: 'rgba(255, 255, 255, 0.9)',
    accent: '#9d5c63',
    threeBg: '#f8fafc',
  };
}
