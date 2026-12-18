import React, { createContext, useContext, useState, useEffect } from 'react';
import { processDailyLogin } from '../services/examService';

const RoleContext = createContext();

export const TEACHER_EMAIL = 'lecongchuc02@gmail.com';
const TAB_PREVIEW_STORAGE_KEY = 'edumanager_tab_student_preview';

function safeSetStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn(`[RoleContext] localStorage quota warning for ${key}:`, err?.message);
  }
}

function safeRemoveStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

function getInitialTabPreviewStudentId() {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('studentView');
    if (fromUrl && fromUrl.trim()) {
      const cleanId = fromUrl.trim();
      sessionStorage.setItem(TAB_PREVIEW_STORAGE_KEY, cleanId);
      return cleanId;
    }
    const fromSession = sessionStorage.getItem(TAB_PREVIEW_STORAGE_KEY);
    return fromSession ? fromSession.trim() : '';
  } catch {
    return '';
  }
}

export const RoleProvider = ({ children }) => {
  const isRoomUrl = typeof window !== 'undefined' && window.location.href.includes('room=');
  const [tabPreviewStudentId, setTabPreviewStudentId] = useState(getInitialTabPreviewStudentId);
  const isStudentPreviewTab = Boolean(tabPreviewStudentId);

  // Email tài khoản đăng nhập hiện tại
  const [currentUserEmail, setCurrentUserEmail] = useState(() => {
    try {
      if (tabPreviewStudentId) {
        return `${tabPreviewStudentId.toLowerCase()}@school.edu.vn`;
      }
      const savedEmail = localStorage.getItem('edumanager_user_email');
      const savedRole = localStorage.getItem('edumanager_user_role');
      const savedStudentId = localStorage.getItem('edumanager_current_student_id');

      // Nếu đã đăng nhập danh tính học sinh chính thức
      if (savedRole === 'student' && savedStudentId && savedStudentId !== 'khach_tudolamde@gmail.com') {
        return `${String(savedStudentId).toLowerCase()}@school.edu.vn`;
      }
      if (savedEmail) {
        return savedEmail;
      }
      if (isRoomUrl) {
        return 'hocsinh_phongthi@school.edu.vn';
      }
      if (savedRole === 'teacher') {
        return TEACHER_EMAIL;
      }
      return 'hocsinh@school.edu.vn';
    } catch {
      return 'hocsinh@school.edu.vn';
    }
  });

  // Vai trò: 'teacher' hoặc 'student'
  const [role, setRole] = useState(() => {
    try {
      if (tabPreviewStudentId) {
        return 'student';
      }
      if (isRoomUrl && !localStorage.getItem('edumanager_user_role')) {
        return 'student';
      }
      const savedRole = localStorage.getItem('edumanager_user_role');
      const savedEmail = localStorage.getItem('edumanager_user_email');
      if (savedEmail === TEACHER_EMAIL) {
        return savedRole || 'teacher';
      }
      return 'student';
    } catch {
      return 'student';
    }
  });

  // Học sinh đang đăng nhập
  const [currentStudentId, setCurrentStudentId] = useState(() => {
    try {
      if (tabPreviewStudentId) {
        return tabPreviewStudentId;
      }
      if (isRoomUrl && !localStorage.getItem('edumanager_current_student_id')) {
        return '';
      }
      return localStorage.getItem('edumanager_current_student_id') || '';
    } catch {
      return '';
    }
  });

  // Trạng thái đã vượt qua màn hình Chào mừng (Slide Landing) hay chưa
  const [hasEnteredApp, setHasEnteredApp] = useState(() => {
    if (tabPreviewStudentId || isRoomUrl) {
      return true;
    }
    return localStorage.getItem('edumanager_has_entered') === 'true';
  });

  // Chế độ khách (Học mà không cần đăng nhập)
  const [isGuestMode, setIsGuestMode] = useState(() => {
    try {
      if (tabPreviewStudentId) {
        return false;
      }
      const savedRole = localStorage.getItem('edumanager_user_role');
      const savedStudentId = localStorage.getItem('edumanager_current_student_id');
      const hasRealStudent = savedStudentId && savedStudentId !== 'khach_tudolamde@gmail.com' && String(savedStudentId).trim() !== '';
      // Nếu là giáo viên hoặc đã có học sinh chính thức đăng nhập -> Tuyệt đối không phải khách
      if (savedRole === 'teacher' || hasRealStudent) {
        return false;
      }
      if (isRoomUrl) {
        return true;
      }
      return true; // Mặc định chưa đăng nhập là khách
    } catch {
      return true;
    }
  });

  // Khi email thay đổi, kiểm tra quyền nghiêm ngặt (không ghi đè localStorage của tab giáo viên khi đang ở tab xem thử HS)
  useEffect(() => {
    if (isStudentPreviewTab) return;
    if (currentUserEmail) {
      safeSetStorage('edumanager_user_email', currentUserEmail);
    }
    const safeEmail = (currentUserEmail || '').trim().toLowerCase();
    if (safeEmail !== TEACHER_EMAIL.toLowerCase()) {
      // Nếu không phải email giáo viên, ép buộc chuyển về học sinh
      setRole('student');
      safeSetStorage('edumanager_user_role', 'student');
    }
  }, [currentUserEmail, isStudentPreviewTab]);

  useEffect(() => {
    if (isStudentPreviewTab) return;
    safeSetStorage('edumanager_user_role', role);
  }, [role, isStudentPreviewTab]);

  useEffect(() => {
    if (isStudentPreviewTab) return;
    safeSetStorage('edumanager_current_student_id', currentStudentId);
    
    // Nếu có mã học sinh chính thức -> Chắc chắn không phải là khách
    const hasRealId = currentStudentId && currentStudentId !== 'khach_tudolamde@gmail.com' && String(currentStudentId).trim() !== '';
    if (hasRealId) {
      setIsGuestMode(false);
      safeSetStorage('edumanager_is_guest', 'false');
    }

    // Xử lý Streak (chuỗi đăng nhập) khi học sinh đăng nhập
    if (role === 'student' && currentStudentId && currentStudentId !== 'khach_tudolamde@gmail.com') {
      processDailyLogin(currentStudentId).then(() => {
        // trigger event if needed
      }).catch(err => {
        console.error('Error processing daily login:', err);
      });
    }
  }, [currentStudentId, role, isStudentPreviewTab]);

  // Hàm chuyển đổi vai trò có bảo mật
  const handleSetRole = (newRole) => {
    if (newRole === 'teacher') {
      if (currentUserEmail.trim().toLowerCase() !== TEACHER_EMAIL.toLowerCase()) {
        alert('⛔ Quyền truy cập bị từ chối!\nBạn không có quyền truy cập vào chế độ Giáo viên.');
        return false;
      }
    }
    setRole(newRole);
    return true;
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.href.includes('room=')) {
      setHasEnteredApp(true);
      const savedStudentId = localStorage.getItem('edumanager_current_student_id');
      const hasRealStudent = savedStudentId && savedStudentId !== 'khach_tudolamde@gmail.com' && String(savedStudentId).trim() !== '';
      if (hasRealStudent) {
        setIsGuestMode(false);
        safeSetStorage('edumanager_is_guest', 'false');
      } else if (!localStorage.getItem('edumanager_user_email')) {
        setRole('student');
        setIsGuestMode(true);
      }
    }
  }, []);

  useEffect(() => {
    if (isStudentPreviewTab) return;
    safeSetStorage('edumanager_has_entered', hasEnteredApp ? 'true' : 'false');
  }, [hasEnteredApp, isStudentPreviewTab]);

  useEffect(() => {
    if (isStudentPreviewTab) return;
    safeSetStorage('edumanager_is_guest', isGuestMode ? 'true' : 'false');
  }, [isGuestMode, isStudentPreviewTab]);

  // Hàm vào học dạng khách không cần đăng nhập
  const loginAsGuest = () => {
    setIsGuestMode(true);
    setCurrentStudentId('khach_tudolamde@gmail.com');
    setCurrentUserEmail('khach_tudolamde@gmail.com');
    setRole('student');
    setHasEnteredApp(true);
    safeSetStorage('edumanager_is_guest', 'true');
    safeSetStorage('edumanager_current_student_id', 'khach_tudolamde@gmail.com');
    safeSetStorage('edumanager_user_email', 'khach_tudolamde@gmail.com');
    safeSetStorage('edumanager_user_role', 'student');
  };

  // Hàm học sinh chọn danh tính từ danh sách lớp
  const selectEnrolledStudent = (studentId) => {
    setIsGuestMode(false);
    setCurrentStudentId(studentId);
    const email = `${studentId.toLowerCase()}@school.edu.vn`;
    setCurrentUserEmail(email);
    setRole('student');
    setHasEnteredApp(true);
    safeSetStorage('edumanager_is_guest', 'false');
    safeSetStorage('edumanager_current_student_id', studentId);
    safeSetStorage('edumanager_user_email', email);
    safeSetStorage('edumanager_user_role', 'student');
  };

  // Hàm mở lại slide chào mừng
  const openWelcomeModal = () => {
    setHasEnteredApp(false);
  };

  // Mật khẩu bảo vệ tài khoản Giáo viên (lưu localStorage)
  const [teacherPassword, setTeacherPasswordState] = useState(() => {
    return localStorage.getItem('edumanager_teacher_password') || '';
  });

  const hasTeacherPassword = Boolean(teacherPassword && teacherPassword.trim().length > 0);

  // Tạo mới hoặc đổi mật khẩu
  const setTeacherPassword = (newPass) => {
    setTeacherPasswordState(newPass);
    safeSetStorage('edumanager_teacher_password', newPass);
  };

  // Đổi mật khẩu (cần mật khẩu cũ nếu đã có)
  const changeTeacherPassword = (oldPass, newPass) => {
    if (hasTeacherPassword && oldPass !== teacherPassword) {
      return { success: false, message: 'Mật khẩu cũ không chính xác!' };
    }
    setTeacherPassword(newPass);
    return { success: true, message: 'Đổi mật khẩu thành công!' };
  };

  // Xóa mật khẩu (hủy mật khẩu để đăng nhập trực tiếp)
  const removeTeacherPassword = (currentPass) => {
    if (hasTeacherPassword && currentPass !== teacherPassword) {
      return { success: false, message: 'Mật khẩu xác nhận không chính xác!' };
    }
    setTeacherPasswordState('');
    safeRemoveStorage('edumanager_teacher_password');
    return { success: true, message: 'Đã xóa mật khẩu bảo vệ thành công!' };
  };

  // Hàm đăng nhập bằng email (kèm kiểm tra mật khẩu)
  const loginWithEmail = (email, password = '') => {
    const trimmed = email.trim().toLowerCase();
    if (trimmed === TEACHER_EMAIL.toLowerCase()) {
      // Nếu giáo viên đã đặt mật khẩu thì kiểm tra
      if (hasTeacherPassword && password !== teacherPassword) {
        return { success: false, role: 'teacher', message: 'Mật khẩu giáo viên không chính xác!' };
      }
      setCurrentUserEmail(trimmed);
      setHasEnteredApp(true);
      setIsGuestMode(false);
      setRole('teacher');
      return { success: true, role: 'teacher', message: 'Đăng nhập thành công với quyền Giáo viên (Thầy Lê Công Chức)' };
    } else {
      setCurrentUserEmail(trimmed);
      setHasEnteredApp(true);
      setIsGuestMode(false);
      setRole('student');
      return { success: true, role: 'student', message: `Đăng nhập thành công với tài khoản Học sinh (${trimmed})` };
    }
  };

  // Hàm đăng xuất
  const logout = () => {
    const resetUrlToRoot = () => {
      if (typeof window === 'undefined') return;
      try {
        if (window.location.hash && window.location.hash !== '#/' && window.location.hash !== '#') {
          window.location.hash = '#/';
        }
        if (window.location.hash || window.location.search) {
          window.history.replaceState(null, '', window.location.pathname || '/');
        }
      } catch {}
    };

    if (isStudentPreviewTab) {
      try {
        sessionStorage.removeItem(TAB_PREVIEW_STORAGE_KEY);
      } catch {}
      setTabPreviewStudentId('');
      setCurrentUserEmail('');
      setCurrentStudentId('');
      setRole('student');
      setHasEnteredApp(false);
      setIsGuestMode(true);
      resetUrlToRoot();
      return;
    }
    setCurrentUserEmail('');
    setCurrentStudentId('');
    setRole('student');
    setHasEnteredApp(false);
    setIsGuestMode(true);
    safeRemoveStorage('edumanager_has_entered');
    safeRemoveStorage('edumanager_user_email');
    safeRemoveStorage('edumanager_user_role');
    safeRemoveStorage('edumanager_current_student_id');
    safeSetStorage('edumanager_is_guest', 'true');
    resetUrlToRoot();
  };

  const safeEmail = (currentUserEmail || '').trim().toLowerCase();
  const isTeacher = role === 'teacher' && safeEmail === TEACHER_EMAIL.toLowerCase();
  const isStudent = !isTeacher;
  const isTeacherAccount = safeEmail === TEACHER_EMAIL.toLowerCase();

  return (
    <RoleContext.Provider value={{ 
      role, 
      setRole: handleSetRole, 
      isTeacher, 
      isStudent,
      currentUserEmail,
      isTeacherAccount,
      isGuestMode,
      hasEnteredApp,
      setHasEnteredApp,
      teacherPassword,
      hasTeacherPassword,
      setTeacherPassword,
      changeTeacherPassword,
      removeTeacherPassword,
      loginAsGuest,
      selectEnrolledStudent,
      openWelcomeModal,
      loginWithEmail,
      logout,
      currentStudentId,
      setCurrentStudentId,
      isStudentPreviewTab
    }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
};
