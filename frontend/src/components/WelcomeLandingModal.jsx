import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  ShieldCheck,
  GraduationCap,
  LogIn,
  Sparkles,
  X,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  Trash2,
  CalendarDays,
  PhoneCall,
  PlayCircle,
} from 'lucide-react';
import { useRole, TEACHER_EMAIL } from '../context/RoleContext';
import { useSlideNavigation } from '../hooks/useSlideNavigation';
import {
  DEFAULT_TEACHER_PROFILE,
  DEFAULT_TEACHING_SCHEDULE,
  getTeacherProfile,
  getTeachingSchedule,
  subscribeToTeacherProfile,
  subscribeToTeachingSchedule,
} from '../services/landingService';
import { getSetting, subscribeToSetting } from '../services/settingService';
import LandingNavbar from './landing/LandingNavbar';
import LandingSlideRail from './landing/LandingSlideRail';
import TeacherVideoSection from './landing/TeacherVideoSection';
import EcosystemSection from './landing/EcosystemSection';
import MaterialsSection from './landing/MaterialsSection';
import AppShowcaseSection from './landing/AppShowcaseSection';
import ScheduleSection from './landing/ScheduleSection';
import ContactSection from './landing/ContactSection';
import InfographicLightbox from './landing/InfographicLightbox';
import './WelcomeLandingModal.css';

const DEFAULT_SOCIAL_LINKS = {
  zalo: 'https://zalo.me/0859679132',
  facebook: 'https://facebook.com/lchwcs37',
  youtube: 'https://youtube.com/@toanthaychuc',
};

const SLIDES = [
  { id: 'hero', shortLabel: 'Trang chủ' },
  { id: 'teacher', shortLabel: 'Giới thiệu' },
  { id: 'ecosystem', shortLabel: 'Hệ sinh thái' },
  { id: 'materials', shortLabel: 'Tài liệu' },
  { id: 'app', shortLabel: 'Ứng dụng' },
  { id: 'schedule', shortLabel: 'Thời khóa biểu' },
  { id: 'contact', shortLabel: 'Liên hệ' },
];

// Tọa độ nội suy cho 2 khối ánh sáng Aura morph theo từng tab
const AURA_STATES = [
  { cobalt: { x: '22%', y: '-18%', scale: 1.05 }, emerald: { x: '62%', y: '56%', scale: 0.9 } },
  { cobalt: { x: '58%', y: '10%', scale: 1.0 }, emerald: { x: '8%', y: '52%', scale: 1.05 } },
  { cobalt: { x: '10%', y: '8%', scale: 0.95 }, emerald: { x: '60%', y: '16%', scale: 1.15 } },
  { cobalt: { x: '56%', y: '-8%', scale: 1.1 }, emerald: { x: '14%', y: '58%', scale: 1.0 } },
  { cobalt: { x: '26%', y: '12%', scale: 1.12 }, emerald: { x: '66%', y: '48%', scale: 1.05 } },
  { cobalt: { x: '64%', y: '18%', scale: 0.98 }, emerald: { x: '12%', y: '22%', scale: 1.1 } },
  { cobalt: { x: '18%', y: '34%', scale: 1.05 }, emerald: { x: '60%', y: '14%', scale: 1.12 } },
];

const slideVariants = {
  enter: (dir) => ({
    opacity: 0,
    y: dir >= 0 ? '6vh' : '-6vh',
    scale: 1.035,
    filter: 'blur(8px)',
  }),
  center: {
    opacity: 1,
    y: '0vh',
    scale: 1,
    filter: 'blur(0px)',
  },
  exit: (dir) => ({
    opacity: 0,
    y: dir >= 0 ? '-5vh' : '5vh',
    scale: 0.94,
    filter: 'blur(8px)',
  }),
};

const reducedVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
};

const WelcomeLandingModal = ({ isOpen, onClose, classesData = [], isRevisitMode = false }) => {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const {
    isTeacher,
    loginWithEmail,
    loginAsGuest,
    selectEnrolledStudent,
    hasTeacherPassword,
    setTeacherPassword,
    changeTeacherPassword,
    removeTeacherPassword,
  } = useRole();

  // Mode: 'landing' | 'student_select' | 'google_teacher' | 'manage_password'
  const [modalStep, setModalStep] = useState('landing');
  const [teacherEmailInput, setTeacherEmailInput] = useState('');
  const [teacherPasswordInput, setTeacherPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [oldPasswordInput, setOldPasswordInput] = useState('');
  const [teacherError, setTeacherError] = useState('');
  const [teacherSuccess, setTeacherSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentCodeInput, setStudentCodeInput] = useState('');
  const [studentError, setStudentError] = useState('');

  // Landing showcase state
  const [landingTheme, setLandingTheme] = useState(() => {
    try {
      return localStorage.getItem('edumanager_landing_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [teacherProfile, setTeacherProfile] = useState(DEFAULT_TEACHER_PROFILE);
  const [scheduleList, setScheduleList] = useState(DEFAULT_TEACHING_SCHEDULE);
  const [socialLinks, setSocialLinks] = useState(DEFAULT_SOCIAL_LINKS);
  const [activeInfographic, setActiveInfographic] = useState(null);
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);

  const isRoomEntry = typeof window !== 'undefined' && window.location.href.includes('room=');
  const isNavLocked =
    modalStep !== 'landing' || Boolean(activeInfographic) || isSubModalOpen;

  const { containerRef, activeIndex, direction, goToSlide, goNext, goPrev } =
    useSlideNavigation({
      totalSlides: SLIDES.length,
      isEnabled: isOpen && !isRoomEntry,
      isLocked: isNavLocked,
    });

  useEffect(() => {
    if (!isOpen) {
      setModalStep('landing');
      setActiveInfographic(null);
      setIsSubModalOpen(false);
    }
  }, [isOpen]);

  const handleToggleLandingTheme = useCallback(() => {
    setLandingTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('edumanager_landing_theme', next);
      } catch {}
      return next;
    });
  }, []);

  // Đồng bộ dữ liệu Hồ sơ giáo viên, Thời khóa biểu & Liên hệ từ Supabase
  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;

    const loadAll = (force = false) => {
      getTeacherProfile(force).then((p) => {
        if (active && p) setTeacherProfile(p);
      }).catch(() => {});

      getTeachingSchedule(force).then((list) => {
        if (active && Array.isArray(list)) setScheduleList(list);
      }).catch(() => {});

      getSetting('social_links', DEFAULT_SOCIAL_LINKS, force).then((links) => {
        if (active && links && typeof links === 'object') {
          setSocialLinks({ ...DEFAULT_SOCIAL_LINKS, ...links });
        }
      }).catch(() => {});
    };

    loadAll(false);
    loadAll(true);

    const unsubProfile = subscribeToTeacherProfile(() => loadAll(true));
    const unsubSchedule = subscribeToTeachingSchedule(() => loadAll(true));
    const unsubSocial = subscribeToSetting('social_links', () => loadAll(true));

    return () => {
      active = false;
      unsubProfile();
      unsubSchedule();
      unsubSocial();
    };
  }, [isOpen]);

  // Xử lý học sinh chọn "Học mà không cần đăng nhập"
  const handleGuestEntry = () => {
    if (!isRevisitMode) {
      loginAsGuest();
    }
    navigate('/exams');
    onClose();
  };

  // Xử lý Giáo viên đăng nhập bằng Google (kèm kiểm tra mật khẩu)
  const handleTeacherGoogleLogin = (e) => {
    e.preventDefault();
    setTeacherError('');
    setTeacherSuccess('');
    const email = teacherEmailInput.trim().toLowerCase();
    if (email !== TEACHER_EMAIL.toLowerCase()) {
      setTeacherError('⛔ Email không chính xác hoặc không có quyền quản trị Giáo viên!');
      return;
    }

    if (!hasTeacherPassword && newPasswordInput.trim()) {
      if (newPasswordInput !== confirmPasswordInput) {
        setTeacherError('Mật khẩu xác nhận không khớp!');
        return;
      }
      setTeacherPassword(newPasswordInput.trim());
    }

    const res = loginWithEmail(TEACHER_EMAIL, teacherPasswordInput.trim() || newPasswordInput.trim());
    if (res.success) {
      alert('🎉 Chào mừng Thầy Lê Công Chức đã đăng nhập vào hệ thống!');
      onClose();
    } else {
      setTeacherError(res.message || 'Mật khẩu giáo viên không chính xác!');
    }
  };

  // Xử lý Đổi mật khẩu
  const handleChangePasswordSubmit = (e) => {
    e.preventDefault();
    setTeacherError('');
    setTeacherSuccess('');
    if (newPasswordInput !== confirmPasswordInput) {
      setTeacherError('Mật khẩu mới xác nhận không khớp!');
      return;
    }
    const res = changeTeacherPassword(oldPasswordInput.trim(), newPasswordInput.trim());
    if (res.success) {
      setTeacherSuccess('🎉 Đổi mật khẩu thành công!');
      setOldPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setTimeout(() => setModalStep('google_teacher'), 1200);
    } else {
      setTeacherError(res.message);
    }
  };

  // Xử lý Xóa mật khẩu
  const handleRemovePasswordSubmit = (e) => {
    e.preventDefault();
    setTeacherError('');
    setTeacherSuccess('');
    const res = removeTeacherPassword(oldPasswordInput.trim());
    if (res.success) {
      setTeacherSuccess('🎉 Đã xóa mật khẩu bảo vệ thành công!');
      setOldPasswordInput('');
      setTimeout(() => setModalStep('google_teacher'), 1200);
    } else {
      setTeacherError(res.message);
    }
  };

  // Xử lý học sinh trong danh sách lớp xác nhận danh tính & đối chiếu Mã học sinh
  const handleStudentSelectConfirm = (e) => {
    e.preventDefault();
    if (!selectedClassId) {
      setStudentError('Vui lòng chọn Lớp Học của bạn trước!');
      return;
    }
    if (!selectedStudentId) {
      setStudentError('Vui lòng chọn tên học sinh của bạn trong danh sách lớp!');
      return;
    }

    const currentClassObj = classesData.find((c) => c.id === selectedClassId) || classesData[0];
    const targetStudent = currentClassObj?.students?.find((s) => s.id === selectedStudentId);

    const inputCode = studentCodeInput.trim().replace(/\s+/g, '');
    const studentId = (targetStudent.id || '').trim().toUpperCase();
    const studentPhone = (targetStudent.phone || '').trim().replace(/\s+/g, '');

    const classPrefix = `${currentClassObj.id.toUpperCase()}_`;
    const realStudentId = studentId.startsWith(classPrefix)
      ? studentId.replace(classPrefix, '')
      : studentId;

    const isCodeMatch =
      inputCode.toUpperCase() === studentId ||
      inputCode.toUpperCase() === realStudentId ||
      (studentPhone && inputCode === studentPhone) ||
      (studentPhone && inputCode.replace(/^0/, '') === studentPhone.replace(/^0/, '')) ||
      inputCode === targetStudent.id;

    if (!isCodeMatch) {
      setStudentError(
        '❌ Mã học sinh / Số điện thoại không chính xác!\nVui lòng nhập đúng Số điện thoại (Mã học sinh) đã đăng ký với Thầy Lê Công Chức.'
      );
      return;
    }

    selectEnrolledStudent(selectedStudentId, selectedClassId);
    alert(`🎉 Xác thực thành công! Chào mừng ${targetStudent.name} (${currentClassObj.name}) vào học.`);
    onClose();
  };

  const currentClassObj = classesData.find((c) => c.id === selectedClassId) || classesData[0];
  const classStudents = currentClassObj?.students || [];
  const currentAura = AURA_STATES[activeIndex] || AURA_STATES[0];

  const renderSlideBody = () => {
    switch (SLIDES[activeIndex]?.id) {
      case 'hero':
        return (
          <div className="welcome-slide-content">
            <div className="welcome-logos-pill">
              <div className="welcome-logo-badge">
                <span>LC</span>
              </div>
              <div className="welcome-logos-divider" />
              <div className="welcome-school-logos">
                <div
                  className="school-logo-item logo-red-wrapper"
                  title="Trường Trung học Thực hành - ĐH Sư phạm TP.HCM (THTH)"
                >
                  <img
                    src={`${import.meta.env.BASE_URL}logos/logo_thth.jpg`}
                    alt="Logo Trường THTH"
                    className="school-logo-img"
                  />
                </div>
                <div className="school-logo-item logo-blue-wrapper" title="Trung tâm Tri thức NP">
                  <img
                    src={`${import.meta.env.BASE_URL}logos/logo_np_v2.jpg`}
                    alt="Logo Trung tâm NP"
                    className="school-logo-img"
                  />
                </div>
              </div>
            </div>

            <div className="welcome-eyebrow">
              <Sparkles size={16} />
              <span>Toán thầy Chức</span>
            </div>

            <h1 className="welcome-main-title">
              Kỷ luật mỗi ngày <br />
              Làm chủ phòng thi
            </h1>

            <p className="welcome-subtext">
              Nền tảng rèn luyện kỷ luật và nâng cao kỹ năng giải toán dành cho học sinh lớp 10 · 11 · 12 &amp; luyện thi Đánh giá năng lực.
            </p>

            <div className="welcome-actions-group">
              <button
                type="button"
                className="welcome-btn-primary"
                onClick={() => setModalStep('student_select')}
              >
                <span className="google-icon-wrapper-small">
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                </span>
                <span>Đăng nhập Học sinh</span>
              </button>

              <button
                type="button"
                className="welcome-btn-secondary"
                onClick={() => {
                  setTeacherError('');
                  setModalStep('google_teacher');
                }}
              >
                <ShieldCheck size={18} />
                <span>Giáo viên</span>
              </button>
            </div>

            <div className="welcome-guest-link">
              <button type="button" onClick={handleGuestEntry}>
                Học thử không cần tài khoản <span>&rarr;</span>
              </button>
            </div>

            <div className="lp-hero-quick-links">
              <button type="button" className="lp-chip-btn" onClick={() => goToSlide(1)}>
                <PlayCircle size={14} style={{ color: '#f59e0b' }} />
                <span>Xem video giới thiệu</span>
              </button>
              <button type="button" className="lp-chip-btn" onClick={() => goToSlide(5)}>
                <CalendarDays size={14} style={{ color: 'var(--lp-emerald)' }} />
                <span>Thời khóa biểu giảng dạy</span>
              </button>
              <button type="button" className="lp-chip-btn" onClick={() => goToSlide(6)}>
                <PhoneCall size={14} style={{ color: '#60a5fa' }} />
                <span>Liên hệ Giáo viên</span>
              </button>
            </div>
          </div>
        );

      case 'teacher':
        return (
          <TeacherVideoSection
            profile={teacherProfile}
            onProfileChange={setTeacherProfile}
            isTeacher={isTeacher}
            isActive={activeIndex === 1}
            onJumpSchedule={() => goToSlide(5)}
            onJumpContact={() => goToSlide(6)}
            onModalStateChange={setIsSubModalOpen}
          />
        );

      case 'ecosystem':
        return <EcosystemSection onOpenInfographic={setActiveInfographic} />;

      case 'materials':
        return <MaterialsSection onOpenInfographic={setActiveInfographic} />;

      case 'app':
        return (
          <AppShowcaseSection
            onOpenInfographic={setActiveInfographic}
            onTryGuest={handleGuestEntry}
          />
        );

      case 'schedule':
        return (
          <ScheduleSection
            scheduleList={scheduleList}
            onScheduleChange={setScheduleList}
            isTeacher={isTeacher}
            zaloUrl={socialLinks.zalo}
            onJumpContact={() => goToSlide(6)}
            onModalStateChange={setIsSubModalOpen}
          />
        );

      case 'contact':
        return (
          <ContactSection
            profile={teacherProfile}
            socialLinks={socialLinks}
            onJumpTop={() => goToSlide(0)}
            onOpenLogin={() => setModalStep('student_select')}
            isRevisitMode={isRevisitMode}
            onReturnToApp={onClose}
          />
        );

      default:
        return null;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && !isRoomEntry && (
        <motion.div
          ref={containerRef}
          className="welcome-overlay"
          data-landing-theme={landingTheme}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Lớp 1: Nền ánh sáng Aura biến hình mượt giữa các tab */}
          <div className="lp-ambient-layer" aria-hidden="true">
            <motion.div
              className="lp-aura-orb lp-aura-cobalt"
              animate={{
                left: currentAura.cobalt.x,
                top: currentAura.cobalt.y,
                scale: currentAura.cobalt.scale,
              }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.div
              className="lp-aura-orb lp-aura-emerald"
              animate={{
                left: currentAura.emerald.x,
                top: currentAura.emerald.y,
                scale: currentAura.emerald.scale,
              }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            />
            <div className="lp-grid-pattern" />
          </div>

          {/* Thanh điều hướng cố định phía trên */}
          <LandingNavbar
            slides={SLIDES}
            activeIndex={activeIndex}
            onSelectSlide={goToSlide}
            landingTheme={landingTheme}
            onToggleTheme={handleToggleLandingTheme}
            isRevisitMode={isRevisitMode}
            onOpenLogin={() => setModalStep('student_select')}
            onReturnToApp={onClose}
          />

          {/* Lớp 2 & 3: Khung Morph Slide 100dvh */}
          <div className="lp-stage-viewport">
            <AnimatePresence mode="sync" custom={direction} initial={false}>
              <motion.section
                key={SLIDES[activeIndex].id}
                className="lp-slide-frame"
                custom={direction}
                variants={shouldReduceMotion ? reducedVariants : slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  duration: shouldReduceMotion ? 0.2 : 0.54,
                  ease: [0.22, 1, 0.36, 1],
                }}
                aria-label={SLIDES[activeIndex].shortLabel}
              >
                {renderSlideBody()}
              </motion.section>
            </AnimatePresence>
          </div>

          {/* Thanh tiến trình chấm bên phải & chỉ dẫn đáy */}
          <LandingSlideRail
            slides={SLIDES}
            activeIndex={activeIndex}
            onSelectSlide={goToSlide}
            onPrev={goPrev}
            onNext={goNext}
          />

          {/* Lightbox xem Infographic gốc */}
          <InfographicLightbox
            infographic={activeInfographic}
            onClose={() => setActiveInfographic(null)}
          />

          {/* Auth Modals (Giữ nguyên 100% logic phân quyền & kiểm tra mật khẩu) */}
          {modalStep === 'student_select' && (
            <div className="lp-modal-backdrop" onClick={() => setModalStep('landing')}>
              <div className="welcome-step-card" onClick={(e) => e.stopPropagation()}>
                <div className="step-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <GraduationCap size={21} />
                    <h3>Chọn Lớp &amp; Họ Tên Học Sinh</h3>
                  </div>
                  <button type="button" className="btn-icon" onClick={() => setModalStep('landing')}>
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleStudentSelectConfirm} className="step-body">
                  <p style={{ fontSize: '0.84rem', color: 'var(--lp-text-muted)', margin: '0 0 0.9rem 0' }}>
                    Vui lòng chọn lớp bạn đang theo học và tên của bạn để theo dõi tiến độ và nhận bài tập riêng:
                  </p>

                  <div className="form-group">
                    <label>1. Chọn Lớp Học:</label>
                    <select
                      className="input"
                      value={selectedClassId}
                      onChange={(e) => {
                        setSelectedClassId(e.target.value);
                        setSelectedStudentId('');
                        setStudentCodeInput('');
                        setStudentError('');
                      }}
                    >
                      <option value="">-- Chọn Lớp Học --</option>
                      {classesData.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} - {cls.schoolFullName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>2. Chọn Họ và Tên Của Bạn Trong Lớp:</label>
                    <select
                      className="input"
                      value={selectedStudentId}
                      onChange={(e) => {
                        setSelectedStudentId(e.target.value);
                        setStudentError('');
                      }}
                      required
                    >
                      <option value="">
                        {classStudents.length === 0
                          ? '-- Lớp chưa có học sinh (Chờ GV nhập danh sách) --'
                          : '-- Nhấn để chọn học sinh --'}
                      </option>
                      {classStudents.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} {st.note ? `(${st.note})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>3. Nhập Mã Học Sinh / Số Điện Thoại *:</label>
                    <input
                      type="text"
                      className="input"
                      style={{ fontFamily: 'monospace', letterSpacing: '0.05em', fontWeight: 600 }}
                      value={studentCodeInput}
                      onChange={(e) => {
                        setStudentCodeInput(e.target.value);
                        setStudentError('');
                      }}
                      placeholder="Nhập số điện thoại của bạn..."
                      required
                    />
                  </div>

                  {studentError && (
                    <div className="error-banner" style={{ whiteSpace: 'pre-line' }}>
                      <AlertCircle size={16} />
                      <span>{studentError}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1.25rem', gap: '0.75rem' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setModalStep('landing')}>
                      Quay Lại
                    </button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                      <CheckCircle2 size={16} /> Xác Thực &amp; Vào Học
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {modalStep === 'google_teacher' && (
            <div className="lp-modal-backdrop" onClick={() => setModalStep('landing')}>
              <div className="welcome-step-card" onClick={(e) => e.stopPropagation()}>
                <div className="step-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ShieldCheck size={21} />
                    <h3>Đăng Nhập Google Giáo Viên</h3>
                  </div>
                  <button type="button" className="btn-icon" onClick={() => setModalStep('landing')}>
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleTeacherGoogleLogin} className="step-body">
                  <div className="form-group">
                    <label>Địa Chỉ Email Google Giáo Viên *</label>
                    <input
                      type="email"
                      className="input"
                      value={teacherEmailInput}
                      onChange={(e) => {
                        setTeacherEmailInput(e.target.value);
                        setTeacherError('');
                      }}
                      placeholder="Nhập email Google của giáo viên..."
                      required
                      autoFocus
                    />
                  </div>

                  {hasTeacherPassword ? (
                    <div className="form-group">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                        <label style={{ margin: 0 }}>Mật Khẩu Giáo Viên *</label>
                        <button
                          type="button"
                          style={{ fontSize: '0.75rem', color: 'var(--lp-text-muted)', padding: 0, textDecoration: 'underline', cursor: 'pointer', border: 'none', background: 'none' }}
                          onClick={() => {
                            setTeacherError('');
                            setTeacherSuccess('');
                            setOldPasswordInput('');
                            setNewPasswordInput('');
                            setConfirmPasswordInput('');
                            setModalStep('manage_password');
                          }}
                        >
                          Đổi / Xóa mật khẩu
                        </button>
                      </div>
                      <div style={{ position: 'relative' }}>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          className="input"
                          value={teacherPasswordInput}
                          onChange={(e) => {
                            setTeacherPasswordInput(e.target.value);
                            setTeacherError('');
                          }}
                          placeholder="Nhập mật khẩu của thầy..."
                          required
                        />
                        <button
                          type="button"
                          className="btn-icon"
                          style={{ position: 'absolute', right: '0.45rem', top: '50%', transform: 'translateY(-50%)', padding: '0.25rem' }}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="form-group" style={{ background: 'var(--lp-surface-soft)', padding: '0.85rem', borderRadius: '12px', border: '1px solid var(--lp-border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.825rem' }}>
                        <KeyRound size={15} />
                        <span>Tạo Mật Khẩu Bảo Vệ (Lần đầu - Tùy chọn)</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <input
                          type="password"
                          className="input"
                          value={newPasswordInput}
                          onChange={(e) => {
                            setNewPasswordInput(e.target.value);
                            setTeacherError('');
                          }}
                          placeholder="Đặt mật khẩu mới (nếu muốn)..."
                        />
                        {newPasswordInput && (
                          <input
                            type="password"
                            className="input"
                            value={confirmPasswordInput}
                            onChange={(e) => {
                              setConfirmPasswordInput(e.target.value);
                              setTeacherError('');
                            }}
                            placeholder="Nhập lại mật khẩu để xác nhận..."
                            required
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {teacherError && (
                    <div className="error-banner">
                      <AlertCircle size={16} />
                      <span>{teacherError}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1.25rem', gap: '0.75rem' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setModalStep('landing')}>
                      Quay Lại
                    </button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                      <LogIn size={16} /> Tiếp Tục Với Google
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {modalStep === 'manage_password' && (
            <div className="lp-modal-backdrop" onClick={() => setModalStep('google_teacher')}>
              <div className="welcome-step-card" onClick={(e) => e.stopPropagation()}>
                <div className="step-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <KeyRound size={21} />
                    <h3>Quản Lý Mật Khẩu Giáo Viên</h3>
                  </div>
                  <button type="button" className="btn-icon" onClick={() => setModalStep('google_teacher')}>
                    <X size={18} />
                  </button>
                </div>

                <div className="step-body">
                  <form
                    onSubmit={handleChangePasswordSubmit}
                    style={{ marginBottom: '1.25rem', paddingBottom: '1.1rem', borderBottom: '1px solid var(--lp-border)' }}
                  >
                    <h4 style={{ margin: '0 0 0.7rem 0', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <RefreshCw size={15} /> 1. Đổi Mật Khẩu Mới
                    </h4>
                    <div className="form-group">
                      <label>Mật khẩu hiện tại *</label>
                      <input
                        type="password"
                        className="input"
                        value={oldPasswordInput}
                        onChange={(e) => setOldPasswordInput(e.target.value)}
                        placeholder="Nhập mật khẩu hiện tại..."
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Mật khẩu mới *</label>
                      <input
                        type="password"
                        className="input"
                        value={newPasswordInput}
                        onChange={(e) => setNewPasswordInput(e.target.value)}
                        placeholder="Nhập mật khẩu mới..."
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Xác nhận mật khẩu mới *</label>
                      <input
                        type="password"
                        className="input"
                        value={confirmPasswordInput}
                        onChange={(e) => setConfirmPasswordInput(e.target.value)}
                        placeholder="Nhập lại mật khẩu mới..."
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                      <CheckCircle2 size={16} /> Lưu Mật Khẩu Mới
                    </button>
                  </form>

                  <form onSubmit={handleRemovePasswordSubmit}>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#f87171', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Trash2 size={15} /> 2. Xóa Mật Khẩu
                    </h4>
                    <div className="form-group">
                      <input
                        type="password"
                        className="input"
                        value={oldPasswordInput}
                        onChange={(e) => setOldPasswordInput(e.target.value)}
                        placeholder="Nhập mật khẩu hiện tại để xóa..."
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn"
                      style={{ width: '100%', background: 'rgba(239, 68, 68, 0.14)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)' }}
                    >
                      <Trash2 size={16} /> Xác Nhận Xóa Mật Khẩu
                    </button>
                  </form>

                  {teacherError && (
                    <div className="error-banner">
                      <AlertCircle size={16} />
                      <span>{teacherError}</span>
                    </div>
                  )}

                  {teacherSuccess && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        background: 'var(--lp-emerald-soft)',
                        color: 'var(--lp-emerald)',
                        padding: '0.75rem',
                        borderRadius: '10px',
                        marginTop: '0.85rem',
                        fontSize: '0.84rem',
                      }}
                    >
                      <CheckCircle2 size={16} />
                      <span>{teacherSuccess}</span>
                    </div>
                  )}

                  <div style={{ marginTop: '1rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                      onClick={() => setModalStep('google_teacher')}
                    >
                      Quay Lại Đăng Nhập
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default WelcomeLandingModal;
