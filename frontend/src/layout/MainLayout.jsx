import React, { useState, useEffect, useRef, startTransition } from 'react';
import { HeaderMascotTrack } from '../components/HeaderMascotTrack';
import { createPortal } from 'react-dom';
import { useOutlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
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
  UserCheck
} from 'lucide-react';
import {
  LayoutDashboard as I_LayoutDashboard, LayoutGrid as I_LayoutGrid,
  UserRound as I_UserRound, UserRoundCheck as I_UserRoundCheck,
  BookOpen as I_BookOpen, BookOpenCheck as I_BookOpenCheck,
  FileText as I_FileText, FileCheck2 as I_FileCheck2,
  Folder as I_Folder, FolderCheck as I_FolderCheck,
  ClipboardList as I_ClipboardList, ClipboardCheck as I_ClipboardCheck,
  MessageSquare as I_MessageSquare, MessageSquareCheck as I_MessageSquareCheck,
  Star as I_Star, StarCheck as I_StarCheck,
  Shield as I_Shield, ShieldCheck as I_ShieldCheck,
  Smartphone as I_Smartphone, Tablet as I_Tablet,
  GraduationCap as I_GraduationCap, UserCheck as I_UserCheck,
  Menu as I_Menu, X as I_X,
  SquareSigma as I_SquareSigma, SquareCheck as I_SquareCheck,
  MonitorPlay as I_MonitorPlay, PlayCircle as I_PlayCircle,
  Languages as I_Languages, SpellCheck as I_SpellCheck
} from 'lucide';
import { useRole, TEACHER_EMAIL } from '../context/RoleContext';
import WelcomeLandingModal from '../components/WelcomeLandingModal';
import SettingsModal from '../components/SettingsModal';
import MobileReviewModal from '../components/MobileReviewModal';
import NotificationBell from '../components/NotificationBell';
import AnimatedPopup from '../components/AnimatedPopup';
import { ThemeToggleIcon } from '../components/ThemeToggleIcon';
import AnimatedIcon from '../components/AnimatedIcon';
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
import './MainLayout.css';

export const DEFAULT_GUEST_ALLOWED_PATHS = ['/exams', '/documents', '/forum', '/math-eng'];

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

const NavItemRenderer = ({ item, onClick, isLocked }) => {
  const [isHovered, setIsHovered] = useState(false);
  return (
    <NavLink
      to={item.path}
      className={({ isActive }) => `nav-item ${isActive && !isLocked ? 'active' : ''} ${isLocked ? 'guest-locked' : ''}`}
      onClick={(e) => onClick(e, item.path, isLocked)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title={isLocked ? `${item.label} (Đã bị ẩn mờ/khóa ở chế độ Khách)` : item.label}
    >
      {({ isActive }) => (
        <>
          {isActive && !isLocked && (
            <motion.div
              layoutId="sidebar-active-bg"
              className="nav-active-pill"
              transition={{ type: 'spring', stiffness: 460, damping: 35, mass: 0.75 }}
            />
          )}
          <span className="nav-item-icon-wrap">
            <AnimatedIcon
              defaultIcon={item.iconDefault}
              hoverIcon={item.iconHover}
              size={20}
              isHoveredExternal={isHovered}
            />
          </span>
          <span className="nav-item-label">{item.label}</span>
          {isLocked && (
            <span className="guest-lock-indicator" title="Mục này đã bị khóa ở chế độ khách">
              <Lock size={12} />
            </span>
          )}
        </>
      )}
    </NavLink>
  );
};

const RANK_ACCENTS = {
  rank1: { light: '#475569', dark: '#94a3b8', glow: 'rgba(100, 116, 139, 0.4)' },
  rank2: { light: '#e11d48', dark: '#fb7185', glow: 'rgba(225, 29, 72, 0.4)' },
  rank3: { light: '#059669', dark: '#34d399', glow: 'rgba(5, 150, 105, 0.4)' },
  rank4: { light: '#d97706', dark: '#fbbf24', glow: 'rgba(217, 119, 6, 0.4)' },
  rank5: { light: '#2563eb', dark: '#60a5fa', glow: 'rgba(37, 99, 235, 0.4)' },
  rank6: { light: '#7c3aed', dark: '#a78bfa', glow: 'rgba(124, 58, 237, 0.4)' },
  rank7: { light: '#db2777', dark: '#f472b6', glow: 'rgba(219, 39, 119, 0.4)' },
  rank8: { light: '#0d9488', dark: '#2dd4bf', glow: 'rgba(13, 148, 136, 0.4)' },
  rank9: { light: '#b45309', dark: '#fcd34d', glow: 'rgba(180, 83, 9, 0.4)' }
};

const MOBILE_ROUTE_TITLES = {
  '/': 'Trang chủ',
  '/classes': 'Lớp học',
  '/assignments': 'Bài tập',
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

const RouteSlideItem = ({ direction, navSource, skipInitial, children }) => {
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
};

const MainLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentOutlet = useOutlet();
  const pageContainerRef = useRef(null);
  const [prevPath, setPrevPath] = useState(location.pathname);
  const [tabDirection, setTabDirection] = useState(0);
  const [navSource, setNavSource] = useState('auto');
  const [hasNavigated, setHasNavigated] = useState(false);
  const [optimisticPath, setOptimisticPath] = useState(null);

  if (location.pathname !== prevPath) {
    const prevIdx = BOTTOM_TAB_ORDER[prevPath];
    const nextIdx = BOTTOM_TAB_ORDER[location.pathname];
    setPrevPath(location.pathname);
    setHasNavigated(true);
    setOptimisticPath(null);
    if (prevIdx !== undefined && nextIdx !== undefined && prevIdx !== nextIdx) {
      setTabDirection(nextIdx > prevIdx ? 1 : -1);
    } else {
      setTabDirection(0);
    }
  }

  useEffect(() => {
    pageContainerRef.current?.scrollTo({ top: 0 });
  }, [location.pathname]);

  const effectiveBottomPath = optimisticPath || location.pathname;

  const handleBottomNavPress = (e, path, isLocked) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    if (isActualGuest && isLocked) {
      alert('🔒 Mục này đã được giáo viên tạm khóa đối với chế độ Khách.\nHãy vào mục "Hỏi đáp" để liên hệ Thầy nhé!');
      return;
    }
    if (path === location.pathname) return;
    setNavSource('bottom');
    setOptimisticPath(path);
    startTransition(() => {
      navigate(path);
    });
  };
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

  // Quản lý quyền truy cập cho chế độ Khách (đọc cấu hình giáo viên hoặc mặc định)
  const [guestAllowedPaths, setGuestAllowedPaths] = useState(getGuestAllowedPaths);

  useEffect(() => {
    // Tự động đồng bộ quyền khách từ Cloud (Supabase) để các máy khách/thiết bị khác cập nhật tức thì
    getSetting('teacher_guest_allowed_paths', null, true).then(remotePaths => {
      if (Array.isArray(remotePaths) && remotePaths.length > 0) {
        setGuestAllowedPaths(remotePaths);
        localStorage.setItem('app_teacher_guest_allowed_paths', JSON.stringify(remotePaths));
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

  // Xử lý chặn các mục menu đối với chế độ "Học mà không cần đăng nhập" (Guest Mode)
  const handleNavClick = (e, path, isLocked) => {
    e.preventDefault();
    const wasDrawerOpen = isMobileMenuOpen;
    setIsMobileMenuOpen(false);
    if (isActualGuest && isLocked) {
      alert('🔒 Mục này đã được giáo viên tạm khóa đối với chế độ Khách.\nHãy vào mục "Hỏi đáp" để liên hệ Thầy nhé!');
      return;
    }
    if (path === location.pathname) return;
    setNavSource(wasDrawerOpen ? 'drawer' : 'sidebar');
    startTransition(() => {
      navigate(path);
    });
  };

  // Bảo vệ routing: Nếu học sinh ở chế độ khách vào đường dẫn bị khóa (qua URL), tự động chuyển về mục hợp lệ
  useEffect(() => {
    if (isActualGuest) {
      const currentPath = location.pathname;
      const allowed = Array.isArray(guestAllowedPaths) ? guestAllowedPaths : DEFAULT_GUEST_ALLOWED_PATHS;
      if (!allowed.includes(currentPath)) {
        const fallback = allowed.length > 0 ? (allowed.find(p => p !== '/') || allowed[0]) : '/exams';
        navigate(fallback, { replace: true });
      }
    }
  }, [isActualGuest, location.pathname, guestAllowedPaths, navigate]);

  // State modal đăng nhập email
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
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

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Theme State
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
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
    const handleFocus = () => {
      if (document.visibilityState === 'visible') syncFromCloud();
    };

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
    { path: '/', iconDefault: I_LayoutDashboard, iconHover: I_LayoutGrid, label: 'Dashboard' },
    { path: '/classes', iconDefault: I_UserRound, iconHover: I_UserRoundCheck, label: 'Lớp học' },
    { path: '/assignments', iconDefault: I_BookOpen, iconHover: I_BookOpenCheck, label: 'Bài tập' },
    { path: '/exams', iconDefault: I_FileText, iconHover: I_FileCheck2, label: 'Thi thử' },
    { path: '/documents', iconDefault: I_Folder, iconHover: I_FolderCheck, label: 'Tài liệu' },
    { path: '/interactive', iconDefault: I_MonitorPlay, iconHover: I_PlayCircle, label: 'Học liệu tương tác' },
    { path: '/formulas', iconDefault: I_SquareSigma, iconHover: I_SquareCheck, label: 'Tra công thức' },
    { path: '/math-eng', iconDefault: I_Languages, iconHover: I_SpellCheck, label: 'Toán - Eng' },
    { path: '/forms', iconDefault: I_ClipboardList, iconHover: I_ClipboardCheck, label: 'Biểu mẫu' },
    { path: '/forum', iconDefault: I_MessageSquare, iconHover: I_MessageSquareCheck, label: 'Hỏi đáp' },
    { path: '/leaderboard', iconDefault: I_Star, iconHover: I_StarCheck, label: 'Xếp hạng' },
    ...(!isTeacher ? [{ path: '/my-rank', iconDefault: I_Shield, iconHover: I_ShieldCheck, label: 'Huy hiệu' }] : []),
  ];

  const studentRank = calculateRank(studentXP);
  const currentRankAccent = RANK_ACCENTS[studentRank?.currentRank?.id] || {
    light: '#d97706',
    dark: '#fbbf24',
    glow: 'rgba(217, 119, 6, 0.4)'
  };
  const rankColor = theme === 'dark' ? currentRankAccent.dark : currentRankAccent.light;

  return (
    <div className="layout-container">
      <motion.div
        className="app-morph-wrapper"
        initial={false}
        animate={{
          scale: hasEnteredApp ? 1 : 0.97,
          opacity: hasEnteredApp ? 1 : 0
        }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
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
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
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
                <span className="logo-text-top">TOÁN THẦY</span>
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
              {isSidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
              <span className="collapse-text">Thu gọn</span>
            </button>

            <div className="sidebar-menu-label">MENU</div>
          </div>

          <nav className="sidebar-nav">
            <LayoutGroup id="sidebar-nav-group">
              {navItems.map((item) => {
                const allowed = Array.isArray(guestAllowedPaths) ? guestAllowedPaths : DEFAULT_GUEST_ALLOWED_PATHS;
                const isLocked = isActualGuest && !allowed.includes(item.path);
                return (
                  <NavItemRenderer
                    key={item.path}
                    item={item}
                    isLocked={isLocked}
                    onClick={handleNavClick}
                  />
                );
              })}
            </LayoutGroup>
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
                      width: '40px',
                      height: '40px',
                      objectFit: 'cover',
                      backgroundColor: 'white',
                      ...(FRAME_OPTIONS.find(f => f.id === userFrame)?.style || {}),
                    }}
                  />
                </div>

                <div className="sidebar-user-info" style={{ display: 'flex', flexDirection: 'column', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                    {isTeacher ? 'Thầy Công Chức' : (currentStudent?.name || 'Học sinh')}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                    {isTeacher ? 'Quản trị viên' : studentRank.currentRank.name}
                  </span>
                </div>
              </div>

              <button
                className="btn-icon sidebar-logout-btn"
                style={{ color: '#ef4444', flexShrink: 0, padding: '0.4rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-md)' }}
                onClick={logout}
                title="Đăng xuất"
              >
                <LogOut size={18} />
              </button>

            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          <header className="top-header glass">
            <div className="header-left">
              <button
                className="mobile-menu-btn group"
                onClick={() => setIsMobileMenuOpen(true)}
              >
                <AnimatedIcon defaultIcon={I_Menu} hoverIcon={I_X} size={24} />
              </button>

              {/* Mobile Header Logo (Hidden on Desktop) */}
              <div
                className="mobile-header-logo cursor-pointer"
                onClick={() => window.dispatchEvent(new CustomEvent('play_logo_intro'))}
                title="Bấm để phát lại hiệu ứng chào mừng Toán thầy Công Chức"
                style={{ cursor: 'pointer' }}
              >
                <div className="logo-icon" style={{ width: '30px', height: '30px', fontSize: '0.82rem', borderRadius: '8px', flexShrink: 0 }}>LC</div>
                <div className="mobile-header-brand">
                  <span className="mobile-header-eyebrow">Toán thầy Công Chức</span>
                  <span className="mobile-header-page-title">
                    {MOBILE_ROUTE_TITLES[location.pathname] || 'Toán học'}
                  </span>
                </div>
              </div>

              <div className="header-status-group flex items-center" style={{ animation: 'fadeIn 0.3s ease' }}>
                {isTeacher ? (
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, letterSpacing: '0.01em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '1.05rem' }}>⛅</span>
                    <span style={{
                      background: 'linear-gradient(90deg, #4f46e5, #06b6d4)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      textShadow: '0px 2px 4px rgba(79, 70, 229, 0.1)'
                    }}>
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
                      className="flex items-center cursor-pointer group"
                      onClick={() => {
                        const allowed = Array.isArray(guestAllowedPaths) ? guestAllowedPaths : DEFAULT_GUEST_ALLOWED_PATHS;
                        if (isActualGuest && !allowed.includes('/my-rank')) {
                          alert('🔒 Mục này đã được giáo viên tạm khóa đối với chế độ Khách.\nHãy vào mục "Hỏi đáp" để liên hệ Thầy nhé!');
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
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={e => Object.assign(e.currentTarget.style, { transform: 'scale(1.03)' })}
                      onMouseLeave={e => Object.assign(e.currentTarget.style, { transform: 'scale(1)' })}
                    >
                      <img
                        src={studentRank.currentRank.image}
                        alt="Rank"
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          objectFit: 'cover',
                          boxShadow: `0 2px 8px ${currentRankAccent.glow}`,
                          border: `1.5px solid ${rankColor}`,
                          flexShrink: 0
                        }}
                      />
                      <div className="flex items-baseline" style={{ gap: '6px' }}>
                        <span style={{
                          fontSize: '0.88rem',
                          fontWeight: 800,
                          color: rankColor,
                          letterSpacing: '-0.2px',
                          textShadow: theme === 'dark' ? `0 0 10px ${currentRankAccent.glow}` : 'none'
                        }}>
                          {studentRank.currentRank.name}
                        </span>
                        <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                          <strong style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{studentXP}</strong>
                          <span style={{ color: 'var(--text-secondary)', opacity: 0.85 }}>
                            {studentRank.nextRank ? `/${studentRank.nextRank.minXP} XP` : ' XP'}
                          </span>
                        </span>
                      </div>
                    </div>
                    {isStudentPreviewTab && (
                      <span
                        style={{
                          marginLeft: '10px',
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: 'rgba(16, 185, 129, 0.14)',
                          color: '#059669',
                          border: '1px solid rgba(16, 185, 129, 0.35)',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        👁️ Đang kiểm tra tài khoản HS: {currentStudent?.name || currentStudentId}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <HeaderMascotTrack />

            <div className="header-right">
              <div className="header-tools" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginRight: '0.5rem' }}>
                {/* Nút Chuyển Chế độ Học sinh (Mở danh sách lớp & chọn học sinh để đăng nhập xem thử trên tab mới) */}
                {isTeacherAccount && (
                  <button
                    className="btn btn-outline flex items-center justify-center group"
                    style={{
                      width: '38px', height: '38px', padding: 0,
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: isStudent ? 'rgba(16, 185, 129, 0.12)' : 'rgba(99, 102, 241, 0.08)',
                      borderColor: isStudent ? 'rgba(16, 185, 129, 0.5)' : 'rgba(99, 102, 241, 0.3)',
                      color: isStudent ? '#10b981' : 'var(--primary-color)',
                      position: 'relative',
                      boxShadow: isStudent ? '0 0 10px rgba(16, 185, 129, 0.25)' : 'none',
                      transition: 'all 0.2s ease'
                    }}
                    onClick={() => (isStudent ? setRole('teacher') : handleOpenStudentViewPicker())}
                    title={isStudent ? "Đang ở Chế độ Học sinh (Bấm để quay lại Chế độ Giáo viên)" : "Chế độ học sinh (Chọn lớp & học sinh để mở tab đăng nhập kiểm tra)"}
                  >
                    <AnimatedIcon defaultIcon={I_GraduationCap} hoverIcon={I_UserCheck} size={20} />
                    {isStudent && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '1px',
                          right: '1px',
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: '#10b981',
                          border: '1.5px solid var(--surface-color)',
                          boxShadow: '0 0 4px #10b981'
                        }}
                      />
                    )}
                  </button>
                )}

                {/* Nút Mobile Review (Dành riêng cho Giáo viên ở giao diện Giáo viên và không ở trong iframe) */}
                {isTeacher && !isIframe && (
                  <button
                    className="btn btn-outline flex items-center justify-center group hide-on-mobile"
                    style={{
                      width: '38px', height: '38px', padding: 0,
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: 'rgba(99, 102, 241, 0.08)',
                      borderColor: 'rgba(99, 102, 241, 0.3)',
                      color: 'var(--primary-color)'
                    }}
                    onClick={() => setIsMobileReviewOpen(true)}
                    title="Xem trước giao diện điện thoại (Mobile Review)"
                  >
                    <AnimatedIcon defaultIcon={I_Smartphone} hoverIcon={I_Tablet} size={20} />
                  </button>
                )}

                {/* Nút Cài đặt Hệ thống / Giao diện (Hiển thị cho cả Giáo viên và Học sinh) */}
                <button
                  className="btn btn-outline flex items-center justify-center group"
                  style={{
                    width: '38px', height: '38px', padding: 0,
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'rgba(99, 102, 241, 0.08)',
                    borderColor: 'rgba(99, 102, 241, 0.3)',
                    color: 'var(--primary-color)'
                  }}
                  onClick={() => setShowSettingsModal(true)}
                  title={isTeacher ? "Cài đặt hệ thống" : "Cài đặt cỡ chữ giao diện"}
                >
                  <Settings size={20} className="transition-transform duration-500 group-hover:rotate-90" />
                </button>



                {/* Nút Đổi Theme (Giao diện Sáng/Tối) */}
                <button
                  className="btn btn-outline flex items-center justify-center"
                  style={{
                    width: '38px', height: '38px', padding: 0,
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'var(--bg-color)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-secondary)'
                  }}
                  onClick={toggleTheme}
                  title={theme === 'light' ? 'Chuyển sang giao diện Tối' : 'Chuyển sang giao diện Sáng'}
                >
                  <ThemeToggleIcon size={20} isDark={theme === 'light'} />
                </button>
              </div>

              <NotificationBell />

              <button
                className="btn btn-outline flex items-center justify-center group hide-on-mobile"
                style={{
                  width: '38px', height: '38px', padding: 0,
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'rgba(239, 68, 68, 0.08)',
                  borderColor: 'rgba(239, 68, 68, 0.2)',
                  color: '#ef4444',
                  marginLeft: '0.25rem'
                }}
                onClick={logout}
                title="Đăng xuất"
              >
                <LogOut size={18} />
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
        <LayoutGroup id="mobile-bottom-nav-group">
          <nav className="mobile-bottom-nav" aria-label="Điều hướng di động">
            {[
              { path: '/', label: 'Trang chủ', icon: LayoutDashboard },
              { path: '/classes', label: 'Lớp học', icon: Users },
              { path: '/assignments', label: 'Bài tập', icon: BookOpen },
              { path: '/exams', label: 'Thi thử', icon: GraduationCap },
              { path: '/formulas', label: 'Công thức', icon: SquareSigma },
            ].map((item) => {
              const allowed = Array.isArray(guestAllowedPaths) ? guestAllowedPaths : DEFAULT_GUEST_ALLOWED_PATHS;
              const isLocked = isActualGuest && !allowed.includes(item.path);
              const IconComp = item.icon;
              const activeNow = effectiveBottomPath === item.path && !isLocked && !isMobileMenuOpen;
              return (
                <a
                  key={item.path}
                  href={`#${item.path}`}
                  className={`bottom-nav-item ${activeNow ? 'active' : ''} ${isLocked ? 'guest-locked' : ''}`}
                  onClick={(e) => handleBottomNavPress(e, item.path, isLocked)}
                >
                  {activeNow && (
                    <motion.div
                      layoutId="mobile-bottom-active-pill"
                      className="bottom-nav-active-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.78 }}
                    />
                  )}
                  <motion.span
                    className="bottom-nav-icon-wrap"
                    animate={{ scale: activeNow ? 1.06 : 1 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                  >
                    <IconComp size={19} />
                  </motion.span>
                  <span className="bottom-nav-label">{item.label}</span>
                </a>
              );
            })}
            <button
              type="button"
              className={`bottom-nav-item ${isMobileMenuOpen ? 'active' : ''}`}
              onClick={() => setIsMobileMenuOpen(true)}
            >
              {isMobileMenuOpen && (
                <motion.div
                  layoutId="mobile-bottom-active-pill"
                  className="bottom-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.78 }}
                />
              )}
              <motion.span
                className="bottom-nav-icon-wrap"
                animate={{ scale: isMobileMenuOpen ? 1.06 : 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              >
                <Menu size={19} />
              </motion.span>
              <span className="bottom-nav-label">Menu</span>
            </button>
          </nav>
        </LayoutGroup>
      </motion.div>

      {/* Modal Đăng nhập Email */}
      <AnimatedPopup
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        containerStyle={{ maxWidth: '440px' }}
      >
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <div className="logo-icon" style={{ width: '32px', height: '32px', fontSize: '0.85rem' }}>LC</div>
            <h3 style={{ margin: 0 }}>Đăng Nhập Tài Khoản Email</h3>
          </div>
          <button className="btn-icon" onClick={() => setShowLoginModal(false)}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleDoLogin}>
          <div className="modal-body">
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem', marginBottom: '1.25rem' }}>
              <div style={{ fontSize: '0.8rem', color: '#475569', lineHeight: 1.5 }}>
                🔑 <strong>Quy định phân quyền:</strong><br />
                • Chỉ email <strong>{TEACHER_EMAIL}</strong> mới được cấp quyền truy cập vào <strong>Chế độ Giáo viên</strong>.<br />
                • Mọi email khác đăng nhập sẽ ở <strong>Chế độ Học sinh</strong>.
              </div>
            </div>

            <div className="form-group">
              <label>Địa Chỉ Email Của Bạn *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  className="input"
                  style={{ paddingLeft: '2.5rem' }}
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    setLoginError('');
                  }}
                  placeholder="Nhập địa chỉ email của bạn..."
                  required
                  autoFocus
                />
                <Mail size={17} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              </div>
              {loginError && (
                <span style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: '0.35rem', display: 'block' }}>
                  {loginError}
                </span>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setShowLoginModal(false)}>
              Hủy Bỏ
            </button>
            <button type="submit" className="btn btn-primary">
              <LogIn size={16} /> Xác Nhận Đăng Nhập
            </button>
          </div>
        </form>
      </AnimatedPopup>

      {/* Slide Chào mừng Đầu tiên (Landing Modal khi người dùng vào web) */}
      <WelcomeLandingModal
        isOpen={!hasEnteredApp && !(typeof window !== 'undefined' && window.location.href.includes('room='))}
        onClose={() => setHasEnteredApp(true)}
        classesData={classesData}
      />

      {/* Popup chúc mừng thăng hạng */}
      <AnimatePresence>
        {levelUpData && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            style={{
              position: 'fixed',
              bottom: '40px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 9999,
              background: 'white',
              padding: '20px 40px',
              borderRadius: '24px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '20px',
              border: `4px solid ${levelUpData.color}`
            }}
          >
            <div style={{ fontSize: '48px', lineHeight: 1, position: 'relative' }}>
              {levelUpData.baseEmoji}
              {levelUpData.accessoryEmoji && <span style={{ fontSize: '0.5em', position: 'absolute', bottom: 0, right: 0 }}>{levelUpData.accessoryEmoji}</span>}
            </div>
            <div>
              <h2 style={{ margin: 0, color: 'var(--primary-color)', fontSize: '1.2rem' }}>Chúc Mừng Thăng Hạng! 🎉</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Bạn đã đạt cấp <strong>{levelUpData.name}</strong></p>
            </div>
            <button
              onClick={() => setLevelUpData(null)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '8px'
              }}
            >
              <X size={20} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Cài đặt Hệ thống (Chỉ Giáo viên) */}
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: 'rgba(99, 102, 241, 0.12)',
                color: 'var(--primary-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <UserCheck size={19} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.08rem' }}>Kiểm Tra Giao Diện Học Sinh</h3>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Chọn lớp và học sinh để mở tab mới đăng nhập trực tiếp vào tài khoản đó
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flexShrink: 0 }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                  Danh sách lớp ({safeClassesData.length})
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {safeClassesData.map(cls => {
                    const isSelected = selectedClass?.id === cls.id;
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => setPickerClassId(cls.id)}
                        style={{
                          padding: '0.4rem 0.85rem',
                          borderRadius: '9999px',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          border: `1.5px solid ${isSelected ? 'var(--primary-color)' : 'var(--border-color)'}`,
                          backgroundColor: isSelected ? 'var(--primary-color)' : 'var(--bg-color)',
                          color: isSelected ? '#ffffff' : 'var(--text-primary)',
                          transition: 'all 0.15s ease'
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
                <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                <input
                  type="text"
                  className="input"
                  style={{ paddingLeft: '2.4rem' }}
                  placeholder={`Tìm học sinh trong lớp ${selectedClass?.name || ''} (theo tên, mã HS, SĐT)...`}
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Danh sách học sinh */}
              <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.45rem', paddingRight: '4px' }}>
                {filteredStudents.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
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
                          gap: '0.75rem',
                          padding: '0.65rem 0.9rem',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-color)',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'var(--primary-color)';
                          e.currentTarget.style.backgroundColor = 'rgba(99, 102, 241, 0.06)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-color)';
                          e.currentTarget.style.backgroundColor = 'var(--bg-color)';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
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
                            <span style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {stu.name}
                            </span>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                              Mã HS: <strong>{displayCode}</strong>{stu.phone && stu.phone !== displayCode ? ` • SĐT: ${stu.phone}` : ''}
                            </span>
                          </div>
                        </div>

                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--primary-color)',
                            backgroundColor: 'rgba(99, 102, 241, 0.1)',
                            padding: '0.3rem 0.7rem',
                            borderRadius: '9999px',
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
