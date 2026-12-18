import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  ShieldCheck,
  GraduationCap,
  LogIn,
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
  Play,
  ArrowRight,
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

const slideVariants = {
  enter: (dir) => ({
    opacity: 0,
    y: dir >= 0 ? 12 : -12,
  }),
  center: {
    opacity: 1,
    y: 0,
  },
  exit: (dir) => ({
    opacity: 0,
    y: dir >= 0 ? -10 : 10,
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
      setTeacherError('Email không chính xác hoặc không có quyền quản trị giáo viên.');
      return;
    }

    if (!hasTeacherPassword && newPasswordInput.trim()) {
      if (newPasswordInput !== confirmPasswordInput) {
        setTeacherError('Mật khẩu xác nhận không khớp.');
        return;
      }
      setTeacherPassword(newPasswordInput.trim());
    }

    const res = loginWithEmail(TEACHER_EMAIL, teacherPasswordInput.trim() || newPasswordInput.trim());
    if (res.success) {
      alert('Chào mừng Thầy Lê Công Chức đã đăng nhập vào hệ thống.');
      onClose();
    } else {
      setTeacherError(res.message || 'Mật khẩu giáo viên không chính xác.');
    }
  };

  // Xử lý Đổi mật khẩu
  const handleChangePasswordSubmit = (e) => {
    e.preventDefault();
    setTeacherError('');
    setTeacherSuccess('');
    if (newPasswordInput !== confirmPasswordInput) {
      setTeacherError('Mật khẩu mới xác nhận không khớp.');
      return;
    }
    const res = changeTeacherPassword(oldPasswordInput.trim(), newPasswordInput.trim());
    if (res.success) {
      setTeacherSuccess('Đổi mật khẩu thành công.');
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
      setTeacherSuccess('Đã xóa mật khẩu bảo vệ thành công.');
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
      setStudentError('Vui lòng chọn lớp học của bạn trước.');
      return;
    }
    if (!selectedStudentId) {
      setStudentError('Vui lòng chọn họ tên của bạn trong danh sách lớp.');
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
        'Mã học sinh hoặc số điện thoại chưa chính xác.\nVui lòng nhập đúng thông tin đã đăng ký với Thầy Lê Công Chức.'
      );
      return;
    }

    selectEnrolledStudent(selectedStudentId, selectedClassId);
    alert(`Xác thực thành công. Chào mừng ${targetStudent.name} (${currentClassObj.name}) vào học.`);
    onClose();
  };

  const currentClassObj = classesData.find((c) => c.id === selectedClassId) || classesData[0];
  const classStudents = currentClassObj?.students || [];

  const renderSlideBody = () => {
    switch (SLIDES[activeIndex]?.id) {
      case 'hero':
        return (
          <div className="lp-hero-split">
            <div className="lp-hero-copy">
              <div className="welcome-eyebrow">Toán thầy Chức · Lớp 10, 11, 12 &amp; VACT</div>

              <h1 className="welcome-main-title">
                Kỷ luật mỗi ngày, <br />
                làm chủ phòng thi
              </h1>

              <p className="welcome-subtext">
                Hệ thống luyện đề cấu trúc 2025+, học liệu 2D/3D trực quan và theo dõi tiến độ từng buổi học cùng Thầy Lê Công Chức.
              </p>

              <div className="welcome-actions-group">
                <button
                  type="button"
                  className="welcome-btn-primary"
                  onClick={() => setModalStep('student_select')}
                >
                  <GraduationCap size={17} strokeWidth={1.75} />
                  <span>Đăng nhập học sinh</span>
                </button>

                <button
                  type="button"
                  className="welcome-btn-secondary"
                  onClick={() => {
                    setTeacherError('');
                    setModalStep('google_teacher');
                  }}
                >
                  <ShieldCheck size={17} strokeWidth={1.6} />
                  <span>Giáo viên</span>
                </button>
              </div>

              <div className="welcome-guest-link">
                <button type="button" onClick={handleGuestEntry}>
                  <span>Học thử không cần tài khoản</span>
                  <ArrowRight size={14} strokeWidth={1.75} />
                </button>
              </div>

              <div className="lp-hero-schools">
                <div
                  className="lp-school-item"
                  title="Trường Trung học Thực hành - ĐH Sư phạm TP.HCM (THTH)"
                >
                  <img
                    src={`${import.meta.env.BASE_URL}logos/logo_thth.jpg`}
                    alt="Logo Trường THTH"
                  />
                  <span>THTH — ĐH Sư phạm TP.HCM</span>
                </div>
                <div className="lp-school-item" title="Trung tâm Tri thức NP">
                  <img
                    src={`${import.meta.env.BASE_URL}logos/logo_np_v2.jpg`}
                    alt="Logo Trung tâm NP"
                  />
                  <span>Trung tâm Tri thức NP</span>
                </div>
              </div>
            </div>

            <div className="lp-hero-preview" aria-label="Xem trước giao diện học tập">
              <div className="lp-preview-window">
                <div className="lp-preview-topbar">
                  <div className="lp-preview-title">
                    <span className="lp-preview-dot" />
                    <span>Phòng luyện đề 2025+ · Toán 12</span>
                  </div>
                  <span className="lp-preview-meta">45 phút · 22 câu</span>
                </div>

                <div className="lp-preview-question">
                  <div className="lp-preview-q-head">
                    <span>Câu 14 · Khảo sát hàm số</span>
                    <span>Mức độ: Vận dụng</span>
                  </div>
                  <p className="lp-preview-q-text">
                    Tìm giá trị thực của tham số m để hàm số y = x³ − 3mx + 2 đạt cực đại tại x = 1.
                  </p>
                  <div className="lp-preview-choices">
                    <div className="lp-preview-choice is-selected">
                      <span className="lp-choice-key">A</span>
                      <span>m = 1</span>
                    </div>
                    <div className="lp-preview-choice">
                      <span className="lp-choice-key">B</span>
                      <span>m = −1</span>
                    </div>
                    <div className="lp-preview-choice">
                      <span className="lp-choice-key">C</span>
                      <span>m = 0</span>
                    </div>
                    <div className="lp-preview-choice">
                      <span className="lp-choice-key">D</span>
                      <span>m = 2</span>
                    </div>
                  </div>
                </div>

                <div className="lp-preview-chart-block">
                  <div className="lp-preview-chart-head">
                    <span>Biến thiên điểm thi thử</span>
                    <span className="lp-preview-score">
                      <strong>8.8</strong>
                      <span className="lp-preview-delta">+1.6 so với đề đầu</span>
                    </span>
                  </div>
                  <svg viewBox="0 0 280 68" className="lp-preview-svg" aria-hidden="true">
                    <line x1="0" y1="16" x2="280" y2="16" className="lp-svg-grid" />
                    <line x1="0" y1="36" x2="280" y2="36" className="lp-svg-grid" />
                    <line x1="0" y1="56" x2="280" y2="56" className="lp-svg-grid" />
                    <path
                      d="M 12 52 C 56 48, 72 42, 102 38 C 136 34, 158 26, 192 22 C 224 18, 246 14, 268 12"
                      fill="none"
                      className="lp-svg-line"
                    />
                    <circle cx="12" cy="52" r="3" className="lp-svg-point-muted" />
                    <circle cx="102" cy="38" r="3" className="lp-svg-point-muted" />
                    <circle cx="192" cy="22" r="3" className="lp-svg-point-muted" />
                    <circle cx="268" cy="12" r="4" className="lp-svg-point-active" />
                  </svg>
                </div>

                <div className="lp-preview-links">
                  <button type="button" className="lp-preview-row" onClick={() => goToSlide(1)}>
                    <span className="lp-preview-row-left">
                      <Play size={14} strokeWidth={1.6} />
                      <span>Video giới thiệu lớp học</span>
                    </span>
                    <span className="lp-preview-row-meta">1:18</span>
                  </button>
                  <button type="button" className="lp-preview-row" onClick={() => goToSlide(5)}>
                    <span className="lp-preview-row-left">
                      <CalendarDays size={14} strokeWidth={1.6} />
                      <span>Thời khóa biểu giảng dạy</span>
                    </span>
                    <span className="lp-preview-row-meta">Lớp 10–12</span>
                  </button>
                  <button type="button" className="lp-preview-row" onClick={() => goToSlide(6)}>
                    <span className="lp-preview-row-left">
                      <PhoneCall size={14} strokeWidth={1.6} />
                      <span>Liên hệ tư vấn xếp lớp</span>
                    </span>
                    <span className="lp-preview-row-meta">Zalo</span>
                  </button>
                </div>
              </div>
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
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Nền lưới kẻ vở toán học tinh tế, tĩnh */}
          <div className="lp-ambient-layer" aria-hidden="true">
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

          {/* Khung slide 100dvh */}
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
                  duration: shouldReduceMotion ? 0.16 : 0.32,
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
                      placeholder="Số điện thoại hoặc mã học sinh"
                      required
                    />
                  </div>

                  {studentError && (
                    <div className="error-banner" style={{ whiteSpace: 'pre-line' }}>
                      <AlertCircle size={16} />
                      <span>{studentError}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '20px', gap: '12px' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setModalStep('landing')}>
                      Quay lại
                    </button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                      <CheckCircle2 size={16} /> Xác thực &amp; vào học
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldCheck size={18} strokeWidth={1.6} />
                    <h3>Đăng nhập giáo viên</h3>
                  </div>
                  <button type="button" className="btn-icon" onClick={() => setModalStep('landing')}>
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleTeacherGoogleLogin} className="step-body">
                  <div className="form-group">
                    <label>Email Google giáo viên *</label>
                    <input
                      type="email"
                      className="input"
                      value={teacherEmailInput}
                      onChange={(e) => {
                        setTeacherEmailInput(e.target.value);
                        setTeacherError('');
                      }}
                      placeholder="Email giáo viên"
                      required
                      autoFocus
                    />
                  </div>

                  {hasTeacherPassword ? (
                    <div className="form-group">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <label style={{ margin: 0 }}>Mật khẩu giáo viên *</label>
                        <button
                          type="button"
                          style={{ fontSize: '12px', color: 'var(--lp-text-muted)', padding: 0, textDecoration: 'underline', cursor: 'pointer', border: 'none', background: 'none' }}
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
                          placeholder="Mật khẩu"
                          required
                        />
                        <button
                          type="button"
                          className="btn-icon"
                          style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', padding: '4px' }}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="form-group" style={{ background: 'var(--lp-surface-soft)', padding: '12px', borderRadius: '10px', border: '1px solid var(--lp-border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', fontWeight: 500, fontSize: '13px' }}>
                        <KeyRound size={15} />
                        <span>Tạo mật khẩu bảo vệ (lần đầu, tùy chọn)</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <input
                          type="password"
                          className="input"
                          value={newPasswordInput}
                          onChange={(e) => {
                            setNewPasswordInput(e.target.value);
                            setTeacherError('');
                          }}
                          placeholder="Mật khẩu mới (nếu muốn)"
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
                            placeholder="Nhập lại mật khẩu"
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

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '20px', gap: '12px' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setModalStep('landing')}>
                      Quay lại
                    </button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                      <LogIn size={16} /> Tiếp tục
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
