import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, LayoutGroup, AnimatePresence } from 'framer-motion';
import { MonitorPlay, Maximize2, Minimize2, PanelLeftOpen, PanelLeftClose, ChevronsUpDown } from 'lucide-react';
import './InteractiveMaterials.css';
import SetOperations from '../components/interactive/SetOperations';
import LinearInequalities from '../components/interactive/LinearInequalities';
import QuadraticFunction from '../components/interactive/QuadraticFunction';
import TrigonometricCircle from '../components/interactive/TrigonometricCircle';
import DerivativeMeaning from '../components/interactive/DerivativeMeaning';
import FunctionInvestigation from '../components/interactive/FunctionInvestigation';
import RiemannSum from '../components/interactive/RiemannSum';
import SolidOfRevolution from '../components/interactive/SolidOfRevolution';
import RelativePositionsOxyz from '../components/interactive/RelativePositionsOxyz';
import ConicSections from '../components/interactive/ConicSections';
import CrossSection3D from '../components/interactive/CrossSection3D';
import SpaceGeometry3D from '../components/interactive/SpaceGeometry3D';
import SpaceAngles3D from '../components/interactive/SpaceAngles3D';
import CrossSectionSolidVolume from '../components/interactive/CrossSectionSolidVolume';

const MOBILE_VISUALIZER_SELECTOR = [
  '.interactive-material-stage .conic-container > :not(.conic-sidebar)',
  '.interactive-material-stage .cross-section-container > :not(.cross-section-sidebar)',
  '.interactive-material-stage .csv-container > :not(.csv-sidebar)',
  '.interactive-material-stage .derivative-container > :not(.derivative-sidebar)',
  '.interactive-material-stage .func-invest-container > :not(.func-invest-sidebar)',
  '.interactive-material-stage .ineq-container > :not(.ineq-sidebar)',
  '.interactive-material-stage .quad-container > :not(.quad-sidebar)',
  '.interactive-material-stage .oxyz-content > :not(.oxyz-sidebar)',
  '.interactive-material-stage .riemann-container > :not(.riemann-sidebar)',
  '.interactive-material-stage .set-ops-container > :not(.set-ops-controls)',
  '.interactive-material-stage .solid-revolution-container > :not(.solid-sidebar)',
  '.interactive-material-stage .space-angles-container > :not(.space-angles-sidebar)',
  '.interactive-material-stage .space-geom-container > :not(.space-geom-sidebar)',
  '.interactive-material-stage .trig-container > :not(.trig-sidebar)',
].join(', ');

const MATERIALS_DATA = {
  '10': [
    { id: 'set-ops', title: 'Các phép toán trên tập hợp', chapter: 'Mệnh đề và Tập hợp' },
    { id: 'linear-inequalities', title: 'Miền nghiệm bất phương trình', chapter: 'Bất phương trình bậc nhất hai ẩn' },
    { id: 'quadratic-func', title: 'Hàm số bậc hai', chapter: 'Hàm số' },
    { id: 'conic-sections', title: 'Ba đường conic', chapter: 'Phương pháp tọa độ trong mặt phẳng' }
  ],
  '11': [
    { id: 'trig-circle', title: 'Đường tròn lượng giác', chapter: 'Hàm số lượng giác' },
    { id: 'derivatives', title: 'Ý nghĩa hình học của đạo hàm', chapter: 'Đạo hàm' },
    { id: 'space-geometry', title: 'Hình học không gian', chapter: 'Quan hệ song song & vuông góc' },
    { id: 'space-angles', title: 'Góc trong không gian', chapter: 'Hình học không gian' },
    { id: 'cross-section', title: 'Thiết diện trong không gian', chapter: 'Quan hệ song song' }
  ],
  '12': [
    { id: 'func-graph', title: 'Khảo sát hàm số', chapter: 'Khảo sát đồ thị' },
    { id: 'riemann-sum', title: 'Diện tích hình phẳng', chapter: 'Nguyên hàm & Tích phân' },
    { id: 'solid-revolution', title: 'Thể tích tròn xoay', chapter: 'Nguyên hàm & Tích phân' },
    { id: 'cross-section-solid-volume', title: 'Thể tích cắt bởi mặt phẳng', chapter: 'Nguyên hàm & Tích phân' },
    { id: 'oxyz-relative-positions', title: 'Vị trí tương đối', chapter: 'Hình học Oxyz' }
  ]
};

const InteractiveMaterials = () => {
  const [activeGrade, setActiveGrade] = useState('10');
  const [gradeDirection, setGradeDirection] = useState(1);
  const [activeMaterialId, setActiveMaterialId] = useState('set-ops');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(window.innerWidth <= 768);

  // Persistent customizable width for customization area across ALL lessons (null = auto 1/3 width, 2/3 display)
  const [materialSidebarWidth, setMaterialSidebarWidth] = useState(() => {
    try {
      const saved = localStorage.getItem('interactive_material_sidebar_custom_width');
      const parsed = parseInt(saved, 10);
      return !isNaN(parsed) && parsed >= 240 && parsed <= 850 ? parsed : null;
    } catch {
      return null;
    }
  });

  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [resizerPos, setResizerPos] = useState({ left: '380px', top: '1.5rem', height: 'calc(100% - 3rem)' });
  const [isResizerVisible, setIsResizerVisible] = useState(false);
  const [mobileVisualizerHeight, setMobileVisualizerHeight] = useState(null);
  const [isResizingMobile, setIsResizingMobile] = useState(false);
  const [mobileResizerPos, setMobileResizerPos] = useState({ left: 'calc(100% - 46px)', top: '340px' });
  const [isMobileResizerVisible, setIsMobileResizerVisible] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const mainContentRef = useRef(null);
  const dragStartXRef = useRef(0);
  const dragStartWidthRef = useRef(360);
  const dragSidebarLeftRef = useRef(24);
  const dragStartYRef = useRef(0);
  const dragStartHeightRef = useRef(360);

  // Dynamically calculate resizer bar position (desktop sidebar / mobile bottom-right handle)
  const updateResizerPosition = useCallback(() => {
    const container = mainContentRef.current;
    if (!container) return;

    if (window.innerWidth <= 768) {
      setIsResizerVisible(false);
      const visualizerEl = container.querySelector(MOBILE_VISUALIZER_SELECTOR);
      if (!visualizerEl) {
        setIsMobileResizerVisible(false);
        return;
      }
      const containerRect = container.getBoundingClientRect();
      const visRect = visualizerEl.getBoundingClientRect();
      setMobileResizerPos({
        left: `${Math.round(visRect.right - containerRect.left - 34)}px`,
        top: `${Math.round(visRect.bottom - containerRect.top - 13)}px`,
      });
      setIsMobileResizerVisible(true);
      return;
    }

    setIsMobileResizerVisible(false);

    const sidebarEl = container.querySelector(
      '.solid-sidebar, .riemann-sidebar, .func-invest-sidebar, .space-geom-sidebar, .space-angles-sidebar, .oxyz-sidebar, .cross-section-sidebar, .conic-sidebar, .trig-sidebar, .ineq-sidebar, .quad-sidebar, .derivative-sidebar, .set-ops-controls, [class*="-sidebar"]'
    );

    if (!sidebarEl) {
      setIsResizerVisible(false);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const sidebarRect = sidebarEl.getBoundingClientRect();

    // The resizer sits right in the gap after the sidebar
    const left = sidebarRect.right - containerRect.left + 8;
    const top = sidebarRect.top - containerRect.top;
    const height = sidebarRect.height;

    setResizerPos({
      left: `${left}px`,
      top: `${top}px`,
      height: `${height}px`
    });
    setIsResizerVisible(true);
  }, []);

  // Toggle fullscreen specifically for the active interactive material container
  const toggleFullscreen = useCallback(async () => {
    const elem = mainContentRef.current;
    if (!elem) return;

    const isCurrentlyFs = !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      isFullscreen
    );

    if (!isCurrentlyFs) {
      try {
        if (elem.requestFullscreen) {
          await elem.requestFullscreen();
        } else if (elem.webkitRequestFullscreen) {
          await elem.webkitRequestFullscreen();
        } else if (elem.msRequestFullscreen) {
          await elem.msRequestFullscreen();
        }
        setIsFullscreen(true);
      } catch (err) {
        console.warn('Native fullscreen request blocked, falling back to CSS fullscreen:', err);
        setIsFullscreen(true);
      }
    } else {
      try {
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if (document.webkitExitFullscreen) {
            await document.webkitExitFullscreen();
          }
        }
      } catch (err) {
        console.warn('Exit fullscreen failed, toggling state:', err);
      }
      setIsFullscreen(false);
    }

    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
      updateResizerPosition();
    }, 100);
  }, [isFullscreen, updateResizerPosition]);

  // Sync state with browser fullscreenchange events (e.g. user pressed Esc)
  useEffect(() => {
    const handleFullscreenChange = () => {
      const activeFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      setIsFullscreen(activeFs);
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
        updateResizerPosition();
      }, 80);
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
        updateResizerPosition();
      }, 250);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, [updateResizerPosition]);

  // Keyboard shortcut listener: 'f' or 'F' to toggle, 'Escape' to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e) => {
      const target = e.target;
      const isInput = target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable ||
        target.tagName === 'MATH-FIELD'
      );

      if (e.key === 'Escape' && isFullscreen) {
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
        setIsFullscreen(false);
        setTimeout(() => {
          window.dispatchEvent(new Event('resize'));
          updateResizerPosition();
        }, 100);
      } else if ((e.key === 'f' || e.key === 'F') && !isInput && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, toggleFullscreen, updateResizerPosition]);

  useEffect(() => {
    let prevWidth = window.innerWidth;
    const handleResize = () => {
      const currentWidth = window.innerWidth;
      if (prevWidth > 768 && currentWidth <= 768) {
        setSidebarCollapsed(true);
      } else if (prevWidth <= 768 && currentWidth > 768) {
        setSidebarCollapsed(false);
      }
      prevWidth = currentWidth;
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Update resizer position on material change, window resize, category toggle or fullscreen change
  useEffect(() => {
    const timer = setTimeout(updateResizerPosition, 80);
    const settleTimer = setTimeout(updateResizerPosition, 340);
    window.addEventListener('resize', updateResizerPosition);
    return () => {
      clearTimeout(timer);
      clearTimeout(settleTimer);
      window.removeEventListener('resize', updateResizerPosition);
    };
  }, [activeMaterialId, materialSidebarWidth, mobileVisualizerHeight, sidebarCollapsed, isFullscreen, updateResizerPosition]);

  // Dragging event handlers for the resizer bar
  const handleResizerMouseDown = (e) => {
    e.preventDefault();
    setIsResizingSidebar(true);
    dragStartXRef.current = e.clientX;

    const container = mainContentRef.current;
    if (container) {
      const sidebarEl = container.querySelector(
        '.solid-sidebar, .riemann-sidebar, .func-invest-sidebar, .space-geom-sidebar, .space-angles-sidebar, .oxyz-sidebar, .cross-section-sidebar, .conic-sidebar, .trig-sidebar, .ineq-sidebar, .quad-sidebar, .derivative-sidebar, .set-ops-controls, [class*="-sidebar"]'
      );
      if (sidebarEl) {
        const containerRect = container.getBoundingClientRect();
        const sidebarRect = sidebarEl.getBoundingClientRect();
        dragSidebarLeftRef.current = sidebarRect.left - containerRect.left;
        dragStartWidthRef.current = materialSidebarWidth ?? Math.round(sidebarRect.width);
      }
    }
  };

  const handleResizerTouchStart = (e) => {
    if (e.touches && e.touches[0]) {
      setIsResizingSidebar(true);
      dragStartXRef.current = e.touches[0].clientX;

      const container = mainContentRef.current;
      if (container) {
        const sidebarEl = container.querySelector(
          '.solid-sidebar, .riemann-sidebar, .func-invest-sidebar, .space-geom-sidebar, .space-angles-sidebar, .oxyz-sidebar, .cross-section-sidebar, .conic-sidebar, .trig-sidebar, .ineq-sidebar, .quad-sidebar, .derivative-sidebar, .set-ops-controls, [class*="-sidebar"]'
        );
        if (sidebarEl) {
          const containerRect = container.getBoundingClientRect();
          const sidebarRect = sidebarEl.getBoundingClientRect();
          dragSidebarLeftRef.current = sidebarRect.left - containerRect.left;
          dragStartWidthRef.current = materialSidebarWidth ?? Math.round(sidebarRect.width);
        }
      }
    }
  };

  const handleResizerDoubleClick = () => {
    setMaterialSidebarWidth(null);
    try {
      localStorage.removeItem('interactive_material_sidebar_custom_width');
    } catch {}
    window.dispatchEvent(new Event('resize'));
  };

  useEffect(() => {
    if (!isResizingSidebar) return;

    const handlePointerMove = (e) => {
      const clientX = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0]?.clientX);
      if (clientX === undefined) return;

      const container = mainContentRef.current;
      if (!container) return;

      const containerRect = container.getBoundingClientRect();
      const minAllowed = 240;
      const maxAllowed = Math.min(window.innerWidth - 300, Math.floor(containerRect.width * 0.65), 850);

      const deltaX = clientX - dragStartXRef.current;
      const targetWidth = Math.round(dragStartWidthRef.current + deltaX);
      const clampedWidth = Math.max(minAllowed, Math.min(maxAllowed, targetWidth));

      // Prevent cursor deadband when dragging past bounds
      if (targetWidth < minAllowed) {
        dragStartXRef.current = clientX - (minAllowed - dragStartWidthRef.current);
      } else if (targetWidth > maxAllowed) {
        dragStartXRef.current = clientX - (maxAllowed - dragStartWidthRef.current);
      }

      setMaterialSidebarWidth(clampedWidth);

      // Lock resizer bar strictly to the sidebar edge (+ 8px gap)
      // It can never penetrate the sidebar nor overshoot into the canvas!
      const currentLeft = Math.round(dragSidebarLeftRef.current + clampedWidth + 8);
      setResizerPos(prev => ({ ...prev, left: `${currentLeft}px` }));
    };

    const handlePointerUp = () => {
      setIsResizingSidebar(false);
      try {
        if (materialSidebarWidth) {
          localStorage.setItem('interactive_material_sidebar_custom_width', String(materialSidebarWidth));
        }
      } catch {}
      window.dispatchEvent(new Event('resize'));
      setTimeout(updateResizerPosition, 30);
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchmove', handlePointerMove, { passive: false });
    window.addEventListener('touchend', handlePointerUp);

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
    };
  }, [isResizingSidebar, materialSidebarWidth, updateResizerPosition]);

  // Mobile vertical visualizer resizer handlers (bottom-right corner)
  const handleMobileResizerStart = (e) => {
    const clientY = e.clientY !== undefined ? e.clientY : e.touches?.[0]?.clientY;
    if (clientY === undefined) return;
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    const container = mainContentRef.current;
    const visualizerEl = container?.querySelector(MOBILE_VISUALIZER_SELECTOR);
    if (visualizerEl) {
      dragStartHeightRef.current = Math.round(visualizerEl.getBoundingClientRect().height);
    }
    dragStartYRef.current = clientY;
    setIsResizingMobile(true);
  };

  const handleMobileResizerDoubleClick = () => {
    setMobileVisualizerHeight(null);
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
      updateResizerPosition();
    }, 30);
  };

  useEffect(() => {
    if (!isResizingMobile) return;
    let rafId = 0;

    const handleMobileMove = (e) => {
      const clientY = e.clientY !== undefined ? e.clientY : e.touches?.[0]?.clientY;
      if (clientY === undefined) return;
      if (e.cancelable) e.preventDefault();

      const container = mainContentRef.current;
      if (!container) return;
      const stageEl = container.querySelector('.interactive-material-stage');
      const stageHeight = stageEl ? stageEl.getBoundingClientRect().height : window.innerHeight * 0.78;
      const minAllowed = 160;
      const maxAllowed = Math.max(240, Math.floor(stageHeight - 135));

      const deltaY = clientY - dragStartYRef.current;
      const targetHeight = Math.round(dragStartHeightRef.current + deltaY);
      const clampedHeight = Math.max(minAllowed, Math.min(maxAllowed, targetHeight));

      if (targetHeight < minAllowed) {
        dragStartYRef.current = clientY - (minAllowed - dragStartHeightRef.current);
      } else if (targetHeight > maxAllowed) {
        dragStartYRef.current = clientY - (maxAllowed - dragStartHeightRef.current);
      }

      setMobileVisualizerHeight(clampedHeight);
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          updateResizerPosition();
          window.dispatchEvent(new Event('resize'));
        });
      }
    };

    const handleMobileUp = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setIsResizingMobile(false);
      window.dispatchEvent(new Event('resize'));
      setTimeout(updateResizerPosition, 30);
    };

    window.addEventListener('mousemove', handleMobileMove);
    window.addEventListener('mouseup', handleMobileUp);
    window.addEventListener('touchmove', handleMobileMove, { passive: false });
    window.addEventListener('touchend', handleMobileUp);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMobileMove);
      window.removeEventListener('mouseup', handleMobileUp);
      window.removeEventListener('touchmove', handleMobileMove);
      window.removeEventListener('touchend', handleMobileUp);
    };
  }, [isResizingMobile, updateResizerPosition]);

  const renderMaterial = () => {
    switch (activeMaterialId) {
      case 'set-ops':
        return <SetOperations />;
      case 'linear-inequalities':
        return <LinearInequalities />;
      case 'quadratic-func':
        return <QuadraticFunction />;
      case 'trig-circle':
        return <TrigonometricCircle />;
      case 'derivatives':
        return <DerivativeMeaning />;
      case 'func-graph':
        return <FunctionInvestigation />;
      case 'riemann-sum':
        return <RiemannSum />;
      case 'solid-revolution':
        return <SolidOfRevolution />;
      case 'cross-section-solid-volume':
        return <CrossSectionSolidVolume />;
      case 'oxyz-relative-positions':
        return <RelativePositionsOxyz />;
      case 'conic-sections':
        return <ConicSections />;
      case 'space-geometry':
        return <SpaceGeometry3D />;
      case 'perpendicular-geometry':
        return <SpaceGeometry3D defaultTab="perpendicular" />;
      case 'space-angles':
        return <SpaceAngles3D />;
      case 'cross-section':
        return <CrossSection3D />;
      default:
        return (
          <div className="placeholder-material" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
            <h3>Đang phát triển</h3>
            <p>Học liệu này đang trong quá trình xây dựng.</p>
          </div>
        );
    }
  };

  return (
    <div className="formulas-page interactive-page-container">
      <div className="formulas-header">
        <div className="formulas-title-area" style={{ flexShrink: 0 }}>
          <h1>
            <MonitorPlay className="text-primary" size={28} style={{ marginRight: '8px' }} />
            HỌC LIỆU TƯƠNG TÁC
          </h1>
        </div>
      </div>
      
      <div className="formulas-layout">
        {/* Mobile Backdrop when Category Sidebar is Open */}
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div
              key="interactive-mobile-backdrop"
              className="interactive-mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setSidebarCollapsed(true)}
              aria-hidden="true"
            />
          )}
        </AnimatePresence>

        {/* Sidebar / Menu */}
        <div
          className={`formulas-sidebar glass interactive-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}
        >
          <div className="interactive-sidebar-inner" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', width: '100%' }}>
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)' }}>
            <LayoutGroup id="interactive-grade-tabs-group">
              <div className="grade-tabs">
                {['10', '11', '12'].map(grade => {
                  const isActiveGrade = activeGrade === grade;
                  return (
                    <button
                      key={grade}
                      type="button"
                      className={`grade-tab ${isActiveGrade ? 'active' : ''}`}
                      onClick={() => {
                        if (grade !== activeGrade) {
                          setGradeDirection(Number(grade) > Number(activeGrade) ? 1 : -1);
                        }
                        setActiveGrade(grade);
                        setActiveMaterialId(MATERIALS_DATA[grade][0].id);
                        setMobileVisualizerHeight(null);
                      }}
                    >
                      {isActiveGrade && (
                        <motion.span
                          layoutId="interactive-grade-pill"
                          className="grade-tab-active-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.72 }}
                        />
                      )}
                      <span className="grade-tab-label">Lớp {grade}</span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
          </div>
          
          <div className="sidebar-title-container" onClick={() => setSidebarCollapsed(true)} title="Thu gọn danh mục">
            <h3 className="sidebar-title">Danh mục</h3>
            <span style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>«</span>
          </div>
          
          <div className="sidebar-content-wrapper open">
            <LayoutGroup id={`interactive-materials-list-${activeGrade}`}>
              <motion.ul
                key={activeGrade}
                className="formulas-list"
                initial={{ opacity: 0, x: gradeDirection * 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                {MATERIALS_DATA[activeGrade].map(mat => {
                  const isActiveMat = activeMaterialId === mat.id;
                  return (
                    <li
                      key={mat.id}
                      className={`formula-item ${isActiveMat ? 'active' : ''}`}
                      onClick={() => {
                        setActiveMaterialId(mat.id);
                        setMobileVisualizerHeight(null);
                        if (window.innerWidth <= 768) {
                          setSidebarCollapsed(true);
                        }
                      }}
                      style={{ cursor: 'pointer', padding: '12px 1rem' }}
                    >
                      {isActiveMat && (
                        <motion.div
                          layoutId={`interactive-item-pill-${activeGrade}`}
                          className="formula-active-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 35, mass: 0.75 }}
                        />
                      )}
                      <span className="formula-name">
                        <div className="mat-title">{mat.title}</div>
                        <div className="mat-chapter" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{mat.chapter}</div>
                      </span>
                    </li>
                  );
                })}
              </motion.ul>
            </LayoutGroup>
          </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div 
          ref={mainContentRef}
          className={`formulas-main glass ${isFullscreen ? 'interactive-fullscreen-mode' : ''}`} 
          style={{ 
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            alignSelf: 'stretch',
            padding: isFullscreen ? '1rem' : '1.5rem', 
            overflow: 'hidden', 
            display: 'flex', 
            flexDirection: 'column', 
            position: 'relative',
            '--interactive-sidebar-width': materialSidebarWidth ? `${materialSidebarWidth}px` : 'calc((100% - 1.25rem) / 3)',
            ...(mobileVisualizerHeight ? { '--mobile-stage-height': `${mobileVisualizerHeight}px` } : {}),
          }}
        >
          <div className="interactive-header-controls-bar">
            {/* Category Sidebar Toggle Button */}
            {!isFullscreen && (
              <button
                type="button"
                className={`interactive-category-title-btn ${sidebarCollapsed ? 'is-collapsed' : ''}`}
                onClick={() => {
                  setSidebarCollapsed(prev => !prev);
                  setTimeout(updateResizerPosition, 150);
                }}
                title={sidebarCollapsed ? "Mở danh mục học liệu (Lớp 10, 11, 12)" : "Thu gọn danh mục học liệu"}
                aria-label={sidebarCollapsed ? "Mở danh mục học liệu" : "Thu gọn danh mục học liệu"}
              >
                {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
              </button>
            )}

            <span className="interactive-mobile-material-title">
              {MATERIALS_DATA[activeGrade]?.find(m => m.id === activeMaterialId)?.title || 'Học liệu'}
            </span>

            {/* Dedicated Fullscreen Toggle Button for Active Interactive Material */}
            <button
              type="button"
              className={`interactive-fullscreen-btn ${isFullscreen ? 'is-active' : ''}`}
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Thoát toàn màn hình (Phím tắt: Esc)' : 'Toàn màn hình học liệu (Phím tắt: F)'}
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình học liệu'}
            >
              {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
          </div>

          <motion.div
            key={`${activeGrade}-${activeMaterialId}`}
            className="interactive-material-stage"
            initial={{ opacity: 0, y: 10, scale: 0.992 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', willChange: 'transform, opacity' }}
          >
            {renderMaterial()}
          </motion.div>

          {/* Universal Resizer Bar between Customization Area and Visualizer */}
          <div
            className={`material-sidebar-resizer ${isResizingSidebar ? 'dragging' : ''}`}
            style={{
              left: resizerPos.left,
              top: resizerPos.top,
              height: resizerPos.height,
              display: isResizerVisible ? 'flex' : 'none'
            }}
            onMouseDown={handleResizerMouseDown}
            onTouchStart={handleResizerTouchStart}
            onDoubleClick={handleResizerDoubleClick}
            title="Kéo ngang để mở rộng hoặc thu hẹp khu vực tùy chỉnh (Nháy đúp để về 360px mặc định)"
          >
            <div className="resizer-visual-line" />
            <div className="resizer-handle-grip" title="Kéo ngang để thay đổi độ rộng">
              <span className="resizer-dot" />
              <span className="resizer-dot" />
              <span className="resizer-dot" />
            </div>
          </div>

          {/* Mobile bottom-right corner handle to expand/shrink visualizer height vertically */}
          {isMobileResizerVisible && (
            <button
              type="button"
              className={`mobile-visualizer-resizer ${isResizingMobile ? 'dragging' : ''}`}
              style={{
                left: mobileResizerPos.left,
                top: mobileResizerPos.top,
              }}
              onMouseDown={handleMobileResizerStart}
              onTouchStart={handleMobileResizerStart}
              onDoubleClick={handleMobileResizerDoubleClick}
              title="Kéo lên xuống để mở rộng hoặc thu hẹp khung hình (Nháy đúp để về mặc định)"
              aria-label="Kéo để thay đổi chiều cao khung hiển thị"
            >
              <ChevronsUpDown size={14} />
            </button>
          )}

          {/* Fullscreen transparent backdrop while dragging */}
          {(isResizingSidebar || isResizingMobile) && (
            <div className={`resizer-drag-backdrop ${isResizingMobile ? 'mobile-vertical' : ''}`} />
          )}
        </div>
      </div>
    </div>
  );
};

export default InteractiveMaterials;
