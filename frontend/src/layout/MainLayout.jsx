import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HeaderMascotTrack } from '../components/HeaderMascotTrack';
import { createPortal } from 'react-dom';
import { useOutlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  LogOut,
  Mail,
  LogIn,
  Lock,
  Settings,
  X,
  Menu,
  ChevronLeft,
  ChevronRight,
  SquareSigma,
  Search,
  ExternalLink,
  UserCheck,
  FileText,
  Folder,
  MonitorPlay,
  Languages,
  ClipboardList,
  MessageSquare,
  Star,
  Shield,
  Smartphone,
  Calendar,
  Swords,
} from 'lucide-react';
import { useRole, TEACHER_EMAIL } from '../context/RoleContext';
import WelcomeLandingModal from '../components/WelcomeLandingModal';
import SettingsModal from '../components/SettingsModal';
import MobileReviewModal from '../components/MobileReviewModal';
import NotificationBell from '../components/NotificationBell';
import AnimatedPopup from '../components/AnimatedPopup';
import { ThemeToggleIcon } from '../components/ThemeToggleIcon';
import { getClasses, getDisplayStudentCode } from '../services/classService';
import { getGamification } from '../services/examService';
import { getSetting } from '../services/settingService';
import { calculateRank } from '../utils/rankUtils';
import {
  FRAME_OPTIONS,
  getAllAppearances,
  getCachedAppearances,
  getProfileAppearance,
  syncProfileAppearance,
  subscribeToAppearances,
} from '../utils/avatarUtils';
import { createFocusVisibilityHandler } from '../utils/syncThrottle';
import './MainLayout.css';

export const DEFAULT_GUEST_ALLOWED_PATHS = ['/exams', '/documents', '/forum', '/math-eng', '/arena'];

export const getGuestAllowedPaths = () => {
  try {
    const saved = localStorage.getItem('app_teacher_guest_allowed_paths');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error('Lỗi đọc quyền khách:', e);
  }
  return DEFAULT_GUEST_ALLOWED_PATHS;
};

const NavItemRenderer = React.memo(({ item, isActive, onClick, isLocked }) => {
  const IconComp = item.icon;
  return (
    <NavLink
      to={item.path}
      className={() => `nav-item ${isActive ? 'active' : ''} ${isLocked ? 'guest-locked' : ''}`}
      onClick={(e) => onClick(e, item.path, isLocked)}
      title={isLocked ? `${item.label} (Đã bị ẩn mờ/khóa ở chế độ Khách)` : item.label}
    >
      <span className="nav-item-icon-wrap">
        <IconComp size={18} strokeWidth={1.6} />
      </span>
      <span className="nav-item-label">{item.label}</span>
      {isLocked && (
        <span className="guest-lock-indicator" title="Mục này đã bị khóa ở chế độ khách">
          <Lock size={12} />
        </span>
      )}
    </NavLink>
  );
});

const RANK_ACCENTS = {
  rank1: { light: '#475569', dark: '#94a3b8', glow: 'rgba(100, 116, 139, 0.4)' },
  rank2: { light: '#e11d48', dark: '#fb7185', glow: 'rgba(225, 29, 72, 0.4)' },
  rank3: { light: '#059669', dark: '#34d399', glow: 'rgba(5, 150, 105, 0.4)' },
  rank4: { light: '#d97706', dark: '#fbbf24', glow: 'rgba(217, 119, 6, 0.4)' },
  rank5: { light: '#9d5c63', dark: '#5eead4', glow: 'rgba(62, 198, 168, 0.35)' },
  rank6: { light: '#7c3aed', dark: '#a78bfa', glow: 'rgba(124, 58, 237, 0.4)' },
  rank7: { light: '#db2777', dark: '#f472b6', glow: 'rgba(219, 39, 119, 0.4)' },
  rank8: { light: '#0d9488', dark: '#2dd4bf', glow: 'rgba(13, 148, 136, 0.4)' },
  rank9: { light: '#b45309', dark: '#fcd34d', glow: 'rgba(180, 83, 9, 0.4)' }
};

const MOBILE_ROUTE_TITLES = {
  '/': 'Trang chủ',
  '/classes': 'Lớp học',
  '/assignments': 'Bài tập',
  '/arena': 'Math Arena',
  '/exams': 'Thi thử',
  '/documents': 'Tài liệu',
  '/interactive': 'Học liệu',
  '/formulas': 'Công thức',
  '/math-eng': 'Toán - Eng',
  '/forms': 'Biểu mẫu',
  '/forum': 'Hỏi đáp',
  '/leaderboard': 'Xếp hạng',
  '/my-rank': 'Huy hiệu',
};

const BOTTOM_TAB_ORDER = {
  '/': 0,
  '/classes': 1,
  '/assignments': 2,
  '/exams': 3,
  '/formulas': 4,
};

const MOBILE_BOTTOM_ITEMS = [
  { path: '/', label: 'Trang chủ', icon: LayoutDashboard },
  { path: '/classes', label: 'Lớp học', icon: Users },
  { path: '/assignments', label: 'Bài tập', icon: BookOpen },
  { path: '/exams', label: 'Thi thử', icon: GraduationCap },
  { path: '/formulas', label: 'Công thức', icon: SquareSigma },
];

const RouteSlideItem = React.memo(({ direction, navSource, skipInitial, children }) => {
  const animClass = skipInitial
    ? ''
    : navSource === 'drawer'
      ? 'route-slide-drawer'
      : direction > 0
        ? 'route-slide-right'
        : direction < 0
          ? 'route-slide-left'
          : 'route-slide-up';

  return (
    <div
      className={`page-route-shell ${animClass}`}
      style={{ width: '100%', minHeight: '100%', flex: '1 0 auto', display: 'flex', flexDirection: 'column' }}
    >
      {children}
    </div>
  );
});

const MainLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentOutlet = useOutlet();
  const pageContainerRef = useRef(null);
  const navRafRef = useRef(null);
  const navTimerRef = useRef(null);
  const [tabDirection, setTabDirection] = useState(0);
  const [navSource, setNavSource] = useState('auto');
  const [hasNavigated, setHasNavigated] = useState(false);
  const [pendingNav, setPendingNav] = useState(null);

  useEffect(() => {
    if (pageContainerRef.current && pageContainerRef.current.scrollTop > 0) {
      pageContainerRef.current.scrollTop = 0;
    }
    const clearTimer = setTimeout(() => {
      setPendingNav(null);
    }, 280);
    return () => clearTimeout(clearTimer);
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      if (navRafRef.current) cancelAnimationFrame(navRafRef.current);
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, []);
  const {
    role,
    setRole,
    isTeacher,
    isStudent,
    currentUserEmail,
    isTeacherAccount,
    hasEnteredApp,
    setHasEnteredApp,
    loginWithEmail,
    logout,
    currentStudentId,
    isStudentPreviewTab
  } = useRole();

  const handleLogout = () => {
    navigate('/', { replace: true });
    logout();
  };

  // Quản lý quyền truy cập cho chế độ Khách (đọc cấu hình giáo viên hoặc mặc định)
  const [guestAllowedPaths, setGuestAllowedPaths] = useState(getGuestAllowedPaths);

  useEffect(() => {
    // Tự động đồng bộ quyền khách từ Cloud (Supabase) để các máy khách/thiết bị khác cập nhật tức thì
    getSetting('teacher_guest_allowed_paths', null, true).then(remotePaths => {
      if (Array.isArray(remotePaths) && remotePaths.length > 0) {
        setGuestAllowedPaths(remotePaths);
        try { localStorage.setItem('app_teacher_guest_allowed_paths', JSON.stringify(remotePaths)); } catch {}
      }
    }).catch(err => console.warn('Lỗi đồng bộ quyền khách từ Cloud:', err));

    const handlePermissionsUpdated = (e) => {
      if (e.detail?.allowedPaths && Array.isArray(e.detail.allowedPaths)) {
        setGuestAllowedPaths(e.detail.allowedPaths);
      } else {
        setGuestAllowedPaths(getGuestAllowedPaths());
      }
    };
    window.addEventListener('guest_permissions_updated', handlePermissionsUpdated);
    window.addEventListener('storage', handlePermissionsUpdated);
    return () => {
      window.removeEventListener('guest_permissions_updated', handlePermissionsUpdated);
      window.removeEventListener('storage', handlePermissionsUpdated);
    };
  }, []);

  // Kiểm tra học sinh chính thức đã đăng nhập
  const isEnrolledStudent = isStudent && Boolean(
    currentStudentId &&
    currentStudentId !== 'khach_tudolamde@gmail.com' &&
    String(currentStudentId).trim() !== ''
  );
  // Khách = Bất kỳ ai không phải giáo viên và không phải học sinh chính thức đã đăng nhập
  const isActualGuest = !isTeacher && !isEnrolledStudent;

  // Bảo vệ routing: Chỉ kiểm tra đường dẫn khách sau khi đã vào ứng dụng (không redirect khi đang ở trang chủ Landing)
  useEffect(() => {
    const isRoomUrl = typeof window !== 'undefined' && window.location.href.includes('room=');
    if (!hasEnteredApp && !isRoomUrl) return;
    if (isActualGuest) {
      const currentPath = location.pathname;
      const allowed = Array.isArray(guestAllowedPaths) ? guestAllowedPaths : DEFAULT_GUEST_ALLOWED_PATHS;
      if (!allowed.includes(currentPath)) {
        const fallback = allowed.length > 0 ? (allowed.find(p => p !== '/') || allowed[0]) : '/exams';
        navigate(fallback, { replace: true });
      }
    }
  }, [hasEnteredApp, isActualGuest, location.pathname, guestAllowedPaths, navigate]);

  // State modal đăng nhập email
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [landingInitialSlide, setLandingInitialSlide] = useState(0);
  const [studentXP, setStudentXP] = useState(0);

  useEffect(() => {
    if (!isTeacher && currentStudentId) {
      const fetchXP = async () => {
        try {
          const gami = await getGamification(currentStudentId);
          setStudentXP(gami?.xp || 0);
        } catch (err) {
          console.error('Error fetching gamification in layout:', err);
        }
      };
      fetchXP();

      const handleUpdate = () => fetchXP();
      window.addEventListener('gamification_updated', handleUpdate);
      return () => window.removeEventListener('gamification_updated', handleUpdate);
    }
  }, [currentStudentId, isTeacher]);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const effectiveNavPath = (pendingNav && location.key === pendingNav.fromKey)
    ? pendingNav.target
    : location.pathname;

  const scheduleRouteNavigate = useCallback((path) => {
    const prevIdx = BOTTOM_TAB_ORDER[location.pathname];
    const nextIdx = BOTTOM_TAB_ORDER[path];
    if (prevIdx !== undefined && nextIdx !== undefined && prevIdx !== nextIdx) {
      setTabDirection(nextIdx > prevIdx ? 1 : -1);
    } else {
      setTabDirection(0);
    }
    setHasNavigated(true);
    setPendingNav({ target: path, fromKey: location.key });

    if (navRafRef.current) cancelAnimationFrame(navRafRef.current);
    if (navTimerRef.current) clearTimeout(navTimerRef.current);
    navRafRef.current = requestAnimationFrame(() => {
      navRafRef.current = null;
      navTimerRef.current = setTimeout(() => {
        navTimerRef.current = null;
        navigate(path);
      }, 0);
    });
  }, [location.key, location.pathname, navigate]);

  const handleBottomNavPress = useCallback((e, path, isLocked) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    if (isActualGuest && isLocked) {
      alert('Mục này đã được giáo viên tạm khóa đối với chế độ Khách.\nHãy vào mục "Hỏi đáp" để liên hệ Thầy nhé.');
      return;
    }
    if (path === location.pathname && !(pendingNav && location.key === pendingNav.fromKey)) return;
    setNavSource('bottom');
    scheduleRouteNavigate(path);
  }, [isActualGuest, location.key, location.pathname, pendingNav, scheduleRouteNavigate]);

  // Xử lý chặn các mục menu đối với chế độ "Học mà không cần đăng nhập" (Guest Mode)
  const handleNavClick = useCallback((e, path, isLocked) => {
    e.preventDefault();
    const wasDrawerOpen = isMobileMenuOpen;
    setIsMobileMenuOpen(false);
    if (isActualGuest && isLocked) {
      alert('Mục này đã được giáo viên tạm khóa đối với chế độ Khách.\nHãy vào mục "Hỏi đáp" để liên hệ Thầy nhé.');
      return;
    }
    if (path === location.pathname && !(pendingNav && location.key === pendingNav.fromKey)) return;
    setNavSource(wasDrawerOpen ? 'drawer' : 'sidebar');
    scheduleRouteNavigate(path);
  }, [isActualGuest, isMobileMenuOpen, location.key, location.pathname, pendingNav, scheduleRouteNavigate]);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Theme State (mặc định Light Mode cho người mới)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0a192f' : '#FFF8F7');
    }
    try { localStorage.setItem('theme', theme); } catch {}
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const isIframe = window.self !== window.top;
  const [isMobileReviewOpen, setIsMobileReviewOpen] = useState(false);
  const [showStudentViewPicker, setShowStudentViewPicker] = useState(false);
  const [pickerClassId, setPickerClassId] = useState('');
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerAppearances, setPickerAppearances] = useState(() => getCachedAppearances());
  const [emailInput, setEmailInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [levelUpData, setLevelUpData] = useState(null);

  // Lấy danh sách lớp và học sinh từ Supabase để học sinh chọn đúng lớp
  const [classesData, setClassesData] = useState([]);

  // Tự động nhận diện và mở thẳng phòng thi nếu truy cập bằng đường link có room=...
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.href.includes('room=')) {
      setHasEnteredApp(true);
      if (!window.location.hash.includes('/exams')) {
        const sp = new URLSearchParams(window.location.search);
        const roomId = sp.get('room') || (window.location.href.match(/room=([a-zA-Z0-9_]+)/) || [])[1];
        if (roomId) {
          navigate(`/exams?room=${roomId}`);
        }
      }
    }
  }, [navigate, setHasEnteredApp]);

  useEffect(() => {
    // 1. Lấy dữ liệu local
    getClasses(false).then(data => {
      if (Array.isArray(data)) setClassesData(data);
      // 2. Cập nhật nền từ mây
      getClasses(true).then(freshData => {
        if (Array.isArray(freshData)) setClassesData(freshData);
      }).catch(err => console.error('Background sync classes error:', err));
    }).catch(err => console.error('MainLayout getClasses error:', err));
  }, [role, hasEnteredApp]);

  // Nghe sự kiện thăng hạng
  useEffect(() => {
    const handleLevelUp = (e) => {
      const { newRank } = e.detail;
      setLevelUpData(newRank);

      // Kích hoạt pháo giấy 3 lần cho hoành tráng
      const duration = 3000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 5,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#fca5a5', '#6ee7b7', '#fcd34d', '#93c5fd', '#c4b5fd']
        });
        confetti({
          particleCount: 5,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#fca5a5', '#6ee7b7', '#fcd34d', '#93c5fd', '#c4b5fd']
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      frame();

      // Tự động ẩn popup sau 5 giây
      setTimeout(() => {
        setLevelUpData(null);
      }, 5000);
    };

    window.addEventListener('level_up', handleLevelUp);
    return () => window.removeEventListener('level_up', handleLevelUp);
  }, []);

  const handleOpenLogin = () => {
    setEmailInput(currentUserEmail || '');
    setLoginError('');
    setShowLoginModal(true);
  };

  const handleDoLogin = (e) => {
    e.preventDefault();
    if (!emailInput.trim()) {
      setLoginError('Vui lòng nhập địa chỉ email.');
      return;
    }
    const res = loginWithEmail(emailInput);
    if (res.success) {
      setShowLoginModal(false);
      setLoginError('');
      alert(res.message);
    }
  };

  // Đảm bảo classesData luôn là mảng an toàn
  const safeClassesData = Array.isArray(classesData) ? classesData : [];

  const handleOpenStudentViewPicker = () => {
    const firstId = safeClassesData[0]?.id || '';
    setPickerClassId(prev => (safeClassesData.some(c => c.id === prev) ? prev : firstId));
    setPickerSearch('');
    setPickerAppearances(getCachedAppearances());
    setShowStudentViewPicker(true);
    // Làm mới danh sách lớp & avatar từng học sinh mới nhất từ Cloud
    getClasses(true).then(freshData => {
      if (Array.isArray(freshData) && freshData.length > 0) {
        setClassesData(freshData);
        setPickerClassId(prev => (freshData.some(c => c.id === prev) ? prev : freshData[0].id));
      }
    }).catch(err => console.error('Refresh classes for student picker error:', err));
    getAllAppearances(true).then(freshMap => {
      if (freshMap && typeof freshMap === 'object') setPickerAppearances(freshMap);
    }).catch(() => { });
  };

  const handleLaunchStudentTab = (student) => {
    if (!student?.id) return;
    const targetUrl = `${window.location.origin}${window.location.pathname}?studentView=${encodeURIComponent(student.id)}#/`;
    window.open(targetUrl, '_blank', 'noopener');
    setShowStudentViewPicker(false);
  };

  // Tìm học sinh hiện tại
  let currentStudent = null;
  for (const cls of safeClassesData) {
    const found = cls.students?.find(s => s.id === currentStudentId);
    if (found) {
      currentStudent = found;
      break;
    }
  }

  // Avatar Sync State (đồng bộ hoàn toàn với Dashboard)
  const resolvedStudentId = currentStudent?.id || currentStudentId;
  const [userAvatar, setUserAvatar] = useState(() =>
    getProfileAppearance({ isTeacher, studentId: resolvedStudentId }).avatar
  );
  const [userFrame, setUserFrame] = useState(() =>
    getProfileAppearance({ isTeacher, studentId: resolvedStudentId }).frame
  );

  useEffect(() => {
    const syncAppearance = () => {
      const appearance = getProfileAppearance({ isTeacher, studentId: resolvedStudentId });
      setUserAvatar(appearance.avatar);
      setUserFrame(appearance.frame);
    };

    const syncFromCloud = () => {
      syncProfileAppearance({ isTeacher, studentId: resolvedStudentId }).then((appearance) => {
        if (appearance) {
          setUserAvatar(appearance.avatar);
          setUserFrame(appearance.frame);
        }
      });
    };

    syncAppearance();
    syncFromCloud();

    const unsubAppearances = subscribeToAppearances(syncFromCloud);
    const handleFocus = createFocusVisibilityHandler(() => syncFromCloud(), 30000);

    window.addEventListener('avatar_updated', syncAppearance);
    window.addEventListener('storage', syncAppearance);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    return () => {
      unsubAppearances();
      window.removeEventListener('avatar_updated', syncAppearance);
      window.removeEventListener('storage', syncAppearance);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [isTeacher, resolvedStudentId]);

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Trang chủ' },
    { path: '/classes', icon: Users, label: 'Lớp học' },
    { path: '/assignments', icon: BookOpen, label: 'Bài tập' },
    { path: '/arena', icon: Swords, label: 'Math Arena' },
    { path: '/exams', icon: FileText, label: 'Thi thử' },
    { path: '/documents', icon: Folder, label: 'Tài liệu' },
    { path: '/interactive', icon: MonitorPlay, label: 'Học liệu tương tác' },
    { path: '/formulas', icon: SquareSigma, label: 'Tra công thức' },
    { path: '/math-eng', icon: Languages, label: 'Toán - Eng' },
    { path: '/forms', icon: ClipboardList, label: 'Biểu mẫu' },
    { path: '/forum', icon: MessageSquare, label: 'Hỏi đáp' },
    { path: '/leaderboard', icon: Star, label: 'Xếp hạng' },
    ...(!isTeacher ? [{ path: '/my-rank', icon: Shield, label: 'Huy hiệu' }] : []),
  ];

  const studentRank = calculateRank(studentXP);
  const currentRankAccent = RANK_ACCENTS[studentRank?.currentRank?.id] || {
    light: '#d97706',
    dark: '#fbbf24',
    glow: 'rgba(217, 119, 6, 0.4)'
  };
  const rankColor = theme === 'dark' ? currentRankAccent.dark : currentRankAccent.light;

  const allowedGuestPaths = Array.isArray(guestAllowedPaths) ? guestAllowedPaths : DEFAULT_GUEST_ALLOWED_PATHS;
  const effectiveSidebarPath = effectiveNavPath;
  const activeNavIndex = navItems.findIndex((item) => {
    const isLocked = isActualGuest && !allowedGuestPaths.includes(item.path);
    return !isLocked && item.path === effectiveSidebarPath;
  });
  const bottomRouteIndex = MOBILE_BOTTOM_ITEMS.findIndex((item) => {
    const isLocked = isActualGuest && !allowedGuestPaths.includes(item.path);
    return !isLocked && item.path === effectiveNavPath;
  });
  const activeBottomIndex = isMobileMenuOpen ? MOBILE_BOTTOM_ITEMS.length : bottomRouteIndex;

  return (
    <div className="layout-container">
      <motion.div
        className="app-morph-wrapper"
        initial={false}
        animate={{
          scale: hasEnteredApp ? 1 : 0.97,
          opacity: hasEnteredApp ? 1 : 0
        }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        style={{ width: '100%', height: '100%', display: 'flex', willChange: hasEnteredApp ? 'auto' : 'transform, opacity' }}
      >
        {/* Overlay cho Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              key="mobile-sidebar-overlay"
              className="sidebar-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Sidebar */}
        <aside className={`sidebar ${isMobileMenuOpen ? 'open' : ''} ${isSidebarCollapsed ? 'collapsed' : ''}`}>
          <div className="sidebar-header">
            <div
              className="logo-container"
              onClick={() => window.dispatchEvent(new CustomEvent('play_logo_intro'))}
              title="Bấm để phát lại hiệu ứng chào mừng Toán thầy Công Chức"
            >
              <div className="logo-icon">LC</div>
              <div className="logo-text-wrapper">
                <span className="logo-text-top">Toán thầy</span>
                <span className="logo-text-main">Công Chức</span>
              </div>
            </div>
          </div>

          <div className="sidebar-menu-header">
            <button
              className="sidebar-collapse-btn"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              title={isSidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            >
              {isSidebarCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
              <span className="collapse-text">Thu gọn</span>
            </button>

            <div className="sidebar-menu-label">Danh mục</div>
          </div>

          <nav className="sidebar-nav">
            <div
              className="sidebar-active-pill"
              aria-hidden="true"
              style={{
                opacity: activeNavIndex >= 0 ? 1 : 0,
                transform: `translate3d(0, ${Math.max(0, activeNavIndex) * 40}px, 0)`,
              }}
            />
            {navItems.map((item) => {
              const isLocked = isActualGuest && !allowedGuestPaths.includes(item.path);
              const isItemActive = !isLocked && effectiveSidebarPath === item.path;
              return (
                <NavItemRenderer
                  key={item.path}
                  item={item}
                  isActive={isItemActive}
                  isLocked={isLocked}
                  onClick={handleNavClick}
                />
              );
            })}
          </nav>

          <div className="sidebar-footer">
            <div className="sidebar-user-section">

              <div className="sidebar-user-profile">
                <div
                  className="user-profile"
                  onClick={isTeacher ? handleOpenLogin : undefined}
                  style={{ cursor: isTeacher ? 'pointer' : 'default', flexShrink: 0 }}
                  title={isTeacher ? `Giáo viên: ${currentUserEmail}` : `${currentStudent?.name || 'Học sinh'}`}
                >
                  <img
                    src={userAvatar}
                    alt="Profile"
                    className="avatar"
                    style={{
                      width: '36px',
                      height: '36px',
                      objectFit: 'cover',
                      background: 'white',
                      ...(FRAME_OPTIONS.find(f => f.id === userFrame)?.style || {}),
                    }}
                  />
                </div>

                <div className="sidebar-user-info" style={{ display: 'flex', flexDirection: 'column', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                  <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                    {isTeacher ? 'Thầy Công Chức' : (currentStudent?.name || 'Học sinh')}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                    {isTeacher ? 'Quản trị viên' : studentRank.currentRank.name}
                  </span>
                </div>
              </div>

              <button
                className="btn-icon sidebar-logout-btn"
                style={{ width: '32px', height: '32px', color: 'var(--danger-color)', flexShrink: 0, padding: 0, background: 'rgba(220, 38, 38, 0.08)', borderRadius: '8px', border: '1px solid rgba(220, 38, 38, 0.16)' }}
                onClick={handleLogout}
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut size={16} />
              </button>

            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          <header className="top-header">
            <div className="header-left">
              <button
                className="mobile-menu-btn"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Mở menu điều hướng"
              >
                <Menu size={22} />
              </button>

              {/* Mobile Header Logo (Hidden on Desktop) */}
              <div
                className="mobile-header-logo cursor-pointer"
                onClick={() => window.dispatchEvent(new CustomEvent('play_logo_intro'))}
                title="Bấm để phát lại hiệu ứng chào mừng Toán thầy Công Chức"
                style={{ cursor: 'pointer' }}
              >
                <div className="logo-icon" style={{ width: '30px', height: '30px', fontSize: '12px', borderRadius: '8px', flexShrink: 0 }}>LC</div>
                <div className="mobile-header-brand">
                  <span className="mobile-header-eyebrow">Toán thầy Công Chức</span>
                  <span className="mobile-header-page-title">
                    {MOBILE_ROUTE_TITLES[location.pathname] || 'Toán học'}
                  </span>
                </div>
              </div>

              <div className="header-status-group flex items-center">
                {isTeacher ? (
                  <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', fontVariantNumeric: 'tabular-nums' }}>
                    <Calendar size={15} strokeWidth={1.6} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
                    <span>
                      {(() => {
                        const now = new Date();
                        const gmt7Time = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
                        const days = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
                        const dayName = days[gmt7Time.getDay()];
                        const date = gmt7Time.getDate();
                        const month = gmt7Time.getMonth() + 1;
                        const year = gmt7Time.getFullYear();
                        return `${dayName}, ngày ${date} tháng ${month} năm ${year}`;
                      })()}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center">
                    <div
                      className="flex items-center cursor-pointer"
                      onClick={() => {
                        const allowed = Array.isArray(guestAllowedPaths) ? guestAllowedPaths : DEFAULT_GUEST_ALLOWED_PATHS;
                        if (isActualGuest && !allowed.includes('/my-rank')) {
                          alert('Mục này đã được giáo viên tạm khóa đối với chế độ Khách.\nHãy vào mục "Hỏi đáp" để liên hệ Thầy nhé.');
                          return;
                        }
                        navigate('/my-rank');
                      }}
                      title={`Kinh nghiệm: ${studentXP}/${studentRank.nextRank ? studentRank.nextRank.minXP : studentXP} XP - Nhấn để xem BXH & Huy hiệu`}
                      style={{
                        gap: '8px',
                        background: 'transparent',
                        border: 'none',
                        padding: '2px 4px',
                      }}
                    >
                      <img
                        src={studentRank.currentRank.image}
                        alt="Rank"
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: `1.5px solid ${rankColor}`,
                          flexShrink: 0
                        }}
                      />
                      <div className="flex items-baseline" style={{ gap: '8px', fontVariantNumeric: 'tabular-nums' }}>
                        <span style={{
                          fontSize: '14px',
                          fontWeight: 600,
                          color: rankColor,
                        }}>
                          {studentRank.currentRank.name}
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: 500 }}>
                          <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{studentXP}</strong>
                          <span style={{ color: 'var(--text-secondary)' }}>
                            {studentRank.nextRank ? `/${studentRank.nextRank.minXP} XP` : ' XP'}
                          </span>
                        </span>
                      </div>
                    </div>
                    {isStudentPreviewTab && (
                      <span
                        style={{
                          marginLeft: '10px',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 500,
                          backgroundColor: 'rgba(22, 163, 74, 0.12)',
                          color: 'var(--secondary-color)',
                          border: '1px solid rgba(22, 163, 74, 0.28)',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        Đang xem HS: {currentStudent?.name || currentStudentId}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <HeaderMascotTrack />

            <div className="header-right">
              <div className="header-tools" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* Nút Chuyển Chế độ Học sinh (Mở danh sách lớp & chọn học sinh để đăng nhập xem thử trên tab mới) */}
                {isTeacherAccount && (
                  <button
                    className="btn btn-outline flex items-center justify-center"
                    style={{
                      width: '36px', height: '36px', padding: 0,
                      borderRadius: '8px',
                      backgroundColor: isStudent ? 'rgba(22, 163, 74, 0.12)' : 'var(--bg-color)',
                      border: `1px solid ${isStudent ? 'rgba(22, 163, 74, 0.45)' : 'var(--border-color)'}`,
                      color: isStudent ? 'var(--secondary-color)' : 'var(--text-secondary)',
                      position: 'relative',
                    }}
                    onClick={() => (isStudent ? setRole('teacher') : handleOpenStudentViewPicker())}
                    title={isStudent ? "Đang ở Chế độ Học sinh (Bấm để quay lại Chế độ Giáo viên)" : "Chuyển sang Chế độ Học sinh (Chọn lớp & học sinh để mở tab đăng nhập kiểm tra)"}
                    aria-label={isStudent ? "Quay lại Chế độ Giáo viên" : "Mở trình xem Chế độ Học sinh"}
                  >
                    <GraduationCap size={18} strokeWidth={1.6} />
                    {isStudent && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          right: '2px',
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          backgroundColor: 'var(--secondary-color)',
                          border: '1.5px solid var(--surface-color)',
                        }}
                      />
                    )}
                  </button>
                )}

                {/* Nút Mobile Review (Dành riêng cho Giáo viên ở giao diện Giáo viên và không ở trong iframe) */}
                {isTeacher && !isIframe && (
                  <button
                    className="btn btn-outline flex items-center justify-center hide-on-mobile"
                    style={{
                      width: '36px', height: '36px', padding: 0,
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-color)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-secondary)'
                    }}
                    onClick={() => setIsMobileReviewOpen(true)}
                    title="Xem trước giao diện điện thoại (Mobile Review)"
                    aria-label="Xem trước giao diện điện thoại"
                  >
                    <Smartphone size={17} strokeWidth={1.6} />
                  </button>
                )}

                {/* Nút Cài đặt Hệ thống / Giao diện */}
                <button
                  className="btn btn-outline flex items-center justify-center"
                  style={{
                    width: '36px', height: '36px', padding: 0,
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-color)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-secondary)'
                  }}
                  onClick={() => setShowSettingsModal(true)}
                  title={isTeacher ? "Cài đặt hệ thống" : "Cài đặt cỡ chữ giao diện"}
                  aria-label={isTeacher ? "Cài đặt hệ thống" : "Cài đặt cỡ chữ giao diện"}
                >
                  <Settings size={17} strokeWidth={1.6} />
                </button>

                {/* Nút Đổi Theme (Giao diện Sáng/Tối) */}
                <button
                  className="btn btn-outline flex items-center justify-center"
                  style={{
                    width: '36px', height: '36px', padding: 0,
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-color)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-secondary)'
                  }}
                  onClick={toggleTheme}
                  title={theme === 'light' ? 'Chuyển sang giao diện Tối' : 'Chuyển sang giao diện Sáng'}
                  aria-label={theme === 'light' ? 'Chuyển sang giao diện Tối' : 'Chuyển sang giao diện Sáng'}
                >
                  <ThemeToggleIcon size={17} isDark={theme === 'light'} />
                </button>
              </div>

              <NotificationBell />

              <button
                className="btn btn-outline flex items-center justify-center hide-on-mobile"
                style={{
                  width: '36px', height: '36px', padding: 0,
                  borderRadius: '8px',
                  backgroundColor: 'rgba(220, 38, 38, 0.08)',
                  border: '1px solid rgba(220, 38, 38, 0.2)',
                  color: 'var(--danger-color)',
                }}
                onClick={handleLogout}
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut size={17} strokeWidth={1.6} />
              </button>
            </div>
          </header>

          <div ref={pageContainerRef} className="page-container">
            <div className="page-slide-stage">
              <RouteSlideItem
                key={location.pathname}
                direction={tabDirection}
                navSource={navSource}
                skipInitial={!hasNavigated}
              >
                {currentOutlet}
              </RouteSlideItem>
            </div>
          </div>
        </main>

        {/* Mobile Bottom Navigation (Cố định 6 mục: Trang chủ, Lớp học, Bài tập, Thi thử, Công thức, Menu) */}
        <nav className="mobile-bottom-nav" aria-label="Điều hướng di động">
          <div
            className="bottom-nav-pill-track"
            aria-hidden="true"
            style={{
              opacity: activeBottomIndex >= 0 ? 1 : 0,
              transform: `translate3d(${Math.max(0, activeBottomIndex) * 100}%, 0, 0)`,
            }}
          >
            <div className="bottom-nav-active-pill" />
          </div>
          {MOBILE_BOTTOM_ITEMS.map((item) => {
            const isLocked = isActualGuest && !allowedGuestPaths.includes(item.path);
            const IconComp = item.icon;
            const activeNow = effectiveNavPath === item.path && !isLocked && !isMobileMenuOpen;
            return (
              <a
                key={item.path}
                href={`#${item.path}`}
                className={`bottom-nav-item ${activeNow ? 'active' : ''} ${isLocked ? 'guest-locked' : ''}`}
                onClick={(e) => handleBottomNavPress(e, item.path, isLocked)}
              >
                <span className="bottom-nav-icon-wrap">
                  <IconComp size={19} />
                </span>
                <span className="bottom-nav-label">{item.label}</span>
              </a>
            );
          })}
          <button
            type="button"
            className={`bottom-nav-item ${isMobileMenuOpen ? 'active' : ''}`}
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <span className="bottom-nav-icon-wrap">
              <Menu size={19} />
            </span>
            <span className="bottom-nav-label">Menu</span>
          </button>
        </nav>
      </motion.div>

      {/* Modal Đăng nhập Email */}
      <AnimatedPopup
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        containerStyle={{ maxWidth: '440px' }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <div className="logo-icon" style={{ width: '32px', height: '32px', fontSize: '13px' }}>LC</div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>Đăng nhập tài khoản Email</h3>
          </div>
          <button className="btn-icon" onClick={() => setShowLoginModal(false)}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleDoLogin}>
          <div className="modal-body">
            <div style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px' }}>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                <strong style={{ color: 'var(--text-primary)' }}>Quy định phân quyền:</strong><br />
                • Chỉ email <strong style={{ color: 'var(--text-primary)' }}>{TEACHER_EMAIL}</strong> mới được cấp quyền vào Chế độ Giáo viên.<br />
                • Mọi email khác đăng nhập sẽ ở Chế độ Học sinh.
              </div>
            </div>

            <div className="form-group">
              <label>Địa chỉ Email của bạn *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  className="input"
                  style={{ paddingLeft: '38px' }}
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    setLoginError('');
                  }}
                  placeholder="Email của bạn"
                  required
                  autoFocus
                />
                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              </div>
              {loginError && (
                <span style={{ fontSize: '12px', color: 'var(--danger-color)', marginTop: '6px', display: 'block' }}>
                  {loginError}
                </span>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setShowLoginModal(false)}>
              Hủy bỏ
            </button>
            <button type="submit" className="btn btn-primary">
              <LogIn size={16} /> Xác nhận đăng nhập
            </button>
          </div>
        </form>
      </AnimatedPopup>

      {/* Slide Chào mừng Đầu tiên & Trang chủ Morph Deck */}
      <WelcomeLandingModal
        isOpen={!hasEnteredApp && !(typeof window !== 'undefined' && window.location.href.includes('room='))}
        onClose={() => {
          setLandingInitialSlide(0);
          setHasEnteredApp(true);
        }}
        classesData={classesData}
        initialSlide={landingInitialSlide}
        isRevisitMode={isTeacher || isEnrolledStudent}
      />

      {/* Popup chúc mừng thăng hạng */}
      <AnimatePresence>
        {levelUpData && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: 'fixed',
              bottom: '32px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 9999,
              background: 'var(--surface-color)',
              padding: '16px 24px',
              borderRadius: '12px',
              boxShadow: 'var(--shadow-lg)',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              border: '1px solid var(--border-strong)'
            }}
          >
            <div style={{ fontSize: '36px', lineHeight: 1, position: 'relative' }}>
              {levelUpData.baseEmoji}
              {levelUpData.accessoryEmoji && <span style={{ fontSize: '0.5em', position: 'absolute', bottom: 0, right: 0 }}>{levelUpData.accessoryEmoji}</span>}
            </div>
            <div>
              <h2 style={{ margin: '0 0 2px 0', color: 'var(--text-primary)', fontSize: '15px', fontWeight: 600 }}>Chúc mừng thăng hạng</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '13px' }}>Bạn đã đạt cấp <strong style={{ color: 'var(--primary-color)' }}>{levelUpData.name}</strong></p>
            </div>
            <button
              onClick={() => setLevelUpData(null)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '6px'
              }}
            >
              <X size={18} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Cài đặt Hệ thống (Chỉ Giáo viên) */}
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        onOpenLandingSchedule={() => {
          setShowSettingsModal(false);
          setLandingInitialSlide(5);
          setHasEnteredApp(false);
        }}
      />

      {/* Modal Xem trước Di động (Chỉ Giáo viên) */}
      <MobileReviewModal
        isOpen={isMobileReviewOpen}
        onClose={() => setIsMobileReviewOpen(false)}
      />

      {/* Modal Chọn Lớp & Học Sinh Để Mở Tab Đăng Nhập Trực Tiếp */}
      <AnimatedPopup
        isOpen={Boolean(isTeacherAccount && showStudentViewPicker)}
        onClose={() => setShowStudentViewPicker(false)}
        overlayStyle={{ zIndex: 3500 }}
        containerStyle={{
          maxWidth: '720px',
          width: '94vw',
          maxHeight: '86vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          background: 'var(--surface-color)'
        }}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'var(--bg-color)',
                border: '1px solid var(--border-color)',
                color: 'var(--primary-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <UserCheck size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>Kiểm tra giao diện học sinh</h3>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Chọn lớp và học sinh để mở tab mới đăng nhập vào tài khoản đó
              </span>
            </div>
          </div>
          <button className="btn-icon" onClick={() => setShowStudentViewPicker(false)}>
            <X size={18} />
          </button>
        </div>

        {(() => {
          const selectedClass = safeClassesData.find(c => c.id === pickerClassId) || safeClassesData[0] || null;
          const normalizeText = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
          const queryNorm = normalizeText(pickerSearch.trim());
          const classStudents = selectedClass?.students || [];
          const filteredStudents = queryNorm
            ? classStudents.filter(s => {
              const displayCode = getDisplayStudentCode(s, selectedClass?.id);
              return (
                normalizeText(s.name).includes(queryNorm) ||
                normalizeText(displayCode).includes(queryNorm) ||
                normalizeText(s.id).includes(queryNorm) ||
                normalizeText(s.phone).includes(queryNorm)
              );
            })
            : classStudents;

          return (
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', padding: '1rem 1.25rem', maxHeight: 'none', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              {/* Thanh chọn lớp */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
                <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                  Danh sách lớp ({safeClassesData.length})
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {safeClassesData.map(cls => {
                    const isSelected = selectedClass?.id === cls.id;
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => setPickerClassId(cls.id)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 500,
                          fontVariantNumeric: 'tabular-nums',
                          cursor: 'pointer',
                          border: `1px solid ${isSelected ? 'var(--primary-color)' : 'var(--border-color)'}`,
                          backgroundColor: isSelected ? 'var(--primary-color)' : 'var(--bg-color)',
                          color: isSelected ? '#ffffff' : 'var(--text-primary)',
                          transition: 'background-color 150ms cubic-bezier(0.22, 1, 0.36, 1), border-color 150ms cubic-bezier(0.22, 1, 0.36, 1)'
                        }}
                      >
                        {cls.name} ({cls.students?.length || 0})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Thanh tìm học sinh */}
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                <input
                  type="text"
                  className="input"
                  style={{ paddingLeft: '36px' }}
                  placeholder={`Tìm trong ${selectedClass?.name || 'lớp'} (tên, mã HS, SĐT)`}
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Danh sách học sinh */}
              <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px' }}>
                {filteredStudents.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                    {safeClassesData.length === 0
                      ? 'Chưa có lớp học nào trong hệ thống.'
                      : 'Không tìm thấy học sinh phù hợp.'}
                  </div>
                ) : (
                  filteredStudents.map(stu => {
                    const stuAvatar =
                      pickerAppearances[stu.id]?.avatar ||
                      getProfileAppearance({ isTeacher: false, studentId: stu.id }).avatar;
                    const displayCode = getDisplayStudentCode(stu, selectedClass?.id);
                    return (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => handleLaunchStudentTab(stu)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-color)',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'border-color 150ms cubic-bezier(0.22, 1, 0.36, 1)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'var(--primary-color)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-color)';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                          <img
                            src={stuAvatar}
                            alt={stu.name}
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              backgroundColor: '#ffffff',
                              border: '1px solid var(--border-color)',
                              flexShrink: 0
                            }}
                          />
                          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <span style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {stu.name}
                            </span>
                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                              Mã HS: <strong>{displayCode}</strong>{stu.phone && stu.phone !== displayCode ? ` • SĐT: ${stu.phone}` : ''}
                            </span>
                          </div>
                        </div>

                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '12px',
                            fontWeight: 500,
                            color: 'var(--primary-color)',
                            backgroundColor: 'var(--sub-heading-bg)',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            flexShrink: 0
                          }}
                        >
                          Mở tab HS <ExternalLink size={13} />
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          );
        })()}
      </AnimatedPopup>


    </div>
  );
};

export default MainLayout;
