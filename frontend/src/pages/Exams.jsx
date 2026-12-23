import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  Clock, HelpCircle, CheckCircle, X,
  Award, Play, RotateCcw, ArrowLeft, Plus,
  Trash2, Edit, Save, FileText, Check, AlertTriangle,
  BookOpen, Flag, ChevronDown, ChevronRight, Search, Calendar, Upload, FileCode, Eye, EyeOff, CheckSquare,
  QrCode, ShieldAlert, UserCheck, AlertCircle
} from 'lucide-react';
import { Download as I_Download, ArrowDownToLine as I_ArrowDownToLine } from 'lucide';
import AnimatedIcon from '../components/AnimatedIcon';
import { useRole } from '../context/RoleContext';
import { createFocusVisibilityHandler } from '../utils/syncThrottle';
import { useLocation, useNavigate } from 'react-router-dom';
import MathView from '../components/MathView';
import LatexCodeEditor from '../components/LatexCodeEditor';
import ExamAnswerKeyTable from '../components/ExamAnswerKeyTable';
import OnlineExamModal from '../components/OnlineExamModal';
import AnimatedPopup from '../components/AnimatedPopup';
import {
  parseLatexStringToQuestions,
  questionsToLatexString,
  groupQuestionsBySection,
  LATEX_QUESTION_PLACEHOLDER,
} from '../utils/latexQuestionParser';
import { cleanQuestionObj } from '../utils/latexUtils';
import {
  extractExamTikzBlocks,
  buildExamTikzToCdn,
  checkBackendHealth,
  warmUpCompilerBackend,
} from '../utils/tikzCacheUtils';
import { GRADE_10_CURRICULUM } from '../data/grade10Curriculum';
import { GRADE_11_CURRICULUM } from '../data/grade11Curriculum';
import { GRADE_12_CURRICULUM } from '../data/grade12Curriculum';
import './Exams.css';
import {
  getExams, getExamsMetadata, getExamsByIds, saveExam, deleteExam, subscribeToExams,
  submitExamSession, getStudentHistory, getAllExamSessions, deleteExamSession,
  getStudentAnswerForQuestion, calculateExamScore, regradeExamSessions,
  updateGamification, getGamification,
  saveUnfinishedExam, getUnfinishedExam, clearUnfinishedExam,
  getExamRoom, getActiveExamRooms, purgeLocalExamRoom, submitRoomExamSession,
  hasStudentSubmittedRoom, reportRoomViolation,
  subscribeToExamRooms, subscribeToRoomRealtime
} from '../services/examService';
import { parseUserBadges, encodeUserBadges } from '../utils/badgeUtils';
import { getClasses, subscribeToClasses, getDisplayStudentCode } from '../services/classService';

const getRoomTargetClassIds = (room) => {
  const ids = room?.target_class_ids || room?.exam_data?.target_class_ids || [];
  return Array.isArray(ids) ? ids.filter(Boolean).map(String) : [];
};

const getRoomTargetClassNames = (room) => {
  const names = room?.target_class_names || room?.exam_data?.target_class_names || [];
  return Array.isArray(names) ? names.filter(Boolean).map(String) : [];
};

const canStudentAccessRoom = (room, enrolledStudent) => {
  if (!room || room.status !== 'active') return false;
  const allowedIds = getRoomTargetClassIds(room);
  if (allowedIds.length === 0) return true; // Mở cho tất cả các lớp
  if (!enrolledStudent) return false;
  if (enrolledStudent.classId && allowedIds.includes(String(enrolledStudent.classId))) {
    return true;
  }
  const allowedNames = getRoomTargetClassNames(room);
  if (enrolledStudent.class && allowedNames.some(n => n.trim().toLowerCase() === String(enrolledStudent.class).trim().toLowerCase())) {
    return true;
  }
  return false;
};

const EXAMS_STORAGE_KEY = 'edumanager_exams_data_v8';

const getInitialExams = () => {
  return [];
};

const DEFAULT_POINTS_CONFIG = {
  multipleChoice: 0.25,
  shortAnswer: 0.5,
  essay: 1.0,
  trueFalse: { correct1: 0.1, correct2: 0.25, correct3: 0.5, correct4: 1.0 }
};

const ALL_CURRICULA = {
  'grade-10': { label: 'Khối 10', data: GRADE_10_CURRICULUM },
  'grade-11': { label: 'Khối 11', data: GRADE_11_CURRICULUM },
  'grade-12': { label: 'Khối 12', data: GRADE_12_CURRICULUM },
  'grade-thptqg': { label: 'THPTQG', data: null },
  'grade-vact': { label: 'VACT', data: null }
};

const Exams = () => {
  const { isTeacher, isStudent, currentStudentId } = useRole();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeGradeFilter, setActiveGradeFilter] = useState('');
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [isExamsSidebarOpen, setIsExamsSidebarOpen] = useState(false);
  const [classesList, setClassesList] = useState(() => {
    try {
      const saved = localStorage.getItem('edumanager_classes_data_v2') || localStorage.getItem('edumanager_classes_data');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;
    const syncClasses = async (force = false) => {
      try {
        const data = await getClasses(force);
        if (active && Array.isArray(data)) setClassesList(data);
      } catch {}
    };
    syncClasses(false);
    syncClasses(true);
    const unsub = subscribeToClasses(() => syncClasses(true));
    const onClsUpdated = () => syncClasses(true);
    window.addEventListener('classes_updated', onClsUpdated);
    return () => {
      active = false;
      unsub();
      window.removeEventListener('classes_updated', onClsUpdated);
    };
  }, []);

  // Không tự động chọn khối khi mới vào trang thi thử (giống Math Arena)

  const [searchLessonQuery, setSearchLessonQuery] = useState('');
  const texFileInputRef = useRef(null);
  const texTextareaRef = useRef(null);
  const texSearchInputRef = useRef(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isTexSearchOpen, setIsTexSearchOpen] = useState(false);

  const executeTexSearch = (query, fromIndex = 0) => {
    if (!texTextareaRef.current || !query) return;
    const textArea = texTextareaRef.current;
    const rawText = textArea.value || '';

    // Chuẩn hóa Unicode (NFC) để xử lý tiếng Việt (tránh lỗi font tổ hợp vs dựng sẵn)
    const searchString = query.trim().normalize('NFC');
    if (!searchString) return;

    const normalizedText = rawText.normalize('NFC');

    // Chuyển đổi query thành Regex để bỏ qua các khoảng trắng thừa/dấu xuống dòng trong mã LaTeX
    const escapeRegExp = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const searchWords = searchString.split(/\s+/).map(escapeRegExp);
    const regexPattern = searchWords.join('\\s+');

    try {
      const regex = new RegExp(regexPattern, 'ig');
      regex.lastIndex = fromIndex;

      let match = regex.exec(normalizedText);
      if (!match && fromIndex > 0) {
        regex.lastIndex = 0;
        match = regex.exec(normalizedText); // wrap around
      }

      if (match) {
        const index = match.index;
        const matchLength = match[0].length;

        // Focus để trình duyệt không tự động cuộn (sẽ cuộn bằng script sau)
        textArea.focus({ preventScroll: true });
        textArea.setSelectionRange(index, index + matchLength);

        const textBefore = rawText.substring(0, index);
        const lines = textBefore.split('\n');
        let visualLinesBefore = 0;
        for (let i = 0; i < lines.length; i++) {
          // Ước lượng số dòng hiển thị thực tế (word-wrap) với ~90 ký tự/dòng
          visualLinesBefore += Math.max(1, Math.ceil(lines[i].length / 90));
        }

        // Đợi trình duyệt cuộn xong native, sau đó điều chỉnh lại scrollTop để giữ 5 dòng phía trên (tạo context)
        setTimeout(() => {
          const lineHeight = 19.5; // fontSize 13px * lineHeight 1.5 = 19.5px
          textArea.scrollTop = Math.max(0, 16 + (visualLinesBefore - 5) * lineHeight);
        }, 10);
      } else {
        alert(`Không tìm thấy "${query}" trong mã nguồn!`);
      }
    } catch (err) {
      console.error("Lỗi Regex:", err);
      alert(`Không thể tìm kiếm từ khóa này!`);
    }
  };

  const handleTexSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const query = texSearchInputRef.current?.value;
      if (!query) return;

      let startIndex = 0;
      if (texTextareaRef.current) {
        if (texTextareaRef.current.selectionStart !== texTextareaRef.current.selectionEnd) {
          startIndex = texTextareaRef.current.selectionStart + 1;
        } else {
          startIndex = texTextareaRef.current.selectionEnd;
        }
      }
      executeTexSearch(query, startIndex);
    }
  };

  const handleQuestionClick = (question) => {
    if (!texTextareaRef.current) return;
    const textArea = texTextareaRef.current;
    const rawText = textArea.value || '';

    const snippetSource = question._searchSnippet || question.content || '';
    const snippetTokens = snippetSource.replace(/\s+/g, '').substring(0, 30);
    if (!snippetTokens) return;

    let targetIndex = -1;
    let inComment = false;
    let matchedCount = 0;
    let potentialStartIndex = -1;

    for (let i = 0; i < rawText.length; i++) {
      const char = rawText[i];
      if (char === '%') inComment = true;
      if (char === '\n') {
        inComment = false;
        continue;
      }

      if (!inComment && !/\s/.test(char)) {
        if (matchedCount === 0) potentialStartIndex = i;

        if (char === snippetTokens[matchedCount]) {
          matchedCount++;
          if (matchedCount === snippetTokens.length) {
            targetIndex = potentialStartIndex;
            break;
          }
        } else {
          matchedCount = 0;
          if (char === snippetTokens[0]) {
            matchedCount = 1;
            potentialStartIndex = i;
          }
        }
      }
    }

    if (targetIndex === -1) {
      const simpleSearch = snippetSource.substring(0, 20).trim();
      targetIndex = rawText.indexOf(simpleSearch);
    }

    if (targetIndex !== -1) {
      textArea.focus({ preventScroll: true });
      textArea.setSelectionRange(targetIndex, targetIndex + 25);

      const textBefore = rawText.substring(0, targetIndex);
      const lines = textBefore.split('\n');
      let visualLinesBefore = 0;
      for (let i = 0; i < lines.length; i++) {
        visualLinesBefore += Math.max(1, Math.ceil(lines[i].length / 90));
      }

      setTimeout(() => {
        const lineHeight = 19.5;
        textArea.scrollTop = Math.max(0, 16 + (visualLinesBefore - 5) * lineHeight);
      }, 10);
    }
  };

  const [exams, setExams] = useState(() => {
    try {
      const saved = localStorage.getItem(EXAMS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed; // Chấp nhận mảng rỗng nếu user đã xóa hết
      }
    } catch (e) {
      console.error(e);
    }
    return getInitialExams();
  });

  const syncExamsFromCloud = async () => {
    try {
      const metaList = await getExamsMetadata();
      if (!Array.isArray(metaList)) return;

      // Read local cache so we only fetch full `questions` payloads for new/updated exams
      let localList = [];
      try {
        const raw = localStorage.getItem(EXAMS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) localList = parsed;
      } catch {}
      const localById = new Map(localList.map((ex) => [String(ex.id), ex]));

      const staleIds = [];
      for (const meta of metaList) {
        const local = localById.get(String(meta.id));
        const hasQuestions = Array.isArray(local?.questions) && local.questions.length > 0;
        const isSameVersion = local && meta.updatedAt && local.updatedAt === meta.updatedAt;
        if (!local || !hasQuestions || !isSameVersion) {
          staleIds.push(meta.id);
        }
      }

      const fetchedMap = new Map();
      if (staleIds.length > 0) {
        // Fallback to full sync only when practically everything is stale/empty
        const fetched =
          staleIds.length === metaList.length && localList.length === 0
            ? await getExams(true)
            : await getExamsByIds(staleIds);
        for (const ex of Array.isArray(fetched) ? fetched : []) {
          fetchedMap.set(String(ex.id), ex);
        }
      }

      const merged = metaList.map((meta) => {
        const idStr = String(meta.id);
        if (fetchedMap.has(idStr)) return fetchedMap.get(idStr);
        const local = localById.get(idStr);
        if (local) return { ...local, ...meta, questions: local.questions };
        return meta;
      });

      setExams(merged);
      try {
        localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(merged));
      } catch {}
    } catch (err) {
      console.error('Background sync exams error:', err);
    }
  };

  // Tải danh sách đề thi (Stale-While-Revalidate + Realtime + Cross-tab + Polling)
  useEffect(() => {
    let active = true;

    getExams(false).then(data => {
      if (active && Array.isArray(data) && data.length > 0) setExams(data);
    }).catch(err => console.error('Local exams error:', err));

    syncExamsFromCloud();

    const unsubRealtime = subscribeToExams(() => syncExamsFromCloud());
    const handleExamsUpdated = () => syncExamsFromCloud();
    const handleStorageUpdated = (e) => {
      if (!e.key || e.key === EXAMS_STORAGE_KEY) {
        syncExamsFromCloud();
      }
    };
    const handleVisibilityOrFocus = createFocusVisibilityHandler(() => {
      syncExamsFromCloud();
    }, 30000);

    window.addEventListener('exams_updated', handleExamsUpdated);
    window.addEventListener('storage', handleStorageUpdated);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      active = false;
      unsubRealtime();
      window.removeEventListener('exams_updated', handleExamsUpdated);
      window.removeEventListener('storage', handleStorageUpdated);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, []);

  // Lưu cache localStorage an toàn khi exams thay đổi (bỏ qua lần mount đầu vừa đọc từ cache)
  const skipInitialExamsCacheRef = useRef(true);
  useEffect(() => {
    if (skipInitialExamsCacheRef.current) {
      skipInitialExamsCacheRef.current = false;
      return;
    }
    if (!Array.isArray(exams) || exams.length === 0) return;
    try {
      localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(exams));
    } catch {
      try {
        localStorage.removeItem(EXAMS_STORAGE_KEY);
      } catch { }
    }
  }, [exams]);

  const currentCurriculum = ALL_CURRICULA[activeGradeFilter]?.data || null;
  const isFreeformGrade = activeGradeFilter === 'grade-thptqg' || activeGradeFilter === 'grade-vact';
  const selectedChapter =
    currentCurriculum && selectedChapterId
      ? currentCurriculum.find(c => c.chapterId === selectedChapterId) || null
      : null;

  const handleSelectExamGrade = (gradeKey) => {
    setActiveGradeFilter(gradeKey);
    setSearchLessonQuery('');
    if (gradeKey === 'grade-thptqg' || gradeKey === 'grade-vact') {
      setSelectedChapterId('__freeform__');
      setIsExamsSidebarOpen(false);
    } else {
      setSelectedChapterId('');
    }
  };

  const handleSelectExamChapter = (chapterId) => {
    setSelectedChapterId(chapterId);
    setSearchLessonQuery('');
    setIsExamsSidebarOpen(false);
  };

  const countVisibleExamsInChapter = (chapter) => {
    if (!chapter || !Array.isArray(chapter.items)) return 0;
    return chapter.items.reduce((sum, item) => {
      const list = getExamsByCurriculumId(item.id);
      const visible = isTeacher ? list : list.filter(ex => !ex.isHidden && ex.isPublished !== false);
      return sum + visible.length;
    }, 0);
  };

  const countVisibleFreeformExams = (gradeKey) =>
    exams.filter(ex => ex.grade === gradeKey && (isTeacher || (!ex.isHidden && ex.isPublished !== false))).length;

  // Trạng thái làm bài thi
  const [currentExam, setCurrentExam] = useState(null);
  const [examMode, setExamMode] = useState('list'); // 'list' | 'taking' | 'result'
  const [prevExamModeForLayout, setPrevExamModeForLayout] = useState('list');
  const [gradeLayoutGen, setGradeLayoutGen] = useState(0);
  if (examMode !== prevExamModeForLayout) {
    setPrevExamModeForLayout(examMode);
    if (examMode === 'list') {
      setGradeLayoutGen((g) => g + 1);
    }
  }
  const [userAnswers, setUserAnswers] = useState({});
  const [flaggedQuestions, setFlaggedQuestions] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [examResult, setExamResult] = useState(null);
  const [showKeypad, setShowKeypad] = useState(null);
  const [reviewingStudentInfo, setReviewingStudentInfo] = useState(null);
  const timerRef = useRef(null);

  const handleReviewHistory = (historySession, exam) => {
    const resolvedExam = historySession?.shuffleLayout
      ? applyExamShuffleLayout(exam, historySession.shuffleLayout)
      : exam;
    setCurrentExam(resolvedExam);
    setUserAnswers(historySession.answers || {});
    setFlaggedQuestions(historySession.flagged || {});
    // Luôn tính lại điểm số dựa trên đề thi đã khôi phục thứ tự trộn (nếu có) để khớp hoàn toàn bài làm và lời giải
    const recalculated = calculateExamScore(resolvedExam, historySession.answers || {});
    setExamResult({
      score: recalculated.score !== undefined ? recalculated.score : historySession.score,
      correctCount: recalculated.correctCount !== undefined ? recalculated.correctCount : historySession.correctCount,
      totalQuestions: recalculated.totalQuestions || historySession.totalQuestions,
      timeSpentSeconds: historySession.timeSpent || 0
    });
    setReviewingStudentInfo(historySession.studentName ? {
      name: historySession.studentName,
      className: historySession.className || historySession.studentClass || ''
    } : null);
    setExamMode('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Modal Soạn đề LaTeX & điều khiển mobile
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [showMobilePalette, setShowMobilePalette] = useState(false);
  const [mobileEditorPane, setMobileEditorPane] = useState('code');
  const [isSavingExam, setIsSavingExam] = useState(false);
  const [tikzCompileStatus, setTikzCompileStatus] = useState('');
  const [editorQuestions, setEditorQuestions] = useState([]);
  const [editingExamId, setEditingExamId] = useState(null);
  const [examFormData, setExamFormData] = useState({
    grade: 'grade-12',
    chapterId: '',
    itemId: '',
    title: '',
    duration: 15,
    latexBulkCode: '',
    pointsConfig: {
      ...DEFAULT_POINTS_CONFIG,
      trueFalse: { ...DEFAULT_POINTS_CONFIG.trueFalse }
    }
  });
  const debouncedBulkCode = useDebouncedValue(examFormData.latexBulkCode, 280);
  const lastImmediateParsedCodeRef = useRef('');

  // Debounce re-parsing + re-rendering MathView cards when typing long LaTeX exams
  useEffect(() => {
    if (!isEditorOpen) return;
    warmUpCompilerBackend();
  }, [isEditorOpen]);

  useEffect(() => {
    if (!isEditorOpen) return;
    if (debouncedBulkCode !== examFormData.latexBulkCode) return;
    if (debouncedBulkCode === lastImmediateParsedCodeRef.current) return;
    lastImmediateParsedCodeRef.current = debouncedBulkCode;
    const existingExam = editingExamId ? exams.find(e => e.id === editingExamId) : null;
    setEditorQuestions(parseLatexStringToQuestions(debouncedBulkCode, existingExam?.questions || []));
  }, [debouncedBulkCode, examFormData.latexBulkCode, isEditorOpen]);

  // Lấy ID để lưu tiến độ (học sinh thì lấy ID thực, giáo viên thì dùng tạm để test)
  const trackingId = isStudent ? currentStudentId : (isTeacher ? 'teacher_preview' : null);

  const hasCheckedAutoResumeRef = useRef(false);
  const [pendingExamEntry, setPendingExamEntry] = useState(null);
  const [completedExamsMap, setCompletedExamsMap] = useState({});
  const [teacherExamStats, setTeacherExamStats] = useState({});
  const [expandedTeacherStats, setExpandedTeacherStats] = useState({});

  const toggleTeacherStats = (examId) => {
    setExpandedTeacherStats(prev => ({ ...prev, [examId]: !prev[examId] }));
  };

  // ─── Online Exam Rooms State (Phòng thi trực tuyến & Chống gian lận) ─────────
  const [isOnlineExamModalOpen, setIsOnlineExamModalOpen] = useState(false);
  const [selectedExamForModal, setSelectedExamForModal] = useState(null);
  const [activeRoomsMap, setActiveRoomsMap] = useState({});
  const [activeRoomsList, setActiveRoomsList] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [urlRoomData, setUrlRoomData] = useState(null);
  const [isLoadingUrlRoom, setIsLoadingUrlRoom] = useState(false);
  const [urlRoomError, setUrlRoomError] = useState(null);
  const [hasRoomSubmitted, setHasRoomSubmitted] = useState(false);
  const [candidateInfo, setCandidateInfo] = useState({ id: '', displayCode: '', name: '', class: '', classId: '', phone: '' });

  // Lấy thông tin học sinh chính thức nếu đã đăng nhập tài khoản
  const getEnrolledStudentInfo = () => {
    if (!isStudent || !currentStudentId || currentStudentId === 'khach_tudolamde@gmail.com' || String(currentStudentId).trim() === '') return null;
    try {
      let classes = Array.isArray(classesList) && classesList.length > 0 ? classesList : null;
      if (!classes) {
        const saved = localStorage.getItem('edumanager_classes_data_v2') || localStorage.getItem('edumanager_classes_data');
        if (saved) classes = JSON.parse(saved);
      }
      if (Array.isArray(classes)) {
        for (const cls of classes) {
          if (cls && Array.isArray(cls.students)) {
            const found = cls.students.find(s => s && String(s.id) === String(currentStudentId));
            if (found) {
              return {
                id: String(currentStudentId),
                displayCode: getDisplayStudentCode(found, cls.id),
                classId: String(cls.id || ''),
                name: found.name || String(currentStudentId),
                class: cls.name || '',
                phone: found.phone || ''
              };
            }
          }
        }
      }
    } catch { }
    return {
      id: String(currentStudentId),
      displayCode: getDisplayStudentCode({ id: String(currentStudentId) }),
      classId: '',
      name: String(currentStudentId),
      class: '',
      phone: ''
    };
  };
  const [violationsCount, setViolationsCount] = useState(0);
  const [showAntiCheatWarning, setShowAntiCheatWarning] = useState(false);
  const [antiCheatReason, setAntiCheatReason] = useState('');
  const violationsCountRef = useRef(0);
  const lastViolationTimeRef = useRef(0);
  const isWarningModalOpenRef = useRef(false);
  const isSubmittingExamRef = useRef(false);
  const [showSubmitConfirmModal, setShowSubmitConfirmModal] = useState(false);

  const handleOpenOnlineExamModal = (exam) => {
    setSelectedExamForModal(exam);
    setIsOnlineExamModalOpen(true);
  };

  const handleRoomUpdated = (examId, room) => {
    setActiveRoomsMap(prev => {
      const next = { ...prev };
      if (room && room.status === 'active') {
        next[examId] = room;
      } else {
        delete next[examId];
      }
      return next;
    });
    setActiveRoomsList(prev => {
      const filtered = prev.filter(r => r && String(r.exam_id) !== String(examId) && r.id !== room?.id);
      if (room && room.status === 'active') {
        return [room, ...filtered];
      }
      return filtered;
    });
  };

  // Nạp và đồng bộ tức thì danh sách các phòng thi trực tuyến đang mở (cho cả giáo viên & học sinh)
  useEffect(() => {
    if (examMode !== 'list') return;
    let active = true;

    const syncRooms = async () => {
      try {
        const rooms = await getActiveExamRooms();
        if (active && Array.isArray(rooms)) {
          const live = rooms.filter(r => r && r.status === 'active');
          const map = {};
          live.forEach(r => {
            if (!map[r.exam_id]) map[r.exam_id] = r;
          });
          setActiveRoomsList(live);
          setActiveRoomsMap(map);
        }
      } catch { }
    };

    syncRooms();
    const unsubRooms = subscribeToExamRooms(syncRooms);
    const handleLocalRoomEvt = () => syncRooms();
    const handleVisibleRooms = createFocusVisibilityHandler(() => syncRooms(), 10000);
    window.addEventListener('exam_rooms_updated', handleLocalRoomEvt);
    window.addEventListener('focus', handleVisibleRooms);
    document.addEventListener('visibilitychange', handleVisibleRooms);

    return () => {
      active = false;
      unsubRooms();
      window.removeEventListener('exam_rooms_updated', handleLocalRoomEvt);
      window.removeEventListener('focus', handleVisibleRooms);
      document.removeEventListener('visibilitychange', handleVisibleRooms);
    };
  }, [examMode]);

  // Nhận diện đường link phòng thi từ URL query (?room=...) bất kể hash hay search
  useEffect(() => {
    const extractRoomParam = () => {
      // 1. react-router location.search
      if (location?.search) {
        const p = new URLSearchParams(location.search);
        const r = p.get('room');
        if (r) return r;
      }
      // 2. window.location.hash (Ví dụ: #/exams?room=...)
      if (typeof window !== 'undefined' && window.location.hash) {
        const hash = window.location.hash;
        const qIdx = hash.indexOf('?');
        if (qIdx !== -1) {
          const p = new URLSearchParams(hash.slice(qIdx));
          const r = p.get('room');
          if (r) return r;
        }
      }
      // 3. window.location.search (Ví dụ: /?room=...#/exams)
      if (typeof window !== 'undefined' && window.location.search) {
        const p = new URLSearchParams(window.location.search);
        const r = p.get('room');
        if (r) return r;
      }
      return null;
    };

    const rId = extractRoomParam();
    let unsubRoomStatus = () => { };

    if (rId) {
      setIsLoadingUrlRoom(true);
      setUrlRoomError(null);
      getExamRoom(rId).then(room => {
        setIsLoadingUrlRoom(false);
        if (room) {
          if (room.status === 'closed') {
            purgeLocalExamRoom(rId);
            setActiveRoomsList(prev => prev.filter(r => r.id !== rId));
            setUrlRoomError('Phòng thi này đã kết thúc hoặc giáo viên đã hủy link thi.');
            setUrlRoomData(null);
          } else {
            setUrlRoomData(room);
            const enrolled = getEnrolledStudentInfo();
            const checkCandId = enrolled?.id || localStorage.getItem(`room_${rId}_candidate_id`);
            if (checkCandId) {
              hasStudentSubmittedRoom(rId, checkCandId).then(submitted => {
                if (submitted) setHasRoomSubmitted(true);
              });
            }
            if (enrolled?.displayCode && enrolled.displayCode !== checkCandId) {
              hasStudentSubmittedRoom(rId, enrolled.displayCode).then(submitted => {
                if (submitted) setHasRoomSubmitted(true);
              });
            }
            if (enrolled?.phone && enrolled.phone !== checkCandId) {
              hasStudentSubmittedRoom(rId, enrolled.phone).then(submitted => {
                if (submitted) setHasRoomSubmitted(true);
              });
            }
          }
        } else {
          purgeLocalExamRoom(rId);
          setActiveRoomsList(prev => prev.filter(r => r.id !== rId));
          setUrlRoomError(`Không tìm thấy phòng thi với mã: "${rId}". Phòng thi có thể chưa được lưu hoặc giáo viên đã đóng link.`);
          setUrlRoomData(null);
        }
      }).catch(err => {
        setIsLoadingUrlRoom(false);
        setUrlRoomError('Lỗi kết nối phòng thi: ' + (err.message || 'Vui lòng thử lại'));
        setUrlRoomData(null);
      });

      unsubRoomStatus = subscribeToRoomRealtime(rId, {
        onRoomStatus: (payload) => {
          if (payload?.status === 'closed' || payload?.status === 'deleted') {
            purgeLocalExamRoom(rId);
            setActiveRoomsList(prev => prev.filter(r => r.id !== rId));
            setUrlRoomData(null);
            setUrlRoomError('Phòng thi này đã kết thúc hoặc giáo viên đã hủy link thi.');
          }
        },
      });
    } else {
      setUrlRoomData(null);
      setIsLoadingUrlRoom(false);
      setUrlRoomError(null);
    }

    return () => {
      unsubRoomStatus();
    };
  }, [location.search, location.hash, currentStudentId]);

  // Hàm trộn mảng ngẫu nhiên
  const shuffleList = (array) => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const getCanonicalQuestionType = (q) => {
    const t = q?.questionType;
    if (t === 'true_false' || t === 'short_answer' || t === 'essay' || t === 'multiple_choice') {
      return t;
    }
    if (Array.isArray(q?.options) && q.options.some(o => o?.isCorrectTrue !== undefined || ['a', 'b', 'c', 'd'].includes(o?.key))) {
      return 'true_false';
    }
    return 'multiple_choice';
  };

  // Cập nhật các cụm tham chiếu phương án tường minh (vd: "Chọn B.", "Đáp án đúng là C") theo bản đồ sau khi trộn ABCD
  const remapExplanationChoiceLetters = (explanation, keyMap) => {
    if (!explanation || !keyMap) return explanation;
    return explanation.replace(
      /((?:^|[^A-Za-zÀ-ỹ0-9_])(?:[Cc]họn|[Đđ]áp\s+án|[Pp]hương\s+án)(?:\s+(?:đúng|sai))?(?:\s+là)?\s*(?::\s*)?(?:\\textbf\{)?\s*\$?)([ABCD])(?![(\w])/g,
      (full, prefix, letter) => (keyMap[letter] ? `${prefix}${keyMap[letter]}` : full)
    );
  };

  // Áp lại một cấu trúc tráo ABCD cụ thể cho 1 câu trắc nghiệm 4 phương án (giữ nguyên câu Đúng/Sai)
  const applyOptionOrderToQuestion = (q, optOrigKeys = null) => {
    if (getCanonicalQuestionType(q) !== 'multiple_choice' || !Array.isArray(q.options) || q.options.length <= 1) {
      return q;
    }
    const keys = ['A', 'B', 'C', 'D', 'E', 'F'];
    const origCorrectKey = String(q.correctAnswer || '').trim().toUpperCase();
    const orderedSource = Array.isArray(optOrigKeys) && optOrigKeys.length === q.options.length
      ? optOrigKeys.map(origK => q.options.find(o => String(o.key).trim().toUpperCase() === String(origK).trim().toUpperCase())).filter(Boolean)
      : null;
    if (!orderedSource || orderedSource.length !== q.options.length) {
      return q;
    }

    const keyMap = {};
    let newCorrectAnswer = q.correctAnswer;
    const newOptions = orderedSource.map((opt, idx) => {
      const oldKey = String(opt.key).trim().toUpperCase();
      const newKey = keys[idx] || opt.key;
      keyMap[oldKey] = newKey;
      if (oldKey === origCorrectKey) {
        newCorrectAnswer = newKey;
      }
      return { ...opt, key: newKey };
    });

    return {
      ...q,
      options: newOptions,
      correctAnswer: newCorrectAnswer,
      explanation: remapExplanationChoiceLetters(q.explanation, keyMap)
    };
  };

  // Khôi phục đúng đề thi (thứ tự câu + đáp án ABCD + lời giải) từ shuffleLayout đã lưu khi học sinh nộp bài
  const applyExamShuffleLayout = (exam, shuffleLayout) => {
    if (!exam || !Array.isArray(exam.questions) || !Array.isArray(shuffleLayout) || shuffleLayout.length === 0) {
      return exam;
    }
    const usedIndices = new Set();
    const rebuilt = [];
    for (const entry of shuffleLayout) {
      let baseIdx = -1;
      if (entry?.id) {
        baseIdx = exam.questions.findIndex((q, i) => !usedIndices.has(i) && q?.id === entry.id);
      }
      if (baseIdx === -1 && Number.isInteger(entry?.origIdx) && entry.origIdx >= 0 && entry.origIdx < exam.questions.length && !usedIndices.has(entry.origIdx)) {
        baseIdx = entry.origIdx;
      }
      if (baseIdx === -1) continue;
      usedIndices.add(baseIdx);
      const baseQ = exam.questions[baseIdx];
      const cloned = {
        ...baseQ,
        options: baseQ.options ? baseQ.options.map(opt => ({ ...opt })) : []
      };
      rebuilt.push(entry.optKeys ? applyOptionOrderToQuestion(cloned, entry.optKeys) : cloned);
    }
    exam.questions.forEach((q, i) => {
      if (!usedIndices.has(i)) rebuilt.push(q);
    });
    return { ...exam, questions: rebuilt };
  };

  // Chuẩn bị câu hỏi theo cấu hình phòng thi:
  // - shuffleQ: trộn thứ tự câu trong từng phần (giữ nguyên cụm câu đi chung)
  // - shuffleA: CHỈ trộn đáp án A, B, C, D của câu trắc nghiệm 4 lựa chọn; giữ nguyên thứ tự ý a, b, c, d của câu Đúng/Sai
  const prepareRoomQuestions = (questions, shuffleQ, shuffleA) => {
    if (!Array.isArray(questions)) return { questions: [], shuffleLayout: [] };
    let list = questions.map((q, origIdx) => ({
      ...q,
      _origIdx: origIdx,
      options: q.options ? q.options.map(opt => ({ ...opt, _origKey: opt.key })) : []
    }));

    if (shuffleQ) {
      // 1. Gom các câu hỏi thành các "unit" để câu theo bộ (chc/cụm) luôn đi liền nhau, không bị xé lẻ
      const units = [];
      let i = 0;
      while (i < list.length) {
        const q = list[i];
        const cLen = (q.clusterLength && q.clusterLength > 1) ? q.clusterLength : 1;
        const actualLen = Math.min(cLen, list.length - i);
        if (actualLen > 1 && q.clusterContext) {
          units.push(list.slice(i, i + actualLen));
          i += actualLen;
        } else {
          units.push([q]);
          i += 1;
        }
      }

      // 2. Gom các unit theo dạng câu hỏi (trắc nghiệm 4 phương án, đúng sai, trả lời ngắn, tự luận)
      const typeBuckets = {};
      const typeOrder = [];

      units.forEach(unit => {
        const tKey = getCanonicalQuestionType(unit[0]);
        if (!typeBuckets[tKey]) {
          typeBuckets[tKey] = [];
          typeOrder.push(tKey);
        }
        typeBuckets[tKey].push(unit);
      });

      // 3. Đảo thứ tự câu hỏi/cụm câu hỏi bên trong từng nhóm dạng câu hỏi riêng biệt
      const resultList = [];
      typeOrder.forEach(tKey => {
        const bucketUnits = typeBuckets[tKey];
        const shuffledUnits = shuffleList(bucketUnits);
        shuffledUnits.forEach(unit => {
          resultList.push(...unit);
        });
      });

      list = resultList;
    }

    if (shuffleA) {
      list = list.map(q => {
        const tKey = getCanonicalQuestionType(q);
        // CHỈ trộn đáp án A, B, C, D; tuyệt đối không trộn thứ tự ý a, b, c, d của câu Đúng/Sai
        if (tKey === 'multiple_choice' && Array.isArray(q.options) && q.options.length > 1) {
          const shuffledOpts = shuffleList(q.options);
          const optOrigKeys = shuffledOpts.map(o => o._origKey ?? o.key);
          const updated = applyOptionOrderToQuestion(q, optOrigKeys);
          return {
            ...updated,
            _origIdx: q._origIdx,
            _optOrigKeys: optOrigKeys
          };
        }
        return q;
      });
    }

    const shuffleLayout = list.map(q => ({
      id: q.id || null,
      origIdx: q._origIdx,
      ...(q._optOrigKeys ? { optKeys: q._optOrigKeys } : {})
    }));

    const cleanQuestions = list.map(q => {
      const { _origIdx, _optOrigKeys, ...restQ } = q;
      return {
        ...restQ,
        options: Array.isArray(restQ.options)
          ? restQ.options.map(({ _origKey, ...restOpt }) => restOpt)
          : []
      };
    });

    return { questions: cleanQuestions, shuffleLayout };
  };

  // Bắt đầu làm bài thi từ phòng thi trực tuyến
  const handleStartOnlineRoomExam = async (room, candidate) => {
    if (!room) return;
    if (room.status === 'closed') {
      alert('Phòng thi này đã kết thúc hoặc giáo viên đã hủy link thi.');
      return;
    }

    const candidateToUse = candidate || getEnrolledStudentInfo() || candidateInfo;
    const studentIdent = candidateToUse?.id || candidateToUse?.phone;
    const studentDisplayCode = candidateToUse?.displayCode || (candidateToUse?.id ? getDisplayStudentCode({ id: candidateToUse.id }) : '');
    if (studentIdent) {
      const alreadyById = await hasStudentSubmittedRoom(room.id, studentIdent);
      const alreadyByCode = studentDisplayCode && studentDisplayCode !== studentIdent
        ? await hasStudentSubmittedRoom(room.id, studentDisplayCode)
        : false;
      if (alreadyById || alreadyByCode) {
        setHasRoomSubmitted(true);
        alert(`Mã học sinh "${studentDisplayCode || studentIdent}" đã hoàn thành bài thi này rồi! Mỗi học sinh chỉ được làm 1 lần duy nhất.`);
        return;
      }
      localStorage.setItem(`room_${room.id}_candidate_id`, studentIdent);
    }

    if (trackingId) {
      const existingPending = getUnfinishedExam(trackingId);
      if (existingPending && existingPending.examId === room.exam_id) {
        clearUnfinishedExam(trackingId);
        setPendingExamEntry(null);
      }
    }

    if (candidateToUse) {
      setCandidateInfo(candidateToUse);
    }

    const baseExam = room.exam_data || exams.find(e => e.id === room.exam_id) || {
      id: room.exam_id,
      title: room.exam_title,
      duration: room.duration,
      questions: []
    };

    const { questions: finalQuestions, shuffleLayout } = prepareRoomQuestions(
      baseExam.questions || [],
      room.shuffle_questions,
      room.shuffle_answers
    );

    const examWithTikz = {
      ...baseExam,
      duration: room.duration || baseExam.duration || 45,
      questions: finalQuestions,
      shuffleLayout,
      cached_svgs: room.cached_svgs || null
    };

    setCurrentRoom(room);
    setCurrentExam(examWithTikz);
    setUserAnswers({});
    setFlaggedQuestions({});
    setTimeLeft((room.duration || 45) * 60);
    setViolationsCount(0);
    violationsCountRef.current = 0;
    lastViolationTimeRef.current = 0;
    isWarningModalOpenRef.current = false;
    setShowAntiCheatWarning(false);
    isSubmittingExamRef.current = false;
    setShowSubmitConfirmModal(false);
    setAntiCheatReason('');
    setExamMode('taking');

    if (room.force_fullscreen) {
      try {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => { });
        }
      } catch { }
    }
  };

  // Chống gian lận khi học sinh đang làm bài trong phòng thi trực tuyến
  useEffect(() => {
    if (examMode !== 'taking' || !currentRoom) {
      document.body.classList.remove('exam-taking-mode');
      return;
    }

    document.body.classList.add('exam-taking-mode');

    const maxAllowed = currentRoom.max_violations !== undefined ? Number(currentRoom.max_violations) : 1;

    const handleViolation = (reason) => {
      // 0. Nếu đang trong tiến trình nộp bài hoặc đang mở popup xác nhận nộp bài -> TUYỆT ĐỐI không tính vi phạm!
      if (isSubmittingExamRef.current) return;
      if (examMode !== 'taking') return;

      const now = Date.now();
      // 1. Nếu modal cảnh báo đang mở -> học sinh đang xem cảnh báo này, không đếm dồn thêm vi phạm
      if (isWarningModalOpenRef.current) return;
      // 2. Chống sự kiện bắn đồng thời: blur, visibilitychange và fullscreenchange thường bắn cùng lúc cách nhau vài mili-giây
      if (now - lastViolationTimeRef.current < 2500) return;

      lastViolationTimeRef.current = now;
      const nextCount = violationsCountRef.current + 1;
      violationsCountRef.current = nextCount;
      setViolationsCount(nextCount);
      setAntiCheatReason(reason);

      const willAutoSubmit = maxAllowed === 0 || nextCount > maxAllowed;
      const enrolledCand = candidateInfo?.name ? candidateInfo : (getEnrolledStudentInfo() || candidateInfo || {});
      reportRoomViolation({
        roomId: currentRoom.id,
        examId: currentExam?.id,
        studentId: enrolledCand?.id || enrolledCand?.phone || currentStudentId || 'Thí sinh',
        studentCode: enrolledCand?.displayCode || (enrolledCand?.id ? getDisplayStudentCode({ id: enrolledCand.id }) : ''),
        studentName: enrolledCand?.name || (isStudent ? 'Học sinh' : 'Thí sinh'),
        studentClass: enrolledCand?.class || '',
        reason,
        violationsCount: nextCount,
        maxAllowed,
        isFinalSubmit: willAutoSubmit,
      });

      if (willAutoSubmit) {
        // Tái phạm vượt quá giới hạn -> Tự động nộp bài!
        isWarningModalOpenRef.current = false;
        setShowAntiCheatWarning(false);
        executeSubmitExam(true, true);
      } else {
        // Trong giới hạn cảnh báo -> Hiện popup cảnh báo
        isWarningModalOpenRef.current = true;
        setShowAntiCheatWarning(true);
      }
    };

    const onVisibilityChange = () => {
      if (isSubmittingExamRef.current) return;
      if (document.hidden) {
        handleViolation('Chuyển sang tab khác hoặc thu nhỏ trình duyệt');
      }
    };

    const onWindowBlur = () => {
      if (isSubmittingExamRef.current) return;
      handleViolation('Rời khỏi màn hình bài thi (chuyển tab hoặc ứng dụng khác)');
    };

    const onFullscreenChange = () => {
      if (isSubmittingExamRef.current) return;
      if (currentRoom.force_fullscreen && !document.fullscreenElement) {
        handleViolation('Thoát chế độ toàn màn hình');
      }
    };

    const onBeforeUnload = (e) => {
      if (isSubmittingExamRef.current) return;
      e.preventDefault();
      e.returnValue = 'Bạn đang trong bài thi trực tuyến! Nếu rời đi bài thi sẽ bị mất hoặc tự động nộp điểm.';
      return e.returnValue;
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    if (currentRoom.force_fullscreen) {
      document.addEventListener('fullscreenchange', onFullscreenChange);
    }
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      document.body.classList.remove('exam-taking-mode');
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
      if (currentRoom.force_fullscreen) {
        document.removeEventListener('fullscreenchange', onFullscreenChange);
      }
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [examMode, currentRoom]);

  useEffect(() => {
    if (isStudent && currentStudentId && examMode === 'list') {
      getStudentHistory(currentStudentId).then(history => {
        setCompletedExamsMap(history || {});
      });
    }
  }, [isStudent, currentStudentId, examMode]);

  useEffect(() => {
    if (isTeacher && examMode === 'list') {
      const savedClasses = localStorage.getItem('edumanager_classes_data_v2') || localStorage.getItem('edumanager_classes_data');
      let enrolledStudents = {};
      if (savedClasses) {
        try {
          const classes = JSON.parse(savedClasses);
          classes.forEach(cls => {
            cls.students?.forEach(s => {
              enrolledStudents[s.id] = { name: s.name, className: cls.name };
            });
          });
        } catch (e) {
          console.error(e);
        }
      }

      getAllExamSessions().then(allHistory => {
        const stats = {};
        Object.keys(allHistory).forEach(examId => {
          const validSessions = allHistory[examId]
            .filter(session => enrolledStudents[session.studentId])
            .map(session => ({
              ...session,
              studentName: enrolledStudents[session.studentId]?.name || 'Ẩn danh',
              className: enrolledStudents[session.studentId]?.className || ''
            }));

          if (validSessions.length > 0) {
            stats[examId] = validSessions;
          }
        });
        setTeacherExamStats(stats);
      });
    }
  }, [isTeacher, examMode]);

  // Auto-resume from Dashboard or Page Reload (F5)
  useEffect(() => {
    if (hasCheckedAutoResumeRef.current) return;
    if (trackingId && exams.length > 0) {
      hasCheckedAutoResumeRef.current = true; // Đánh dấu đã kiểm tra auto-resume một lần

      const entry = getUnfinishedExam(trackingId);
      const targetExamId = location.state?.resumeExamId;

      if (entry && entry.examId === targetExamId) {
        const ex = exams.find(e => e.id === entry.examId);
        if (ex && examMode !== 'taking') {
          setCurrentExam(ex);
          setUserAnswers(entry.answers || {});
          setFlaggedQuestions(entry.flagged || {});
          setTimeLeft(entry.timeLeft || (ex.duration * 60));
          setExamMode('taking');
          setCurrentQuestionIndex(0);

          navigate(location.pathname, { replace: true });
        }
      }
    }
  }, [location.state, trackingId, exams, navigate, location.pathname, examMode]);

  // Handle start exam from Notification
  const lastHandledTargetIdRef = useRef(null);
  useEffect(() => {
    const targetExamId = location.state?.targetExamId;
    if (!targetExamId) return;
    if (lastHandledTargetIdRef.current === targetExamId) return;

    if (exams.length > 0) {
      lastHandledTargetIdRef.current = targetExamId;
      const ex = exams.find(e => e.id === targetExamId);
      if (ex && examMode === 'list') {
        if (ex.questions && ex.questions.length > 0) {
          setCurrentExam(ex);
          setCurrentQuestionIndex(0);
          setUserAnswers({});
          setFlaggedQuestions({});
          setTimeLeft(ex.duration * 60);
          setExamMode('taking');
        } else {
          alert('Đề thi này chưa có câu hỏi hoặc đang được cập nhật.');
        }

        // Clear state to avoid reopening on reload
        navigate(location.pathname, { replace: true, state: {} });
      }
    }
  }, [location.state, exams, examMode, navigate, location.pathname]);

  // Cập nhật banner trạng thái đề đang làm dở khi ở màn hình danh sách
  useEffect(() => {
    if (examMode === 'list' && trackingId) {
      setPendingExamEntry(getUnfinishedExam(trackingId));
    } else {
      setPendingExamEntry(null);
    }
  }, [examMode, trackingId]);

  // Đảm bảo cuộn lên đầu trang khi bắt đầu làm bài hoặc đổi chế độ
  useEffect(() => {
    const scrollToTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      const pageContainer = document.querySelector('.page-container');
      if (pageContainer) pageContainer.scrollTop = 0;
      const list = document.querySelector('.exam-questions-list');
      if (list) list.scrollTop = 0;
      const mainContent = document.querySelector('.main-content');
      if (mainContent) mainContent.scrollTop = 0;
    };

    scrollToTop();
    // Đảm bảo thực thi sau khi React render DOM xong
    const timer = setTimeout(scrollToTop, 50);
    return () => clearTimeout(timer);
  }, [examMode, currentExam]);

  // Bắt đầu làm bài thi
  const handleStartExam = (exam) => {
    if (!exam.questions || exam.questions.length === 0) {
      if (isTeacher) {
        handleOpenEditSpecificExam(exam, { id: exam.curriculumId || exam.id, name: exam.title, duration: exam.duration }, { chapterId: exam.chapterId }, exam.grade);
      } else {
        alert('Bài kiểm tra này đang được giáo viên cập nhật đề. Vui lòng quay lại sau!');
      }
      return;
    }

    if (trackingId) {
      const entry = getUnfinishedExam(trackingId);
      if (entry) {
        if (entry.examId === exam.id) {
          if (window.confirm('Bạn có tiến trình làm dở cho đề thi này. Bạn muốn TIẾP TỤC làm (OK) hay LÀM LẠI TỪ ĐẦU (Cancel)?')) {
            setCurrentExam(exam);
            setUserAnswers(entry.answers || {});
            setFlaggedQuestions(entry.flagged || {});
            setTimeLeft(entry.timeLeft || (exam.duration * 60));
            setExamMode('taking');
            return;
          } else {
            clearUnfinishedExam(trackingId);
          }
        } else {
          const unfinishedExamObj = exams.find(e => e.id === entry.examId);
          const unfinishedExamName = unfinishedExamObj ? unfinishedExamObj.title : 'một đề thi khác';
          if (!window.confirm(`⚠️ CẢNH BÁO: Bạn đang có bài làm dở ở "${unfinishedExamName}".\n\nNếu bạn bắt đầu đề mới này, tiến trình của bài cũ sẽ BỊ XÓA BỎ hoàn toàn.\nBạn có chắc chắn muốn làm đề mới không?`)) {
            return;
          } else {
            clearUnfinishedExam(trackingId);
          }
        }
      }
    }

    setCurrentExam(exam);
    setUserAnswers({});
    setFlaggedQuestions({});
    setTimeLeft(exam.duration * 60);
    isSubmittingExamRef.current = false;
    setShowSubmitConfirmModal(false);
    setShowAntiCheatWarning(false);
    isWarningModalOpenRef.current = false;
    setExamMode('taking');
  };

  // Đồng hồ đếm ngược
  useEffect(() => {
    if (examMode === 'taking' && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            executeSubmitExam(true, false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [examMode, timeLeft]);

  // Tự động lưu tiến độ làm bài (chỉ áp dụng cho tự luyện tập ở nhà, không lưu khi thi phòng trực tuyến)
  useEffect(() => {
    if (examMode !== 'taking' || !currentExam || !trackingId || currentRoom) return;
    saveUnfinishedExam(trackingId, currentExam.id, {
      answers: userAnswers,
      flagged: flaggedQuestions,
      timeLeft,
    });
  }, [userAnswers, flaggedQuestions, examMode, currentExam, trackingId, timeLeft, currentRoom]);

  // Nộp bài thi: Kích hoạt modal xác nhận hoặc nộp tự động
  const handleSubmitExam = (autoSubmit = false, isViolation = false) => {
    if (!currentExam) return;

    if (!autoSubmit) {
      // Đặt ngay cờ nộp bài để chặn hoàn toàn mọi sự kiện blur / fullscreenchange gây cảnh báo gian lận sai
      isSubmittingExamRef.current = true;
      setShowAntiCheatWarning(false);
      isWarningModalOpenRef.current = false;
      setShowSubmitConfirmModal(true);
      return;
    }

    // Tự động nộp bài khi hết giờ hoặc vi phạm quá số lần
    executeSubmitExam(autoSubmit, isViolation);
  };

  // Thực thi nộp bài thi và tính toán điểm số
  const executeSubmitExam = async (autoSubmit = false, isViolation = false) => {
    if (!currentExam) return;

    // Giữ cờ nộp bài luôn bật trong suốt quá trình nộp và chuyển trang
    isSubmittingExamRef.current = true;
    setShowAntiCheatWarning(false);
    isWarningModalOpenRef.current = false;

    clearInterval(timerRef.current);

    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => { });
    }

    let correctCount = 0;
    let totalCalculatedScore = 0;
    let hardQCount = 0;
    let hardQCorrect = 0;
    let maxConsecutiveMC = 0;
    let currentConsecutiveMC = 0;
    const hasPointsConfig = !!currentExam.pointsConfig;
    const pConfig = currentExam.pointsConfig || {
      multipleChoice: 0,
      shortAnswer: 0,
      trueFalse: { correct1: 0, correct2: 0, correct3: 0, correct4: 0 }
    };

    currentExam.questions.forEach((q, idx) => {
      const uAns = getStudentAnswerForQuestion(userAnswers, q, idx);
      let isQuestionCorrect = false;

      if (q.questionType === 'true_false') {
        let subCorrect = 0;
        let hasAnyPick = false;
        (q.options || []).forEach((opt, optIdx) => {
          let userPick = uAns?.[opt.key]
            ?? uAns?.[opt.key?.toLowerCase()]
            ?? uAns?.[opt.key?.toUpperCase()];
          if (userPick === undefined && Array.isArray(uAns)) {
            userPick = uAns[optIdx];
          }
          if (userPick !== undefined && userPick !== null && userPick !== '') {
            hasAnyPick = true;
          }
          const normUser = (userPick === true || userPick === 'T' || userPick === 'true' || userPick === 'Đúng')
            ? 'T'
            : ((userPick === false || userPick === 'F' || userPick === 'false' || userPick === 'Sai') ? 'F' : userPick);
          const expected = opt.isCorrectTrue ? 'T' : 'F';
          if (normUser === expected) subCorrect += 1;
        });

        if (subCorrect === 4 && hasAnyPick) { correctCount += 1; isQuestionCorrect = true; }

        if (hasPointsConfig && hasAnyPick) {
          const tfConfig = pConfig.trueFalse || {};
          if (subCorrect === 1) totalCalculatedScore += (parseFloat(tfConfig.correct1) || 0);
          else if (subCorrect === 2) totalCalculatedScore += (parseFloat(tfConfig.correct2) || 0);
          else if (subCorrect === 3) totalCalculatedScore += (parseFloat(tfConfig.correct3) || 0);
          else if (subCorrect === 4) totalCalculatedScore += (parseFloat(tfConfig.correct4) || 0);
        }
      } else if (q.questionType === 'short_answer') {
        const cleanUser = String(uAns || '').trim().replace(/,/g, '.');
        const cleanTarget = String(q.correctAnswer || '').trim().replace(/,/g, '.');
        const numUser = Number(cleanUser);
        const numTarget = Number(cleanTarget);
        const isNumericMatch = !isNaN(numUser) && !isNaN(numTarget) && cleanUser !== '' && cleanTarget !== '' && numUser === numTarget;
        if ((cleanUser !== '' && cleanUser === cleanTarget) || isNumericMatch) {
          correctCount += 1;
          isQuestionCorrect = true;
          if (hasPointsConfig) totalCalculatedScore += (parseFloat(pConfig.shortAnswer) || 0);
        }
      } else {
        const uVal = (uAns !== undefined && uAns !== null) ? String(uAns).trim().toUpperCase() : '';
        const targetVal = (q.correctAnswer !== undefined && q.correctAnswer !== null) ? String(q.correctAnswer).trim().toUpperCase() : '';
        if (uVal !== '' && targetVal !== '' && uVal === targetVal) {
          correctCount += 1;
          isQuestionCorrect = true;
          if (hasPointsConfig) totalCalculatedScore += (parseFloat(pConfig.multipleChoice) || 0);
        }
      }

      // Kiểm tra Kính Vạn Hoa (câu hỏi khó)
      let isHard = false;
      if (q.tags && q.tags.length > 0) {
        const tag = q.tags[0];
        const match = tag.trim().match(/^([0-9])([DHC])([0-9])([YNBHVKCG])([0-9]+)-([0-9]+)$/i);
        if (match && ['V', 'K', 'C', 'G'].includes(match[4].toUpperCase())) {
          isHard = true;
        } else if (tag.toUpperCase().includes('VDC') || tag.toUpperCase().includes('VD')) {
          isHard = true;
        }
      }
      if (isHard) {
        hardQCount++;
        if (isQuestionCorrect) {
          hardQCorrect++;
        }
      }

      // Kiểm tra Mắt Cú Tinh Tường
      if (q.questionType === 'multiple_choice') {
        if (isQuestionCorrect) {
          currentConsecutiveMC++;
          maxConsecutiveMC = Math.max(maxConsecutiveMC, currentConsecutiveMC);
        } else {
          currentConsecutiveMC = 0;
        }
      }
    });

    const totalQuestions = currentExam.questions.length;
    const score = hasPointsConfig
      ? Number(totalCalculatedScore.toFixed(2))
      : (totalQuestions > 0 ? Number(((correctCount / totalQuestions) * 10).toFixed(1)) : 0);
    const timeSpentSeconds = (currentExam.duration * 60) - timeLeft;

    let speedBonusXP = 0;
    if (timeSpentSeconds <= (currentExam.duration * 60) * 0.5) {
      speedBonusXP = 200;
    } else if (timeSpentSeconds <= (currentExam.duration * 60) * 0.8) {
      speedBonusXP = 100;
    }

    setExamResult({
      score,
      correctCount,
      totalQuestions,
      timeSpentSeconds,
      speedBonusXP,
      isViolationSubmit: isViolation,
      violationsCount: violationsCountRef.current || violationsCount,
      submittedAt: new Date().toLocaleTimeString('vi-VN')
    });

    // Lưu kết quả phòng thi trực tuyến nếu đang thi qua phòng
    if (currentRoom) {
      const studentIdToSave = candidateInfo.id || candidateInfo.phone || currentStudentId || `guest_${Date.now()}`;
      const studentCodeToSave = candidateInfo.displayCode || (candidateInfo.id ? getDisplayStudentCode({ id: candidateInfo.id }) : '') || candidateInfo.phone || '';
      const studentNameToSave = candidateInfo.name || (isStudent ? 'Học sinh' : 'Thí sinh');
      try {
        await submitRoomExamSession({
          roomId: currentRoom.id,
          examId: currentExam.id,
          studentId: studentIdToSave,
          studentCode: studentCodeToSave,
          studentName: studentNameToSave,
          studentClass: candidateInfo.class || '',
          studentPhone: candidateInfo.phone || '',
          answers: userAnswers,
          flagged: flaggedQuestions,
          score: Number(score),
          correctCount,
          totalQuestions,
          timeSpent: timeSpentSeconds,
          violationsCount: violationsCountRef.current || violationsCount,
          isViolationSubmit: isViolation,
          shuffleLayout: currentExam.shuffleLayout || null
        });
        localStorage.setItem(`room_${currentRoom.id}_candidate_id`, studentIdToSave);
        setHasRoomSubmitted(true);
      } catch (err) {
        console.warn('Lỗi lưu kết quả phòng thi trực tuyến:', err);
      }
    }

    // Lưu kết quả lên Supabase và cập nhật gamification
    try {
      // Tính Lội Ngược Dòng & Nhà Thám Hiểm (Cần check điểm cũ TRƯỚC KHI lưu)
      let bestPastScore = -1;
      let totalUniqueExams = 0;
      if (isStudent && currentStudentId) {
        const examHistory = await getStudentHistory(currentStudentId);
        const pastAttempts = examHistory[currentExam.id] || [];
        bestPastScore = pastAttempts.reduce((max, a) => Math.max(max, Number(a.score)), -1);

        totalUniqueExams = Object.keys(examHistory).length;
        if (pastAttempts.length === 0) totalUniqueExams++; // Đề thi này là mới tinh
      }

      // 1. Lưu phiên thi
      if (isStudent && currentStudentId) {
        await submitExamSession({
          examId: currentExam.id,
          studentId: currentStudentId,
          classId: null,
          answers: userAnswers,
          flagged: flaggedQuestions,
          score: Number(score),
          correctCount,
          totalQuestions,
          timeSpent: timeSpentSeconds,
        });
      }

      // 2. Gamification (XP, Streak, Badges)
      if (isStudent && currentStudentId) {
        const myGami = await getGamification(currentStudentId);
        const today = new Date().toLocaleDateString('en-CA');

        // Cập nhật Streak
        if (myGami.lastActiveDate !== today) {
          if (!myGami.lastActiveDate) {
            myGami.streak = 1;
          } else {
            const lastDate = new Date(myGami.lastActiveDate);
            const currentDate = new Date(today);
            const diffDays = Math.ceil(Math.abs(currentDate - lastDate) / (1000 * 60 * 60 * 24));
            myGami.streak = diffDays === 1 ? (myGami.streak || 0) + 1 : 1;
          }
          myGami.lastActiveDate = today;
        }

        // Tính XP
        let gainedXP = Math.floor(Number(score) * 70) + speedBonusXP;
        let isSpeedster = false;
        if (timeSpentSeconds <= (currentExam.duration * 60) * 0.8) {
          if (Number(score) >= 8.5) isSpeedster = true;
        }
        myGami.xp = (myGami.xp || 0) + gainedXP;

        // Xử lý Huy hiệu nâng cao
        const parsedBadges = parseUserBadges(myGami.badges);

        // 1. Tốc Độ (time <= 80%, score >= 8.5)
        if (isSpeedster && !parsedBadges.speed.unlocked) {
          parsedBadges.speed.progress++;
        }

        // 2. Ong Chăm Chỉ, Thợ Săn Chuỗi, Kỷ Luật Thép
        if (!parsedBadges.hardworking_bee.unlocked) {
          parsedBadges.hardworking_bee.progress = Math.min(myGami.streak, 7);
        }
        if (!parsedBadges.streak_hunter.unlocked) {
          parsedBadges.streak_hunter.progress = Math.min(myGami.streak, 14);
        }
        if (!parsedBadges.iron_discipline.unlocked) {
          parsedBadges.iron_discipline.progress = Math.min(myGami.streak, 15);
        }

        // 3. Bách Phát Bách Trúng (10/10)
        if (Number(score) === 10 && !parsedBadges.perfect_shot.unlocked) {
          parsedBadges.perfect_shot.progress++;
        }

        // 4. Lội Ngược Dòng (< 5 lên >= 8.5)
        if (bestPastScore >= 0 && bestPastScore < 5 && Number(score) >= 8.5 && !parsedBadges.comeback.unlocked) {
          parsedBadges.comeback.progress++;
        }

        // 5. Kính Vạn Hoa (100% câu khó đúng)
        if (hardQCount > 0 && hardQCorrect === hardQCount && !parsedBadges.kaleidoscope.unlocked) {
          parsedBadges.kaleidoscope.progress++;
        }

        // 6. Mắt Cú Tinh Tường (12 câu trắc nghiệm đúng liên tiếp)
        if (maxConsecutiveMC >= 12 && !parsedBadges.eagle_eye.unlocked) {
          parsedBadges.eagle_eye.progress++;
        }

        // 7. Cú Đêm Học Bài & Dậy Sớm Đỗ Đạt
        const hour = new Date().getHours();
        const min = new Date().getMinutes();
        const timeFloat = hour + (min / 60);
        if (timeFloat >= 21.0 && timeFloat <= 23.5 && Number(score) >= 8.0 && !parsedBadges.night_owl.unlocked) {
          parsedBadges.night_owl.progress++;
        }
        if (timeFloat <= 6.5 && !parsedBadges.early_bird.unlocked) {
          parsedBadges.early_bird.progress++;
        }

        // 8. Nhà Thám Hiểm (10 đề thi khác nhau)
        if (!parsedBadges.explorer.unlocked) {
          parsedBadges.explorer.progress = Math.min(totalUniqueExams, 10);
        }

        // 9. Chiến Thần Vận Dụng (THPTQG đạt 10/10)
        const isTHPTQG = currentExam.category === 'grade-thptqg' || (currentExam.title && (currentExam.title.toUpperCase().includes('THPTQG') || currentExam.title.toUpperCase().includes('TỐT NGHIỆP') || currentExam.title.toUpperCase().includes('ĐẠI HỌC')));
        if (isTHPTQG && Number(score) === 10 && !parsedBadges.master_of_hard.unlocked) {
          parsedBadges.master_of_hard.progress++;
        }

        // 10. Chiến Binh Không Bỏ Cuộc (>= 22 câu, không bỏ sót)
        const answeredCount = Object.keys(userAnswers).length;
        if (totalQuestions >= 22 && answeredCount === totalQuestions && !parsedBadges.unyielding_warrior.unlocked) {
          parsedBadges.unyielding_warrior.progress++;
        }

        // Lưu lại badges
        myGami.badges = encodeUserBadges(parsedBadges);

        await updateGamification(currentStudentId, myGami);
      }

      // 3. Xóa trạng thái làm dở
      if (trackingId) {
        clearUnfinishedExam(trackingId);
      }
    } catch (e) {
      console.error('Lỗi khi lưu kết quả thi:', e);
    }

    setExamMode('result');
  };

  const handleSelectOption = (questionId, optionKey) => {
    setUserAnswers({ ...userAnswers, [questionId]: optionKey });
  };

  const handleSelectTrueFalse = (questionId, subKey, val) => {
    const currentTF = userAnswers[questionId] || {};
    setUserAnswers({
      ...userAnswers,
      [questionId]: {
        ...currentTF,
        [subKey]: val
      }
    });
  };

  const handleInputShortAns = (questionId, textVal) => {
    setUserAnswers({ ...userAnswers, [questionId]: textVal });
  };

  const toggleFlagQuestion = (questionId) => {
    setFlaggedQuestions({ ...flaggedQuestions, [questionId]: !flaggedQuestions[questionId] });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const calculateMaxScore = (exam) => {
    if (!exam || !exam.pointsConfig) return 10;
    let max = 0;
    const pConfig = exam.pointsConfig;
    (exam.questions || []).forEach(q => {
      if (q.questionType === 'multiple_choice' || !q.questionType) max += parseFloat(pConfig.multipleChoice) || 0;
      else if (q.questionType === 'short_answer') max += parseFloat(pConfig.shortAnswer) || 0;
      else if (q.questionType === 'essay') max += parseFloat(pConfig.essay) || 0;
      else if (q.questionType === 'true_false') max += parseFloat(pConfig.trueFalse?.correct4) || 0;
    });
    return Number(max.toFixed(2));
  };

  // ===================== CRUD GIÁO VIÊN (SOẠN ĐỀ LATEX) =====================
  const handleOpenAddExam = () => {
    const defaultGrade = activeGradeFilter || 'grade-12';
    const cur = ALL_CURRICULA[defaultGrade]?.data;
    const firstChap = cur ? cur[0] : null;
    const firstItem = firstChap ? firstChap.items[0] : null;

    setEditingExamId(null);
    setExamFormData({
      grade: defaultGrade,
      chapterId: firstChap?.chapterId || '',
      itemId: firstItem?.id || '',
      title: defaultGrade === 'grade-thptqg' ? 'Đề thi thử THPT Quốc Gia mới' : (defaultGrade === 'grade-vact' ? 'Đề thi thử VACT mới' : (firstItem?.name ? `${firstItem.name} (Đề mới)` : 'Bài kiểm tra mới')),
      duration: defaultGrade === 'grade-thptqg' ? 90 : (defaultGrade === 'grade-vact' ? 60 : 15),
      latexBulkCode: '', // Để trống để hiển thị placeholder mờ gợi ý
      pointsConfig: {
        ...DEFAULT_POINTS_CONFIG,
        trueFalse: { ...DEFAULT_POINTS_CONFIG.trueFalse }
      }
    });
    lastImmediateParsedCodeRef.current = '';
    setEditorQuestions([]);
    setIsEditorOpen(true);
  };

  const handleOpenAddNewExamToLesson = (item, chapter, gradeKey) => {
    const existingList = getExamsByCurriculumId(item.id);
    const newIndex = existingList.length + 1;

    setEditingExamId(null); // Tạo đề mới độc lập
    setExamFormData({
      grade: gradeKey,
      chapterId: chapter?.chapterId || '',
      itemId: item.id,
      title: `${item.name} - Đề số ${newIndex}`,
      duration: item.duration || 15,
      latexBulkCode: '',
      pointsConfig: {
        ...DEFAULT_POINTS_CONFIG,
        trueFalse: { ...DEFAULT_POINTS_CONFIG.trueFalse }
      }
    });
    lastImmediateParsedCodeRef.current = '';
    setEditorQuestions([]);
    setIsEditorOpen(true);
  };

  const handleOpenEditSpecificExam = (exam, item, chapter, gradeKey) => {
    try {
      const qs = exam.questions || [];
      const hasExistingQs = qs.length > 0;
      const latexStr = (typeof exam.latexBulkCode === 'string' && exam.latexBulkCode.length > 0)
        ? exam.latexBulkCode
        : (hasExistingQs ? questionsToLatexString(qs) : '');

      setEditingExamId(exam.id);
      setExamFormData({
        grade: exam.grade || gradeKey,
        chapterId: exam.chapterId || chapter?.chapterId || '',
        itemId: exam.curriculumId || item?.id || exam.id,
        title: exam.title,
        duration: exam.duration || 15,
        latexBulkCode: latexStr,
        pointsConfig: exam.pointsConfig
          ? {
            ...DEFAULT_POINTS_CONFIG,
            ...exam.pointsConfig,
            trueFalse: { ...DEFAULT_POINTS_CONFIG.trueFalse, ...(exam.pointsConfig.trueFalse || {}) }
          }
          : { ...DEFAULT_POINTS_CONFIG, trueFalse: { ...DEFAULT_POINTS_CONFIG.trueFalse } }
      });
      lastImmediateParsedCodeRef.current = latexStr;
      setEditorQuestions(hasExistingQs ? qs.map(cleanQuestionObj) : []);
      setIsEditorOpen(true);
    } catch (e) {
      alert("Error in handleOpenEditSpecificExam: " + e.message);
      console.error(e);
    }
  };

  const handleDownloadTex = (exam) => {
    try {
      const qs = exam.questions || [];
      const hasExistingQs = qs.length > 0;
      const latexStr = (typeof exam.latexBulkCode === 'string' && exam.latexBulkCode.length > 0)
        ? exam.latexBulkCode
        : (hasExistingQs ? questionsToLatexString(qs) : '');

      if (!latexStr) {
        alert("Đề thi này chưa có nội dung (không có câu hỏi).");
        return;
      }

      const blob = new Blob([latexStr], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${exam.title || 'de_thi'}.tex`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Error downloading tex:", e);
      alert("Có lỗi xảy ra khi tải file .tex");
    }
  };

  const handleDeleteSpecificExam = async (examId, examTitle) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa đề thi "${examTitle}" không?`)) {
      try {
        const res = await deleteExam(examId);
        if (res && res.success === false) {
          throw new Error(res.error || 'Lỗi xóa đề thi trên máy chủ');
        }
        setExams(prev => prev.filter(e => e.id !== examId));
      } catch (err) {
        console.error('Lỗi khi xóa đề thi:', err);
        alert('Không thể xóa đề thi: ' + (err.message || 'Vui lòng thử lại.'));
      }
    }
  };

  const handleOpenEditFreeformExam = (exam) => {
    const qs = exam.questions || [];
    const hasExistingQs = qs.length > 0;
    const latexStr = (typeof exam.latexBulkCode === 'string' && exam.latexBulkCode.length > 0)
      ? exam.latexBulkCode
      : (hasExistingQs ? questionsToLatexString(qs) : '');

    setEditingExamId(exam.id);
    setExamFormData({
      grade: exam.grade,
      chapterId: '',
      itemId: exam.curriculumId || exam.id,
      title: exam.title,
      duration: exam.duration || 60,
      latexBulkCode: latexStr,
      pointsConfig: exam.pointsConfig
        ? {
          ...DEFAULT_POINTS_CONFIG,
          ...exam.pointsConfig,
          trueFalse: { ...DEFAULT_POINTS_CONFIG.trueFalse, ...(exam.pointsConfig.trueFalse || {}) }
        }
        : { ...DEFAULT_POINTS_CONFIG, trueFalse: { ...DEFAULT_POINTS_CONFIG.trueFalse } }
    });
    lastImmediateParsedCodeRef.current = latexStr;
    setEditorQuestions(hasExistingQs ? qs.map(cleanQuestionObj) : []);
    setIsEditorOpen(true);
  };

  const handleDeleteFreeformExam = async (examId, examTitle) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa đề thi "${examTitle}" không?`)) {
      try {
        const res = await deleteExam(examId);
        if (res && res.success === false) {
          throw new Error(res.error || 'Lỗi xóa đề thi trên máy chủ');
        }
        setExams(prev => prev.filter(e => e.id !== examId));
      } catch (err) {
        console.error('Lỗi khi xóa đề thi:', err);
        alert('Không thể xóa đề thi tự do: ' + (err.message || 'Vui lòng thử lại.'));
      }
    }
  };

  const handleToggleHideExam = async (examId) => {
    const target = exams.find(ex => ex.id === examId);
    if (!target) return;
    const updated = { ...target, isHidden: !target.isHidden };
    setExams(prev => prev.map(ex => ex.id === examId ? updated : ex));
    try {
      const res = await saveExam(updated);
      if (res && res.success === false) {
        throw new Error(res.error || 'Không thể cập nhật lên máy chủ');
      }
      if (res?.exam) {
        setExams(prev => prev.map(ex => ex.id === examId ? res.exam : ex));
      }
    } catch (err) {
      console.error('Lỗi lưu trạng thái ẩn/hiện đề thi:', err);
      setExams(prev => prev.map(ex => ex.id === examId ? target : ex));
      alert('Không thể cập nhật trạng thái ẩn/hiện đề thi: ' + (err.message || 'Vui lòng thử lại.'));
    }
  };

  const handleDeleteStudentSession = async (e, session, examId) => {
    e.stopPropagation();
    if (!window.confirm(`Bạn có chắc muốn xóa bài làm của học sinh ${session.studentName}?`)) return;

    try {
      await deleteExamSession(session.id, session.studentId, examId, session.completedAt);

      setTeacherExamStats(prev => {
        const stats = { ...prev };
        if (stats[examId]) {
          stats[examId] = stats[examId].filter(s => s.completedAt !== session.completedAt || s.studentId !== session.studentId);
        }
        return stats;
      });
    } catch {
      alert('Có lỗi xảy ra khi xóa. Vui lòng thử lại.');
    }
  };

  const handleGradeChangeInModal = (newGrade) => {
    const cur = ALL_CURRICULA[newGrade]?.data;
    const firstChap = cur ? cur[0] : null;
    const firstItem = firstChap ? firstChap.items[0] : null;

    setExamFormData(prev => ({
      ...prev,
      grade: newGrade,
      chapterId: firstChap?.chapterId || '',
      itemId: firstItem?.id || '',
      title: newGrade === 'grade-thptqg' ? 'Đề thi THPT Quốc Gia mới' : (newGrade === 'grade-vact' ? 'Đề thi ĐGNL VACT mới' : (firstItem?.name || prev.title)),
      duration: newGrade === 'grade-thptqg' ? 90 : (newGrade === 'grade-vact' ? 60 : 15)
    }));
  };

  const handleChapterChangeInModal = (newChapId) => {
    const cur = ALL_CURRICULA[examFormData.grade]?.data;
    const targetChap = cur?.find(c => c.chapterId === newChapId);
    const firstItem = targetChap?.items[0];

    setExamFormData(prev => ({
      ...prev,
      chapterId: newChapId,
      itemId: firstItem?.id || '',
      title: firstItem?.name || prev.title
    }));
  };

  const handleItemChangeInModal = (newItemId) => {
    const cur = ALL_CURRICULA[examFormData.grade]?.data;
    const targetChap = cur?.find(c => c.chapterId === examFormData.chapterId);
    const targetItem = targetChap?.items.find(i => i.id === newItemId);

    setExamFormData(prev => ({
      ...prev,
      itemId: newItemId,
      title: targetItem?.name || prev.title,
      duration: targetItem?.duration || prev.duration
    }));
  };

  const processUploadedFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      // Chuẩn hóa Unicode (NFC) nhưng giữ nguyên 100% nội dung mã nguồn LaTeX gốc (kể cả % dư, khoảng trắng, ghi chú)
      const content = event.target.result.normalize('NFC');
      const parsed = parseLatexStringToQuestions(content);
      lastImmediateParsedCodeRef.current = content;
      setEditorQuestions(parsed);
      setExamFormData(prev => ({ ...prev, latexBulkCode: content }));
      setTimeout(() => {
        if (parsed.length > 0) {
          alert(`Đã nạp toàn bộ nội dung tệp "${file.name}" và biên dịch thành công ${parsed.length} câu hỏi!`);
        } else {
          alert(`Đã nạp toàn bộ nội dung file "${file.name}". Vui lòng kiểm tra lại cấu trúc LaTeX!`);
        }
      }, 100);
    };
    reader.readAsText(file);
  };

  const handleUploadTexFile = (e) => {
    const file = e.target.files?.[0];
    processUploadedFile(file);
    if (e.target) e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
  };

  const handleParseLatexInput = () => {
    const existingExam = editingExamId ? exams.find(e => e.id === editingExamId) : null;
    const rawCode = examFormData.latexBulkCode || '';
    const parsed = parseLatexStringToQuestions(rawCode, existingExam?.questions || editorQuestions);
    lastImmediateParsedCodeRef.current = rawCode;
    setEditorQuestions(parsed);
    if (parsed.length > 0) {
      setTimeout(() => {
        alert(`Đã biên dịch xong ${parsed.length} câu hỏi và giữ nguyên 100% mã nguồn LaTeX!`);
      }, 100);
    } else {
      setTimeout(() => {
        alert('Không nhận diện được định dạng câu hỏi. Vui lòng kiểm tra lại mã (VD: \\begin{ex}...\\choice{...}{\\True ...}\\loigiai{...}\\end{ex})');
      }, 100);
    }
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    if (isSavingExam) return;

    let finalQuestions = editorQuestions;
    const existingExam = editingExamId ? exams.find(ex => ex.id === editingExamId) : null;
    const parsed = parseLatexStringToQuestions(examFormData.latexBulkCode, existingExam?.questions || editorQuestions);
    if (parsed.length > 0) {
      finalQuestions = parsed;
    }

    if (finalQuestions.length === 0) {
      alert('Vui lòng nhập nội dung đề thi với ít nhất 1 câu hỏi!');
      return;
    }

    const examId = editingExamId || ('exam_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5));

    const newExamObj = {
      ...(existingExam || {}),
      id: examId,
      curriculumId: examFormData.itemId,
      chapterId: examFormData.chapterId,
      title: examFormData.title || 'Bài kiểm tra',
      grade: examFormData.grade,
      gradeLabel: ALL_CURRICULA[examFormData.grade]?.label || 'Toán học',
      duration: parseInt(examFormData.duration, 10) || 15,
      questions: finalQuestions,
      latexBulkCode: examFormData.latexBulkCode,
      pointsConfig: examFormData.pointsConfig,
      isPublished: existingExam?.isPublished !== undefined ? existingExam.isPublished : true,
      isHidden: existingExam?.isHidden === true,
      createdAt: existingExam?.createdAt || new Date().toISOString(),
    };

    setIsSavingExam(true);
    setTikzCompileStatus('');
    try {
      // Tự động biên dịch & đẩy các hình TikZ mới lên Supabase Storage CDN (ưu tiên local localhost:3001)
      const tikzBlocks = extractExamTikzBlocks(newExamObj);
      if (tikzBlocks.length > 0) {
        const isCompilerLive = await checkBackendHealth();
        if (isCompilerLive) {
          setTikzCompileStatus(`Đang biên dịch hình TikZ (0/${tikzBlocks.length})...`);
          const tikzRes = await buildExamTikzToCdn(
            newExamObj,
            existingExam?.cached_svgs || {},
            null,
            (done, total) => setTikzCompileStatus(`Đang biên dịch hình TikZ (${done}/${total})...`)
          );
          if (tikzRes.bucketMissing && Object.keys(tikzRes.fallbackCache || {}).length > 0) {
            newExamObj.cached_svgs = { ...(existingExam?.cached_svgs || {}), ...tikzRes.fallbackCache };
          }
        }
      }
      setTikzCompileStatus('Đang lưu lên hệ thống...');

      // Lưu trực tiếp lên Supabase trước khi đóng modal để tránh mất đề khi reset/F5
      const saveRes = await saveExam(newExamObj);
      if (saveRes && saveRes.success === false) {
        alert(`⚠️ Không thể lưu đề thi lên máy chủ: ${saveRes.error || 'Lỗi kết nối'}.\nVui lòng kiểm tra kết nối mạng và thử lưu lại!`);
        return;
      }

      const savedExam = saveRes?.exam ? { ...newExamObj, ...saveRes.exam } : newExamObj;

      if (editingExamId) {
        setExams(prev => prev.map(ex => ex.id === editingExamId ? savedExam : ex));
      } else {
        setExams(prev => [savedExam, ...prev.filter(ex => ex.id !== savedExam.id)]);
      }

      let regradeNote = '';
      if (editingExamId) {
        // Tự động chấm lại toàn bộ bài làm của học sinh nếu đề thi được sửa
        try {
          const regradeRes = await regradeExamSessions(savedExam);
          // Cập nhật teacherExamStats state trực tiếp để giáo viên thấy điểm mới ngay lập tức
          setTeacherExamStats(prev => {
            if (!prev[editingExamId]) return prev;
            const updatedSessions = prev[editingExamId].map(session => {
              const recalculated = calculateExamScore(savedExam, session.answers);
              return {
                ...session,
                score: recalculated.score,
                correctCount: recalculated.correctCount,
                totalQuestions: recalculated.totalQuestions
              };
            });
            return {
              ...prev,
              [editingExamId]: updatedSessions
            };
          });

          if (regradeRes.updatedCount > 0) {
            regradeNote = `\n\n🎯 Đã tự động chấm lại và cập nhật điểm mới cho ${regradeRes.updatedCount} bài làm của học sinh!`;
          }
        } catch (regradeErr) {
          console.warn('Lỗi khi tự động chấm lại bài làm sau khi sửa đề:', regradeErr);
        }
      }

      setIsEditorOpen(false);
      alert(`Đã lưu thành công bài kiểm tra: "${savedExam.title}" với ${finalQuestions.length} câu hỏi!${regradeNote}`);
    } finally {
      setIsSavingExam(false);
      setTikzCompileStatus('');
    }
  };

  const handleRegradeExam = async (e, targetExam) => {
    if (e) e.stopPropagation();
    if (!targetExam || !targetExam.id) return;

    try {
      const regradeRes = await regradeExamSessions(targetExam);
      setTeacherExamStats(prev => {
        if (!prev[targetExam.id]) return prev;
        const updatedSessions = prev[targetExam.id].map(session => {
          const recalculated = calculateExamScore(targetExam, session.answers);
          return {
            ...session,
            score: recalculated.score,
            correctCount: recalculated.correctCount,
            totalQuestions: recalculated.totalQuestions
          };
        });
        return {
          ...prev,
          [targetExam.id]: updatedSessions
        };
      });

      alert(`Đã hoàn tất chấm lại bài làm cho đề "${targetExam.title}"! ${regradeRes.updatedCount > 0 ? `Cập nhật điểm mới cho ${regradeRes.updatedCount} bài làm.` : 'Tất cả điểm số hiện tại đã chính xác theo đáp án mới nhất.'}`);
    } catch (err) {
      console.error('Lỗi khi chấm lại bài làm:', err);
      alert('Có lỗi xảy ra khi chấm lại bài làm.');
    }
  };

  const getExamsByCurriculumId = (currId) => {
    const filtered = exams.filter(e => (e.curriculumId === currId || e.id === currId) && e.questions?.length > 0);
    // Sắp xếp đề cũ lên trên (Đề 1), đề mới xuống dưới (Đề 2, 3...)
    return filtered.sort((a, b) => {
      const timeA = (a.createdAt ? new Date(a.createdAt).getTime() : 0) || parseInt(String(a.id).split('_')[1], 10) || 0;
      const timeB = (b.createdAt ? new Date(b.createdAt).getTime() : 0) || parseInt(String(b.id).split('_')[1], 10) || 0;
      return timeA - timeB;
    });
  };

  // Helper render popup xác nhận nộp bài thi (In-app, chống mất focus window)
  const renderSubmitConfirmModal = () => {
    const answeredCount = Object.keys(userAnswers).length;
    const totalCount = currentExam?.questions?.length || 0;
    const unansweredCount = Math.max(0, totalCount - answeredCount);
    const isComplete = answeredCount === totalCount;

    return (
      <AnimatedPopup
        isOpen={Boolean(showSubmitConfirmModal && currentExam)}
        onClose={() => {
          setShowSubmitConfirmModal(false);
          setTimeout(() => {
            isSubmittingExamRef.current = false;
          }, 600);
        }}
        overlayClassName="oem-overlay"
        overlayStyle={{ zIndex: 9999998 }}
        containerClassName="card"
        containerStyle={{
          maxWidth: 440,
          width: '92%',
          padding: '2.25rem 1.75rem',
          textAlign: 'center',
          background: 'var(--surface-color, #ffffff)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.3)',
          borderRadius: '1.25rem',
          border: '1px solid var(--border-color)',
        }}
      >
        <div style={{
          width: 64,
          height: 64,
          borderRadius: '50%',
          background: isComplete ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
          color: isComplete ? '#10b981' : '#f59e0b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1.25rem'
        }}>
          {isComplete ? <CheckCircle size={36} /> : <AlertCircle size={36} />}
        </div>

        <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Xác nhận nộp bài thi
        </h3>

        <p style={{ margin: '0 0 1.5rem 0', color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.55 }}>
          {!isComplete ? (
            <>
              Bạn mới làm được <strong style={{ color: '#f59e0b' }}>{answeredCount} / {totalCount}</strong> câu hỏi.
              <br />
              Vẫn còn <strong style={{ color: '#ef4444' }}>{unansweredCount}</strong> câu chưa trả lời. Bạn có chắc chắn muốn nộp bài bây giờ không?
            </>
          ) : (
            <>
              Bạn đã hoàn thành đủ <strong style={{ color: '#10b981' }}>{totalCount} / {totalCount}</strong> câu hỏi.
              <br />
              Bạn có chắc chắn muốn nộp bài để xem điểm số chi tiết không?
            </>
          )}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '0.75rem', fontSize: '0.92rem', fontWeight: 600, justifyContent: 'center' }}
            onClick={() => {
              setShowSubmitConfirmModal(false);
              setTimeout(() => {
                isSubmittingExamRef.current = false;
              }, 600);
            }}
          >
            Làm tiếp
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{
              padding: '0.75rem',
              fontSize: '0.92rem',
              fontWeight: 700,
              justifyContent: 'center',
              background: '#10b981',
              borderColor: '#10b981',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)'
            }}
            onClick={() => {
              setShowSubmitConfirmModal(false);
              executeSubmitExam(false, false);
            }}
          >
            Nộp bài ngay
          </button>
        </div>
      </AnimatedPopup>
    );
  };

  // Helper render popup cảnh báo chống gian lận
  const renderAntiCheatModal = () => {
    const maxAllowed = currentRoom?.max_violations !== undefined ? Number(currentRoom.max_violations) : 1;
    const remainingWarnings = Math.max(0, maxAllowed - violationsCount);
    const isFinalWarning = remainingWarnings === 0;

    return (
      <AnimatedPopup
        isOpen={Boolean(showAntiCheatWarning && currentRoom)}
        overlayClassName="oem-overlay"
        overlayStyle={{ zIndex: 9999999 }}
        containerClassName="card"
        containerStyle={{
          maxWidth: 480,
          width: '92%',
          padding: '2.25rem 1.75rem',
          textAlign: 'center',
          border: '2px solid #ef4444',
          background: 'var(--surface-color, #ffffff)',
          boxShadow: '0 25px 60px rgba(239, 68, 68, 0.45)',
          borderRadius: '1.25rem',
        }}
      >
        <div style={{
          width: 72,
          height: 72,
          borderRadius: '50%',
          background: 'rgba(239, 68, 68, 0.12)',
          color: '#ef4444',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1.25rem',
          border: '2px dashed rgba(239, 68, 68, 0.4)'
        }}>
          <AlertTriangle size={40} />
        </div>

        <h3 style={{ color: '#ef4444', fontSize: '1.35rem', margin: '0 0 0.5rem 0', fontWeight: 800 }}>
          CẢNH BÁO VI PHẠM LẦN {violationsCount}!
        </h3>

        <p style={{ color: 'var(--text-secondary, #475569)', fontSize: '0.92rem', margin: '0 0 1.25rem 0', lineHeight: '1.5' }}>
          Hệ thống phát hiện: <strong style={{ color: '#dc2626' }}>{antiCheatReason || 'Chuyển tab hoặc rời màn hình làm bài thi'}</strong>
        </p>

        <div style={{
          background: 'rgba(239, 68, 68, 0.06)',
          border: '1.5px solid rgba(239, 68, 68, 0.25)',
          padding: '1.1rem 1rem',
          borderRadius: '0.85rem',
          marginBottom: '1.5rem',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Số lần đã vi phạm
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#ef4444', lineHeight: 1.2, marginTop: 2 }}>
                {violationsCount} <span style={{ fontSize: '1.1rem', color: '#94a3b8', fontWeight: 600 }}>/ {maxAllowed}</span>
              </div>
            </div>

            <div style={{ width: 1, height: 42, background: 'rgba(239, 68, 68, 0.2)' }} />

            <div>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Cảnh báo còn lại
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 900, color: isFinalWarning ? '#dc2626' : '#f59e0b', lineHeight: 1.2, marginTop: 2 }}>
                {remainingWarnings} <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>lần</span>
              </div>
            </div>
          </div>

          <div style={{
            fontSize: '0.82rem',
            color: '#991b1b',
            background: 'rgba(239, 68, 68, 0.12)',
            padding: '0.65rem 0.85rem',
            borderRadius: '0.5rem',
            fontWeight: 600,
            lineHeight: '1.45',
            textAlign: 'left'
          }}>
            {isFinalWarning ? (
              <>
                🚨 <strong>ĐÂY LÀ LẦN CẢNH BÁO CUỐI CÙNG!</strong>
                <div style={{ fontSize: '0.78rem', fontWeight: 500, marginTop: 3 }}>
                  Nếu bạn tiếp tục chuyển tab, thu nhỏ trình duyệt hoặc rời ứng dụng thêm 1 lần nữa, hệ thống sẽ <strong>TỰ ĐỘNG THU BÀI VÀ KHÓA ĐIỂM NGAY LẬP TỨC!</strong>
                </div>
              </>
            ) : (
              <>
                ⚠️ <strong>LƯU Ý QUY CHẾ:</strong> Bạn chỉ còn <strong>{remainingWarnings} lần cảnh báo</strong> nữa. Nếu tiếp tục vi phạm quá {maxAllowed} lần, bài thi sẽ bị tự động thu và nộp điểm.
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{
            width: '100%',
            padding: '0.85rem',
            fontWeight: 700,
            fontSize: '1rem',
            background: '#ef4444',
            borderColor: '#dc2626',
            borderRadius: '0.75rem',
            boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            cursor: 'pointer'
          }}
          onClick={() => {
            setShowAntiCheatWarning(false);
            isWarningModalOpenRef.current = false;
            lastViolationTimeRef.current = Date.now() + 2500;
            if (currentRoom?.force_fullscreen && !document.fullscreenElement) {
              document.documentElement.requestFullscreen().catch(() => { });
            }
          }}
        >
          <ShieldAlert size={18} /> Tôi cam kết không rời tab & Tiếp tục thi
        </button>
      </AnimatedPopup>
    );
  };

  const takingSections = (examMode === 'taking' && currentExam)
    ? groupQuestionsBySection(currentExam.questions)
    : [];

  const examViewMotion = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.16, ease: 'easeOut' },
  };

  // ===================== RENDER: GIAO DIỆN CHUNG VỚI HIỆU ỨNG CHUYỂN CHẾ ĐỘ =====================
  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        {examMode === 'taking' && currentExam ? (
          <motion.div key="exam-taking" className="exam-taking-view" {...examViewMotion}>
            {/* Thanh công cụ cố định trên cùng khi thi trên điện thoại */}
            <div className="mobile-exam-sticky-bar">
              {!currentRoom && (
                <button
                  type="button"
                  className="btn btn-outline mobile-exam-exit-btn"
                  onClick={() => {
                    setShowMobilePalette(false);
                    setExamMode('list');
                  }}
                >
                  <ArrowLeft size={15} />
                  <span>Tạm dừng</span>
                </button>
              )}
              <div className="mobile-exam-timer-pill">
                <Clock size={14} className={timeLeft < 180 ? 'timer-icon-warning' : 'text-primary'} />
                <span className={timeLeft < 180 ? 'timer-warning' : ''}>{formatTime(timeLeft)}</span>
                <span className="m-exam-progress-sep">•</span>
                <span>{Object.keys(userAnswers).length}/{currentExam.questions.length}</span>
              </div>
              <button
                type="button"
                className="btn btn-submit-exam mobile-exam-submit-btn"
                onClick={() => {
                  setShowMobilePalette(false);
                  handleSubmitExam(false);
                }}
              >
                Nộp bài
              </button>
            </div>


            <div className="exam-taking-body">
              <div className="exam-questions-list" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto', paddingRight: '10px' }}>
                {takingSections.map((section) => (
                  <React.Fragment key={`sec-take-${section.partIndex}`}>
                    <div className="exam-section-banner">
                      <h3 className="exam-section-banner-title">{section.title}</h3>
                      <span className="exam-section-banner-count">{section.items.length} câu</span>
                    </div>
                    {section.items.map(({ question: q, globalIndex: index, localNumber }) => {
                      const currentAnswer = userAnswers[q.id];
                      const isFlagged = !!flaggedQuestions[q.id];

                      return (
                        <React.Fragment key={q.id || index}>
                          {q.clusterContext && (
                            <div className="cluster-context-box" style={{ padding: '1.15rem', background: 'var(--surface-color, #f8fafc)', borderLeft: '4px solid #3b82f6', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                              <p style={{ fontWeight: 700, marginBottom: '0.6rem', fontSize: '1.05rem' }}>
                                Dựa vào thông tin dưới đây để trả lời các câu từ {localNumber} đến {localNumber + q.clusterLength - 1}.
                              </p>
                              <div style={{ fontSize: '1.06rem' }}>
                                <MathView text={q.clusterContext} cachedSvgs={currentExam?.cached_svgs || null} />
                              </div>
                            </div>
                          )}
                          <div id={`question-${index}`} className="question-display-card card" style={{ scrollMarginTop: '20px', position: 'relative', zIndex: showKeypad === q.id ? 100 : 1 }}>
                            <div className="question-card-header">
                              <div className="question-number-badge">
                                Câu {localNumber}
                              </div>
                              <button
                                className={`btn-flag ${isFlagged ? 'flagged' : ''}`}
                                onClick={() => toggleFlagQuestion(q.id)}
                                title="Đánh dấu câu này để kiểm tra lại sau"
                              >
                                <Flag size={16} /> {isFlagged ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}
                              </button>
                            </div>

                            <div className="question-math-content">
                              <MathView text={q.content} cachedSvgs={currentExam?.cached_svgs || null} />
                            </div>

                            {q.questionType === 'true_false' && (
                              <div className="tf-options-taking-table">
                                <div className="tf-table-header">
                                  <span>Mệnh đề phát biểu</span>
                                  <div className="tf-col-actions">
                                    <span>Đúng</span>
                                    <span>Sai</span>
                                  </div>
                                </div>
                                {(q.options || []).map(opt => {
                                  const userChoice = currentAnswer?.[opt.key];
                                  return (
                                    <div key={opt.key} className="tf-taking-row">
                                      <div className="tf-statement-text">
                                        <strong>{opt.key})</strong> <MathView text={opt.text} cachedSvgs={currentExam?.cached_svgs || null} />
                                      </div>
                                      <div className="tf-btn-group">
                                        <button
                                          type="button"
                                          className={`tf-pick-btn btn-true ${userChoice === 'T' ? 'selected' : ''}`}
                                          onClick={() => handleSelectTrueFalse(q.id, opt.key, 'T')}
                                        >
                                          Đúng
                                        </button>
                                        <button
                                          type="button"
                                          className={`tf-pick-btn btn-false ${userChoice === 'F' ? 'selected' : ''}`}
                                          onClick={() => handleSelectTrueFalse(q.id, opt.key, 'F')}
                                        >
                                          Sai
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {q.questionType === 'short_answer' && (
                              <div className="short-ans-taking-box">
                                <label className="sa-input-label">Trả lời:</label>
                                <div className="sa-input-wrap" style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                                  <div style={{ position: 'relative', display: 'flex', gap: '6px' }}>
                                    <input
                                      type="text"
                                      style={{
                                        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
                                        opacity: 0, cursor: 'text', zIndex: 10
                                      }}
                                      maxLength={4}
                                      value={currentAnswer || ''}
                                      onChange={(e) => {
                                        let val = e.target.value.replace(/\./g, ','); // Convert dot to comma for better UX with numpads
                                        val = val.replace(/[^0-9,-]/g, '').slice(0, 4);
                                        handleInputShortAns(q.id, val);
                                      }}
                                      onFocus={() => setShowKeypad(null)}
                                    />
                                    {Array.from({ length: 4 }).map((_, i) => (
                                      <div key={i} style={{
                                        width: '42px', height: '52px',
                                        border: '2px solid var(--border-color)', borderRadius: '6px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '1.4rem', fontWeight: 'bold', background: 'var(--surface-color)',
                                        color: 'var(--text-color)',
                                        boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.05)'
                                      }}>
                                        {(currentAnswer || '')[i] || ''}
                                      </div>
                                    ))}
                                    {showKeypad === q.id && (
                                      <div className="virtual-keypad card" style={{ position: 'absolute', top: '100%', left: 0, marginTop: '8px', zIndex: 50, padding: '10px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', width: '220px', backgroundColor: 'var(--bg-color)', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
                                        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '0', ','].map(key => (
                                          <button
                                            key={key}
                                            className="btn-secondary"
                                            style={{ padding: '8px 0', fontSize: '1.1rem', fontWeight: '600' }}
                                            onClick={() => {
                                              if ((currentAnswer || '').length < 4) {
                                                handleInputShortAns(q.id, (currentAnswer || '') + key);
                                              }
                                            }}
                                          >
                                            {key}
                                          </button>
                                        ))}
                                        <button
                                          className="btn-secondary"
                                          style={{ gridColumn: 'span 2', padding: '8px 0', fontSize: '0.9rem', color: 'var(--danger-color)', fontWeight: 500 }}
                                          onClick={() => handleInputShortAns(q.id, (currentAnswer || '').slice(0, -1))}
                                        >
                                          Xóa (Del)
                                        </button>
                                        <button
                                          className="btn-primary"
                                          style={{ padding: '8px 0', fontSize: '0.9rem' }}
                                          onClick={() => setShowKeypad(null)}
                                        >
                                          Xong
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                  <button
                                    className={`btn-secondary ${showKeypad === q.id ? 'active' : ''}`}
                                    style={{ padding: '0.7rem', flexShrink: 0, backgroundColor: showKeypad === q.id ? 'var(--primary-color)' : '', color: showKeypad === q.id ? 'white' : '' }}
                                    onClick={() => setShowKeypad(showKeypad === q.id ? null : q.id)}
                                    title="Bàn phím số"
                                  >
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2" ry="2"></rect><line x1="7" y1="9" x2="7" y2="9"></line><line x1="12" y1="9" x2="12" y2="9"></line><line x1="17" y1="9" x2="17" y2="9"></line><line x1="7" y1="13" x2="7" y2="13"></line><line x1="12" y1="13" x2="12" y2="13"></line><line x1="17" y1="13" x2="17" y2="13"></line><line x1="7" y1="17" x2="17" y2="17"></line></svg>
                                  </button>
                                </div>
                              </div>
                            )}

                            {q.questionType === 'essay' && (
                              <div className="essay-taking-box">
                                <p className="essay-taking-hint">
                                  📝 Đây là câu hỏi tự luận. Bạn hãy làm ra giấy nháp trước, sau khi nộp bài hệ thống sẽ cung cấp lời giải và biểu điểm chi tiết.
                                </p>
                                <textarea
                                  className="input textarea-input"
                                  rows="4"
                                  placeholder="Ghi chú câu trả lời hoặc tóm tắt lời giải của bạn..."
                                  value={currentAnswer || ''}
                                  onChange={(e) => setUserAnswers({ ...userAnswers, [q.id]: e.target.value })}
                                />
                              </div>
                            )}

                            {(!q.questionType || q.questionType === 'multiple_choice') && (
                              <div className="options-grid">
                                {q.options.map((opt) => {
                                  const isSelected = currentAnswer === opt.key;
                                  return (
                                    <div
                                      key={opt.key}
                                      className={`option-choice-item ${isSelected ? 'selected' : ''}`}
                                      onClick={() => handleSelectOption(q.id, opt.key)}
                                    >
                                      <div className="option-key-circle">{opt.key}</div>
                                      <div className="option-text">
                                        <MathView text={opt.text} cachedSvgs={currentExam?.cached_svgs || null} />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                ))}
              </div>

              <div className="questions-palette-sidebar card">
                <div className="sidebar-exam-info" style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '15px', paddingBottom: '15px', borderBottom: '1px solid var(--border-color)' }}>
                  <div>
                    <h3 className="exam-live-title" style={{ fontSize: '1.1rem', marginBottom: '4px', lineHeight: '1.4' }}>{currentExam.title}</h3>
                    <span className="exam-question-progress" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {Object.keys(userAnswers).length} / {currentExam.questions.length} câu đã làm
                    </span>
                  </div>

                  <div className="exam-timer-box" style={{ background: 'var(--bg-color)', padding: '10px', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', border: '1px solid var(--border-color)' }}>
                    <Clock size={20} className={timeLeft < 180 ? 'timer-icon-warning' : 'text-primary'} style={{ color: timeLeft < 180 ? '' : 'var(--primary-color)' }} />
                    <span className={`timer-text ${timeLeft < 180 ? 'timer-warning' : ''}`} style={{ fontSize: '1.2rem', fontWeight: 'bold', color: timeLeft < 180 ? '' : 'var(--primary-color)' }}>
                      {formatTime(timeLeft)}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: currentRoom ? '1fr' : '1fr 1fr', gap: '10px' }}>
                    {!currentRoom && (
                      <button className="btn btn-outline" onClick={() => setExamMode('list')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '8px', fontSize: '0.9rem' }}>
                        <ArrowLeft size={16} /> Tạm dừng
                      </button>
                    )}
                    <button className="btn btn-submit-exam" onClick={() => handleSubmitExam(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '8px', background: 'var(--emerald-600, #10b981)', color: 'white', border: 'none', borderRadius: 'var(--radius-md)', fontSize: '0.9rem', fontWeight: '600', cursor: 'pointer' }}>
                      <CheckCircle size={16} /> Nộp bài
                    </button>
                  </div>
                </div>

                <h4 className="palette-title">Danh sách câu hỏi</h4>
                {takingSections.map((section) => (
                  <div key={`pal-sec-${section.partIndex}`} className="palette-section-group">
                    <div className="palette-section-label">{section.shortTitle}</div>
                    <div className="palette-grid">
                      {section.items.map(({ question: item, globalIndex: idx, localNumber }) => {
                        const answered = !!userAnswers[item.id];
                        const flagged = !!flaggedQuestions[item.id];

                        let btnClass = 'palette-num-btn';
                        if (answered) btnClass += ' answered';
                        if (flagged) btnClass += ' flagged';

                        return (
                          <button
                            key={item.id}
                            className={btnClass}
                            onClick={() => {
                              const el = document.getElementById(`question-${idx}`);
                              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }}
                          >
                            {localNumber}
                            {flagged && <span className="flag-dot"></span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <div className="palette-legend">
                  <div className="legend-item"><span className="dot answered"></span> Đã làm</div>
                  <div className="legend-item"><span className="dot unanswered"></span> Chưa làm</div>
                  <div className="legend-item"><span className="dot flagged"></span> Đánh dấu</div>
                </div>
              </div>
            </div>

            {/* Thanh điều khiển đáy (Bottom Thumb Bar) mở bảng câu hỏi trên điện thoại - Portal vào app-morph-wrapper để luôn nổi trên đề nhưng nằm dưới Menu sidebar */}
            {typeof document !== 'undefined' && createPortal(
              <div className="mobile-exam-bottom-bar">
                <button
                  type="button"
                  className="mobile-palette-trigger-btn"
                  onClick={() => setShowMobilePalette(true)}
                >
                  <span>📋 Bảng câu hỏi ({Object.keys(userAnswers).length}/{currentExam.questions.length} câu đã làm)</span>
                  <span className="m-trigger-arrow">▲</span>
                </button>
              </div>,
              document.querySelector('.app-morph-wrapper') || document.body
            )}

            {/* Bottom Sheet Bảng câu hỏi trên điện thoại */}
            <AnimatedPopup
              isOpen={showMobilePalette}
              onClose={() => setShowMobilePalette(false)}
              containerClassName="modal-content mobile-palette-sheet"
              overlayStyle={{ zIndex: 3600 }}
            >
              <div className="modal-header" style={{ padding: '0.85rem 1rem', borderBottom: '1px solid var(--border-color)' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>Danh sách câu hỏi</h3>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    Đã làm {Object.keys(userAnswers).length}/{currentExam.questions.length} câu
                  </span>
                </div>
                <button type="button" className="btn-icon" onClick={() => setShowMobilePalette(false)}>
                  <X size={18} />
                </button>
              </div>
              <div className="modal-body" style={{ padding: '0.9rem 1rem', overflowY: 'auto' }}>
                {takingSections.map((section) => (
                  <div key={`m-pal-sec-${section.partIndex}`} className="palette-section-group" style={{ marginBottom: '0.85rem' }}>
                    <div className="palette-section-label">{section.shortTitle}</div>
                    <div className="palette-grid" style={{ gridTemplateColumns: 'repeat(6, 1fr)', gap: '0.45rem' }}>
                      {section.items.map(({ question: item, globalIndex: idx, localNumber }) => {
                        const answered = !!userAnswers[item.id];
                        const flagged = !!flaggedQuestions[item.id];
                        let btnClass = 'palette-num-btn';
                        if (answered) btnClass += ' answered';
                        if (flagged) btnClass += ' flagged';
                        return (
                          <button
                            key={`m-${item.id}`}
                            type="button"
                            className={btnClass}
                            onClick={() => {
                              setShowMobilePalette(false);
                              setTimeout(() => {
                                const el = document.getElementById(`question-${idx}`);
                                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }, 120);
                            }}
                          >
                            {localNumber}
                            {flagged && <span className="flag-dot"></span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div className="palette-legend">
                  <div className="legend-item"><span className="dot answered"></span> Đã làm</div>
                  <div className="legend-item"><span className="dot unanswered"></span> Chưa làm</div>
                  <div className="legend-item"><span className="dot flagged"></span> Đánh dấu</div>
                </div>
              </div>
            </AnimatedPopup>
          </motion.div>
        ) : examMode === 'result' && currentExam && examResult ? (
          <motion.div key="exam-result" className="exam-result-view" {...examViewMotion}>
            <div className="result-score-card card glass">
              <div className="score-badge-circle">
                <span className="score-number">{examResult.score}</span>
                <span className="score-max">/ {calculateMaxScore(currentExam)}</span>
              </div>

              <div className="score-summary-info">
                <h2>{reviewingStudentInfo ? `Bài làm của: ${reviewingStudentInfo.name} ${reviewingStudentInfo.className ? `(${reviewingStudentInfo.className})` : ''}` : 'Kết quả làm bài thi'}</h2>
                <p className="result-exam-name">{currentExam.title}</p>

                <div className="result-stats-row">
                  <div className="stat-pill">
                    <CheckCircle size={18} className="text-emerald" />
                    <span>Số câu đúng: <strong>{examResult.correctCount} / {examResult.totalQuestions}</strong></span>
                  </div>
                  <div className="stat-pill">
                    <Clock size={18} className="text-indigo" />
                    <span>Thời gian: <strong>{formatTime(examResult.timeSpentSeconds)}</strong></span>
                  </div>
                  {examResult.speedBonusXP > 0 && (
                    <div className="stat-pill">
                      <Award size={18} className="text-amber" />
                      <span>Thưởng: <strong>+{examResult.speedBonusXP} XP</strong></span>
                    </div>
                  )}
                </div>

                {examResult.isViolationSubmit && (
                  <div style={{
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    marginTop: '0.65rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    <ShieldAlert size={20} style={{ flexShrink: 0 }} />
                    <span>
                      Bài thi đã bị hệ thống <strong>TỰ ĐỘNG THU BÀI VÀ KHÓA ĐIỂM</strong> do vi phạm quy chế chuyển tab / rời màn hình làm bài ({examResult.violationsCount || violationsCountRef.current || violationsCount} lần vi phạm).
                    </span>
                  </div>
                )}
              </div>

              <div className="result-actions">
                {!currentRoom && !reviewingStudentInfo && (
                  <button className="btn btn-primary" onClick={() => handleStartExam(currentExam)}>
                    <RotateCcw size={16} /> Làm lại đề này
                  </button>
                )}
                <button className="btn btn-outline" onClick={() => {
                  setCurrentRoom(null);
                  setReviewingStudentInfo(null);
                  setExamMode('list');
                }}>
                  <ArrowLeft size={16} /> Về danh sách đề
                </button>
              </div>
            </div>

            <div className="review-questions-list">
              <h3 className="section-heading">
                {reviewingStudentInfo
                  ? `Chi tiết bài làm của học sinh: ${reviewingStudentInfo.name} ${reviewingStudentInfo.className ? `(${reviewingStudentInfo.className})` : ''}`
                  : 'Chi tiết bài làm & Lời giải'}
              </h3>

              {groupQuestionsBySection(currentExam.questions).map((section) => (
                <React.Fragment key={`rev-sec-${section.partIndex}`}>
                  <div className="exam-section-banner">
                    <h3 className="exam-section-banner-title">{section.title}</h3>
                    <span className="exam-section-banner-count">{section.items.length} câu</span>
                  </div>
                  {section.items.map(({ question: q, globalIndex: idx, localNumber }) => {
                    const userChoice = getStudentAnswerForQuestion(userAnswers, q, idx);

                    return (
                      <div key={q.id || idx} className="review-question-card card">
                        <div className="review-card-header">
                          <span className="review-q-num">Câu {localNumber}</span>
                        </div>

                        <div className="review-question-content">
                          <MathView text={q.content} cachedSvgs={currentExam?.cached_svgs || null} />
                        </div>

                        {/* Đúng sai review */}
                        {q.questionType === 'true_false' && (
                          <div className="tf-review-table">
                            {(q.options || []).map((opt, optIdx) => {
                              let userPick = userChoice?.[opt.key]
                                || userChoice?.[opt.key?.toLowerCase()]
                                || userChoice?.[opt.key?.toUpperCase()];
                              if (!userPick && Array.isArray(userChoice)) {
                                userPick = userChoice[optIdx];
                              }
                              const correctPick = opt.isCorrectTrue ? 'T' : 'F';
                              const isSubCorrect = userPick === correctPick;

                              return (
                                <div key={opt.key} className={`tf-review-row ${isSubCorrect ? 'is-sub-correct' : 'is-sub-wrong'}`}>
                                  <div className="tf-statement-text">
                                    <strong>{opt.key})</strong> <MathView text={opt.text} cachedSvgs={currentExam?.cached_svgs || null} />
                                  </div>
                                  <div className="tf-status-pills">
                                    <span className="badge-expected">Đáp án: <strong>{opt.isCorrectTrue ? 'Đúng' : 'Sai'}</strong></span>
                                    <span className={isSubCorrect ? 'badge-user-ok' : 'badge-user-bad'}>
                                      {reviewingStudentInfo ? 'Học sinh chọn:' : 'Bạn chọn:'}{' '}
                                      <strong>{userPick === 'T' ? 'Đúng' : (userPick === 'F' ? 'Sai' : 'Chưa làm')}</strong>
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Trả lời ngắn review */}
                        {q.questionType === 'short_answer' && (() => {
                          const hasAnswer = userChoice !== undefined && userChoice !== null && String(userChoice).trim() !== '';
                          const cleanUser = String(userChoice || '').trim().replace(/,/g, '.');
                          const cleanTarget = String(q.correctAnswer || '').trim().replace(/,/g, '.');
                          const numUser = Number(cleanUser);
                          const numTarget = Number(cleanTarget);
                          const isNumericMatch = !isNaN(numUser) && !isNaN(numTarget) && cleanUser !== '' && cleanTarget !== '' && numUser === numTarget;
                          const isCorrectShortAns = hasAnswer && ((cleanUser !== '' && cleanUser === cleanTarget) || isNumericMatch);

                          return (
                            <div className="sa-review-box">
                              <div className="sa-review-pill">
                                <span>Đáp án đúng: <strong style={{ color: '#059669' }}>{q.correctAnswer}</strong></span>
                              </div>
                              <div className="sa-review-user">
                                <span style={{
                                  color: !hasAnswer ? '#6b7280' : (isCorrectShortAns ? '#059669' : '#ef4444')
                                }}>
                                  {reviewingStudentInfo ? 'Học sinh điền:' : 'Bạn đã điền:'}{' '}
                                  <strong>{hasAnswer ? String(userChoice) : 'Chưa điền'}</strong>
                                </span>
                              </div>
                            </div>
                          );
                        })()}

                        {/* 4 phương án review */}
                        {(!q.questionType || q.questionType === 'multiple_choice') && (
                          <div className="review-options-grid">
                            {q.options.map(opt => {
                              const isUserPick = userChoice !== undefined && userChoice !== null &&
                                String(userChoice).trim().toUpperCase() === String(opt.key).trim().toUpperCase();
                              const isKeyCorrect = String(opt.key).trim().toUpperCase() === String(q.correctAnswer).trim().toUpperCase();

                              let optClass = 'review-option';
                              if (isKeyCorrect) optClass += ' correct-option';
                              if (isUserPick && !isKeyCorrect) optClass += ' wrong-option';

                              return (
                                <div key={opt.key} className={optClass} style={{ position: 'relative' }}>
                                  <span className="review-opt-key">{opt.key}</span>
                                  <div className="review-opt-text">
                                    <MathView text={opt.text} cachedSvgs={currentExam?.cached_svgs || null} />
                                  </div>
                                  {isKeyCorrect && <Check size={16} className="text-emerald check-icon" />}
                                  {isUserPick && (
                                    <span style={{
                                      marginLeft: 'auto',
                                      fontSize: '0.72rem',
                                      fontWeight: 600,
                                      padding: '2px 8px',
                                      borderRadius: '4px',
                                      background: isKeyCorrect ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                      color: isKeyCorrect ? '#059669' : '#ef4444',
                                      whiteSpace: 'nowrap'
                                    }}>
                                      {reviewingStudentInfo ? 'Học sinh chọn' : 'Bạn chọn'}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Tự luận review */}
                        {q.questionType === 'essay' && (
                          <div className="essay-review-box" style={{
                            background: 'var(--surface-color, #f8fafc)',
                            padding: '0.9rem 1.1rem',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color, #e2e8f0)',
                            marginTop: '0.8rem'
                          }}>
                            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}>
                              {reviewingStudentInfo ? 'Bài làm / Ghi chú của học sinh:' : 'Bài làm / Ghi chú của bạn:'}
                            </div>
                            <div style={{
                              fontSize: '0.95rem',
                              color: userChoice ? 'var(--text-color, #1e293b)' : '#94a3b8',
                              fontStyle: userChoice ? 'normal' : 'italic',
                              whiteSpace: 'pre-wrap'
                            }}>
                              {userChoice || '(Không có câu trả lời / ghi chú)'}
                            </div>
                          </div>
                        )}

                        {q.explanation && (
                          <div className="review-explanation-box">
                            <div className="explanation-title">
                              <FileText size={16} /> Lời giải chi tiết:
                            </div>
                            <div className="explanation-text">
                              <MathView text={q.explanation} cachedSvgs={currentExam?.cached_svgs || null} />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}

              <ExamAnswerKeyTable questions={currentExam.questions} />
            </div>
          </motion.div>
        ) : (
          <motion.div key="exam-list" className="exams-page exams-arena-page" {...examViewMotion}>
            <div className="exams-fixed-top">
              <div className="page-header">
                <div>
                  <h1 className="page-title" style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <FileText className="text-primary" size={28} />
                    PHÒNG THI THỬ
                  </h1>
                </div>

                {isTeacher && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <button className="btn btn-primary" onClick={handleOpenAddExam}>
                      <Plus size={20} />
                      Soạn đề thi
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="exams-arena-shell">
              {isExamsSidebarOpen && (
                <div
                  className="exams-sidebar-backdrop"
                  onClick={() => setIsExamsSidebarOpen(false)}
                  aria-hidden="true"
                />
              )}

              <aside
                className={`exams-sidebar ${isExamsSidebarOpen ? 'is-open' : ''}`}
                aria-label="Chọn khối và chương đề thi"
              >
                <div className="exams-sidebar-head">
                  <div className="exams-sidebar-head-title">
                    <BookOpen size={17} strokeWidth={1.7} />
                    <span>Chọn danh mục đề thi</span>
                  </div>
                  <button
                    type="button"
                    className="exams-sidebar-close-btn"
                    onClick={() => setIsExamsSidebarOpen(false)}
                    aria-label="Đóng thanh chọn đề"
                  >
                    <X size={18} strokeWidth={1.8} />
                  </button>
                </div>

                <div className="exams-sidebar-section">
                  <LayoutGroup id={`exams-sidebar-grades-${gradeLayoutGen}`}>
                    <div className="exams-sidebar-grades-row" role="tablist" aria-label="Chọn khối lớp">
                      {[
                        { id: 'grade-10', label: 'Lớp 10' },
                        { id: 'grade-11', label: 'Lớp 11' },
                        { id: 'grade-12', label: 'Lớp 12' },
                      ].map(filter => {
                        const isActiveFilter = activeGradeFilter === filter.id;
                        return (
                          <button
                            key={filter.id}
                            type="button"
                            role="tab"
                            aria-selected={isActiveFilter}
                            className={`exams-sidebar-grade-btn ${isActiveFilter ? 'is-active' : ''}`}
                            onClick={() => handleSelectExamGrade(filter.id)}
                          >
                            {isActiveFilter && (
                              <motion.span
                                layoutId={`exams-sidebar-grade-pill-${gradeLayoutGen}`}
                                className="exams-sidebar-grade-pill"
                                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                              />
                            )}
                            <span className="exams-sidebar-grade-label">{filter.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="exams-sidebar-grades-row is-two-col" role="tablist" aria-label="Chọn kỳ thi">
                      {[
                        { id: 'grade-thptqg', label: '🎯 THPTQG' },
                        { id: 'grade-vact', label: '⚡ VACT' },
                      ].map(filter => {
                        const isActiveFilter = activeGradeFilter === filter.id;
                        return (
                          <button
                            key={filter.id}
                            type="button"
                            role="tab"
                            aria-selected={isActiveFilter}
                            className={`exams-sidebar-grade-btn ${isActiveFilter ? 'is-active' : ''}`}
                            onClick={() => handleSelectExamGrade(filter.id)}
                          >
                            {isActiveFilter && (
                              <motion.span
                                layoutId={`exams-sidebar-grade-pill-${gradeLayoutGen}`}
                                className="exams-sidebar-grade-pill"
                                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                              />
                            )}
                            <span className="exams-sidebar-grade-label">{filter.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </LayoutGroup>
                </div>

                <div className="exams-sidebar-tree">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeGradeFilter || 'none'}
                      className="exams-sidebar-tree-inner"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                    >
                      {!activeGradeFilter ? (
                        <div className="exams-sidebar-empty">
                          <BookOpen size={24} strokeWidth={1.5} />
                          <p>Chọn khối để xem danh sách chương và đề thi.</p>
                        </div>
                      ) : isFreeformGrade ? (
                        <button
                          type="button"
                          className="exams-sidebar-chapter-card is-active"
                          onClick={() => setIsExamsSidebarOpen(false)}
                        >
                          <div className="exams-sidebar-chapter-top">
                            <span className="exams-sidebar-chapter-num">
                              {activeGradeFilter === 'grade-thptqg' ? 'THPT Quốc Gia' : 'ĐGNL VACT'}
                            </span>
                            <span className="exams-sidebar-chapter-count has-exams">
                              {countVisibleFreeformExams(activeGradeFilter)} đề
                            </span>
                          </div>
                          <div className="exams-sidebar-chapter-name">
                            {activeGradeFilter === 'grade-thptqg'
                              ? 'Bộ đề thi thử Tốt nghiệp THPT Quốc Gia môn Toán'
                              : 'Bộ đề thi thử Đánh giá năng lực VACT'}
                          </div>
                        </button>
                      ) : (
                        currentCurriculum?.map((chap) => {
                          const isSelected = selectedChapterId === chap.chapterId;
                          const examCount = countVisibleExamsInChapter(chap);
                          return (
                            <button
                              key={chap.chapterId}
                              type="button"
                              className={`exams-sidebar-chapter-card ${isSelected ? 'is-active' : ''} ${chap.isTermExams ? 'is-term' : ''}`}
                              onClick={() => handleSelectExamChapter(chap.chapterId)}
                            >
                              <div className="exams-sidebar-chapter-top">
                                <span className="exams-sidebar-chapter-num">
                                  {chap.isTermExams ? '🏆 Kiểm tra định kì' : `Chương ${chap.chapterNumber}`}
                                </span>
                                <span className={`exams-sidebar-chapter-count ${examCount > 0 ? 'has-exams' : ''}`}>
                                  {examCount > 0 ? `${examCount} đề` : 'Chưa có đề'}
                                </span>
                              </div>
                              <div className="exams-sidebar-chapter-name">{chap.chapterName}</div>
                            </button>
                          );
                        })
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </aside>

              <main className="exams-main-stage">
                {selectedChapter && !urlRoomData && !isLoadingUrlRoom && !urlRoomError && (
                  <div className="exams-stage-pinned-top">
                    <div className="exams-unit-banner">
                      <button
                        type="button"
                        className="exams-unit-banner-back"
                        onClick={() => setIsExamsSidebarOpen(true)}
                        aria-label="Mở danh sách khối và chương"
                      >
                        <ArrowLeft size={18} strokeWidth={2.2} />
                      </button>
                      <div className="exams-unit-banner-text">
                        <span className="exams-unit-kicker">
                          {ALL_CURRICULA[activeGradeFilter]?.label?.toUpperCase()} • {selectedChapter.isTermExams ? 'KIỂM TRA ĐỊNH KÌ' : `CHƯƠNG ${selectedChapter.chapterNumber}`}
                        </span>
                        <h2 className="exams-unit-title">{selectedChapter.chapterName}</h2>
                      </div>
                      <div className="exams-unit-count-pill">
                        {countVisibleExamsInChapter(selectedChapter)} đề
                      </div>
                    </div>

                    <div className="exams-chapter-search-bar card">
                      <div className="search-input-wrapper">
                        <Search size={17} className="search-icon" />
                        <input
                          type="text"
                          className="input search-curriculum-input"
                          placeholder="Tìm nhanh bài học hoặc đề trong chương..."
                          value={searchLessonQuery}
                          onChange={(e) => setSearchLessonQuery(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {isFreeformGrade && !urlRoomData && !isLoadingUrlRoom && !urlRoomError && (
                  <div className="exams-stage-pinned-top">
                    <div className="exams-unit-banner">
                      <button
                        type="button"
                        className="exams-unit-banner-back"
                        onClick={() => setIsExamsSidebarOpen(true)}
                        aria-label="Mở danh sách khối và chương"
                      >
                        <ArrowLeft size={18} strokeWidth={2.2} />
                      </button>
                      <div className="exams-unit-banner-text">
                        <span className="exams-unit-kicker">
                          {ALL_CURRICULA[activeGradeFilter]?.label?.toUpperCase()}
                        </span>
                        <h2 className="exams-unit-title">
                          {activeGradeFilter === 'grade-thptqg'
                            ? 'Đề thi thử Tốt nghiệp THPT Quốc Gia'
                            : 'Đề thi thử Đánh giá năng lực VACT'}
                        </h2>
                      </div>
                      <div className="exams-unit-count-pill">
                        {countVisibleFreeformExams(activeGradeFilter)} đề
                      </div>
                    </div>
                  </div>
                )}

                <div className="exams-main-scroll">
            {/* Banner Trạng thái tải phòng thi */}
            {isLoadingUrlRoom && (
              <div className="card glass" style={{ marginBottom: '1.5rem', textAlign: 'center', padding: '2.5rem 1.5rem', borderRadius: '1rem', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'inline-block', width: 36, height: 36, border: '3px solid var(--border-color)', borderTopColor: 'var(--primary-color)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', marginBottom: '1rem' }} />
                <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>Đang kết nối phòng thi trực tuyến...</h4>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Đang nạp đề thi và cấu hình từ máy chủ...</p>
              </div>
            )}

            {/* Banner Thông báo lỗi phòng thi */}
            {urlRoomError && (
              <div className="card glass" style={{ marginBottom: '1.5rem', border: '2px solid #ef4444', background: 'rgba(239, 68, 68, 0.05)', textAlign: 'center', padding: '2rem 1.5rem', borderRadius: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldAlert size={44} style={{ color: '#ef4444', margin: '0 auto 0.75rem', display: 'block' }} />
                <h3 style={{ color: '#ef4444', margin: '0 auto 0.5rem auto', fontSize: '1.15rem', textAlign: 'center', width: '100%', fontWeight: 700 }}>Không thể vào phòng thi</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: 480, margin: '0 auto 1.25rem', lineHeight: '1.5', textAlign: 'center' }}>
                  {urlRoomError}
                </p>
                <button className="btn btn-outline btn-sm" onClick={() => { setUrlRoomError(null); navigate('/exams'); }}>
                  Về danh sách đề thi
                </button>
              </div>
            )}

            {/* Link thi trực tuyến giáo viên đang mở (hiển thị cả khi chưa chọn khối/chương) */}
            {!urlRoomData && !isLoadingUrlRoom && !urlRoomError && activeRoomsList.length > 0 && (() => {
              const enrolled = getEnrolledStudentInfo();
              const liveRooms = isTeacher
                ? activeRoomsList
                : activeRoomsList.filter(r => canStudentAccessRoom(r, enrolled));
              if (liveRooms.length === 0) return null;
              return (
                <div className="card glass exams-live-rooms-banner">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: '#059669', fontSize: '0.92rem', marginBottom: '0.6rem' }}>
                    <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                    {isTeacher
                      ? `Link thi trực tuyến đang mở (${liveRooms.length})`
                      : `Phòng thi trực tuyến giáo viên đang mở (${liveRooms.length})`}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {liveRooms.map((rm) => {
                      const targetNames = getRoomTargetClassNames(rm);
                      return (
                        <div key={rm.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', background: 'var(--surface-color, #ffffff)', padding: '0.65rem 0.9rem', borderRadius: '0.7rem', border: '1px solid var(--border-color)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{rm.exam_title}</span>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>⏳ {rm.duration} phút</span>
                            {targetNames.length > 0 && (
                              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--sub-heading-color)', background: 'var(--sub-heading-bg)', padding: '0.15rem 0.45rem', borderRadius: '6px' }}>
                                Lớp {targetNames.join(', ')}
                              </span>
                            )}
                          </div>
                          {isTeacher ? (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => {
                                const foundExam = exams.find(e => String(e.id) === String(rm.exam_id));
                                handleOpenOnlineExamModal(foundExam || rm.exam_data || { id: rm.exam_id, title: rm.exam_title, duration: rm.duration });
                              }}
                            >
                              <QrCode size={14} /> Xem link / QR
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => navigate(`/exams?room=${rm.id}`)}
                            >
                              <Play size={14} /> Vào phòng thi ngay
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Banner Phòng thi trực tuyến truy cập qua Link/QR */}
            {urlRoomData && (() => {
              const enrolledStudent = getEnrolledStudentInfo();
              const allowedIds = getRoomTargetClassIds(urlRoomData);
              const allowedNames = getRoomTargetClassNames(urlRoomData);
              const isBlockedByClass = isStudent && allowedIds.length > 0 && Boolean(enrolledStudent) && !canStudentAccessRoom(urlRoomData, enrolledStudent);

              return (
              <div className="card glass" style={{ marginBottom: '1.5rem', border: '2px solid var(--primary-color)', background: 'var(--surface-color)', borderRadius: '1rem', padding: '1.5rem' }}>
                {isBlockedByClass ? (
                  <div style={{ textAlign: 'center', padding: '1.25rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <ShieldAlert size={48} style={{ color: '#ef4444', margin: '0 auto 0.75rem', display: 'block' }} />
                    <h3 style={{ color: '#ef4444', margin: '0 auto 0.6rem auto', textAlign: 'center', width: '100%', fontSize: '1.2rem', fontWeight: 800 }}>Phòng thi không dành cho lớp của bạn</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '520px', margin: '0 auto 1.25rem auto', textAlign: 'center', lineHeight: '1.55' }}>
                      Phòng thi <strong>"{urlRoomData.exam_title}"</strong> chỉ mở cho học sinh lớp: <b>{allowedNames.join(', ') || 'được chỉ định'}</b>. Tài khoản hiện tại của bạn (<b>{enrolledStudent.name}</b> — lớp <b>{enrolledStudent.class || 'Chưa xếp lớp'}</b>) không thuộc danh sách lớp dự thi.
                    </p>
                    <button className="btn btn-secondary btn-sm" style={{ margin: '0 auto' }} onClick={() => { setUrlRoomData(null); navigate('/exams'); }}>
                      Quay lại danh sách đề
                    </button>
                  </div>
                ) : hasRoomSubmitted ? (
                  <div style={{ textAlign: 'center', padding: '1.25rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <ShieldAlert size={48} style={{ color: '#ef4444', margin: '0 auto 0.75rem', display: 'block' }} />
                    <h3 style={{ color: '#ef4444', margin: '0 auto 0.6rem auto', textAlign: 'center', width: '100%', fontSize: '1.25rem', fontWeight: 800 }}>Bạn đã hoàn thành bài thi này!</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '520px', margin: '0 auto 1.25rem auto', textAlign: 'center', lineHeight: '1.55' }}>
                      Quy chế phòng thi trực tuyến <strong>"{urlRoomData.exam_title}"</strong> quy định mỗi thí sinh chỉ có đúng <b>1 lần làm bài duy nhất</b>. Điểm số của bạn đã được ghi nhận.
                    </p>
                    <button className="btn btn-outline btn-sm" style={{ margin: '0 auto' }} onClick={() => { setUrlRoomData(null); setHasRoomSubmitted(false); navigate('/exams'); }}>
                      Đóng thông báo
                    </button>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--btn-primary-bg, var(--primary-color))', color: 'var(--btn-primary-text, #ffffff)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <QrCode size={24} />
                        </div>
                        <div>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#10b981', textTransform: 'uppercase' }}>
                            🟢 Phòng thi trực tuyến
                          </span>
                          <h3 style={{ margin: '0.15rem 0 0 0', fontSize: '1.15rem' }}>{urlRoomData.exam_title}</h3>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: '0.8rem' }}>
                        <span style={{ background: 'var(--bg-color)', padding: '0.3rem 0.6rem', borderRadius: 6 }}>
                          ⏱️ Thời gian: <b>{urlRoomData.duration} phút</b>
                        </span>
                        <span style={{ background: 'var(--bg-color)', padding: '0.3rem 0.6rem', borderRadius: 6 }}>
                          📝 Số câu: <b>{urlRoomData.exam_data?.questions?.length || 0} câu</b>
                        </span>
                        <span style={{ background: 'var(--bg-color)', padding: '0.3rem 0.6rem', borderRadius: 6 }}>
                          🛡️ Cảnh báo tab: <b>Tối đa {urlRoomData.max_violations} lần</b>
                        </span>
                        {allowedNames.length > 0 && (
                          <span style={{ background: 'var(--sub-heading-bg)', color: 'var(--sub-heading-color)', padding: '0.3rem 0.6rem', borderRadius: 6, fontWeight: 600 }}>
                            👥 Lớp: <b>{allowedNames.join(', ')}</b>
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', padding: '0.75rem 1rem', borderRadius: 8, fontSize: '0.82rem', color: '#b91c1c', marginBottom: '1rem', lineHeight: '1.45' }}>
                      ⚠️ <strong>Quy chế làm bài:</strong> Tuyệt đối không chuyển tab hay thu nhỏ cửa sổ trình duyệt. Nếu tái phạm, hệ thống sẽ tự động thu bài và khóa điểm. Mỗi học sinh chỉ được làm 1 lần duy nhất!
                    </div>

                    {/* Form nhập thông tin thí sinh (Nếu đã đăng nhập thì tự động hiển thị thẻ tài khoản, nếu chưa đăng nhập thì hiện form điền) */}
                    {(() => {
                      if (enrolledStudent) {
                        return (
                          <div style={{
                            background: 'var(--surface-raised, var(--bg-color))',
                            border: '1.5px solid var(--primary-color)',
                            borderRadius: '12px',
                            padding: '1.25rem 1.5rem',
                            marginBottom: '1.25rem',
                            boxShadow: 'var(--shadow-sm)'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{
                                  width: 38, height: 38, borderRadius: '50%',
                                  background: 'linear-gradient(135deg, #10b981, #059669)',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff',
                                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)'
                                }}>
                                  <UserCheck size={20} />
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                    ✓ Đã xác thực tài khoản học sinh
                                  </div>
                                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                                    {enrolledStudent.name}
                                  </div>
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{
                                  background: 'var(--sub-heading-bg)',
                                  color: 'var(--sub-heading-color)',
                                  fontWeight: 700,
                                  padding: '0.35rem 0.75rem',
                                  borderRadius: 8,
                                  fontSize: '0.85rem'
                                }}>
                                  Lớp: {enrolledStudent.class || 'Chưa xếp lớp'}
                                </span>
                                <span style={{
                                  background: 'rgba(16, 185, 129, 0.12)',
                                  color: '#059669',
                                  fontWeight: 700,
                                  padding: '0.35rem 0.75rem',
                                  borderRadius: 8,
                                  fontSize: '0.85rem'
                                }}>
                                  Mã HS: {enrolledStudent.displayCode || getDisplayStudentCode(enrolledStudent)}
                                </span>
                              </div>
                            </div>
                            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                              💡 Hệ thống tự động liên kết kết quả bài thi trực tuyến với hồ sơ học tập của bạn. Bạn không cần phải điền lại họ tên, lớp hay mã học sinh.
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div style={{
                          background: 'var(--surface-color, #ffffff)',
                          border: '1px solid var(--border-color, #e2e8f0)',
                          borderRadius: '12px',
                          padding: '1.25rem',
                          marginBottom: '1.25rem',
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.85rem', color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.95rem' }}>
                            <UserCheck size={18} style={{ color: 'var(--primary-color)' }} />
                            <span>Xác nhận thông tin thí sinh</span>
                            <span style={{ fontSize: '0.78rem', fontWeight: 400, color: 'var(--text-secondary)' }}>(Điền đầy đủ để tiếp tục vào làm bài thi)</span>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                            <div>
                              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4, color: 'var(--text-primary)' }}>
                                Họ và tên thí sinh <span style={{ color: '#ef4444' }}>*</span>
                              </label>
                              <input
                                type="text"
                                className="input"
                                placeholder="Ví dụ: Nguyễn Văn A"
                                value={candidateInfo.name}
                                onChange={e => setCandidateInfo(prev => ({ ...prev, name: e.target.value }))}
                                style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.9rem' }}
                              />
                            </div>
                            <div>
                              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4, color: 'var(--text-primary)' }}>
                                Lớp <span style={{ color: '#ef4444' }}>*</span>
                              </label>
                              <input
                                type="text"
                                className="input"
                                placeholder="Ví dụ: 12A1"
                                value={candidateInfo.class}
                                onChange={e => setCandidateInfo(prev => ({ ...prev, class: e.target.value }))}
                                style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.9rem' }}
                              />
                            </div>
                            <div>
                              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4, color: 'var(--text-primary)' }}>
                                Mã học sinh <span style={{ color: '#ef4444' }}>*</span>
                              </label>
                              <input
                                type="text"
                                className="input"
                                placeholder="Ví dụ: HS123 hoặc SĐT"
                                value={candidateInfo.phone || candidateInfo.id}
                                onChange={e => setCandidateInfo(prev => ({ ...prev, phone: e.target.value, id: e.target.value }))}
                                style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.9rem' }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    <button
                      className="btn btn-primary"
                      style={{
                        width: '100%',
                        padding: '0.85rem',
                        fontWeight: 700,
                        fontSize: '1rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        borderRadius: '10px',
                        cursor: 'pointer'
                      }}
                      onClick={() => {
                        if (enrolledStudent) {
                          handleStartOnlineRoomExam(urlRoomData, enrolledStudent);
                          return;
                        }
                        if (!candidateInfo.name?.trim()) {
                          alert('Vui lòng nhập Họ và tên thí sinh để tiếp tục vào thi!');
                          return;
                        }
                        if (!candidateInfo.class?.trim()) {
                          alert('Vui lòng nhập Lớp của thí sinh để tiếp tục vào thi!');
                          return;
                        }
                        const stdId = (candidateInfo.id || candidateInfo.phone || '').trim();
                        if (!stdId) {
                          alert('Vui lòng nhập Mã học sinh để tiếp tục vào thi!');
                          return;
                        }
                        if (isStudent && allowedIds.length > 0 && allowedNames.length > 0) {
                          const normClass = candidateInfo.class.trim().toLowerCase();
                          const matchedClass = allowedNames.some(n => n.trim().toLowerCase() === normClass);
                          if (!matchedClass) {
                            alert(`Phòng thi này chỉ mở cho học sinh lớp: ${allowedNames.join(', ')}.`);
                            return;
                          }
                        }
                        const finalCandidate = {
                          id: stdId,
                          displayCode: stdId,
                          name: candidateInfo.name.trim(),
                          class: candidateInfo.class.trim(),
                          phone: candidateInfo.phone?.trim() || stdId
                        };
                        handleStartOnlineRoomExam(urlRoomData, finalCandidate);
                      }}
                    >
                      <Play size={18} /> Bắt đầu làm bài thi trực tuyến
                    </button>
                  </div>
                )}
              </div>
              );
            })()}

            {/* Banner thông báo đang làm dở đề thi (ẩn khi đang ở màn hình phòng thi trực tuyến) */}
            {!urlRoomData && pendingExamEntry && exams.find(e => e.id === pendingExamEntry.examId) && (
              <div className="card glass" style={{ marginBottom: '1.5rem', borderLeft: '4px solid #f59e0b', background: 'rgba(245, 158, 11, 0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ padding: '0.5rem', background: 'rgba(245, 158, 11, 0.2)', borderRadius: '50%', color: '#d97706' }}>
                      <Clock size={20} />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1rem', color: '#b45309', fontWeight: 600 }}>Bạn đang làm dở một đề thi!</h4>
                      <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        Đề thi: <strong>{exams.find(e => e.id === pendingExamEntry.examId)?.title}</strong>
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        const ex = exams.find(e => e.id === pendingExamEntry.examId);
                        if (ex) {
                          setCurrentExam(ex);
                          setUserAnswers(pendingExamEntry.answers || {});
                          setFlaggedQuestions(pendingExamEntry.flagged || {});
                          setTimeLeft(pendingExamEntry.timeLeft || (ex.duration * 60));
                          setExamMode('taking');
                          setCurrentQuestionIndex(0);
                          setPendingExamEntry(null);
                        }
                      }}
                    >
                      <Play size={16} /> Làm tiếp
                    </button>
                    <button
                      className="btn btn-outline"
                      style={{ borderColor: '#ef4444', color: '#ef4444' }}
                      onClick={() => {
                        if (window.confirm('Bạn có chắc chắn muốn thoát khỏi đề đang làm? Tiến trình của đề này sẽ bị xóa!')) {
                          clearUnfinishedExam(trackingId);
                          setPendingExamEntry(null);
                        }
                      }}
                    >
                      <Trash2 size={16} /> Bỏ cuộc
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* NỘI DUNG ĐỀ THI: CHỈ HIỆN SAU KHI CHỌN KHỐI -> CHƯƠNG (GIỐNG MATH ARENA) */}
            {!activeGradeFilter ? (
              !urlRoomData && !isLoadingUrlRoom && !urlRoomError && (
                <div className="exams-empty-state">
                  <div className="exams-empty-state-card">
                    <div className="exams-empty-icon-wrap">
                      <FileText size={32} strokeWidth={1.6} />
                    </div>
                    <h3>Chọn khối và chương để bắt đầu</h3>
                    <p>Chọn Khối → Chương ở thanh bên trái để hiện danh sách đề thi thử.</p>
                    <button
                      type="button"
                      className="btn btn-primary exams-empty-open-btn"
                      onClick={() => setIsExamsSidebarOpen(true)}
                    >
                      <BookOpen size={16} /> Mở danh sách khối &amp; chương
                    </button>
                  </div>
                </div>
              )
            ) : currentCurriculum && !selectedChapter ? (
              !urlRoomData && !isLoadingUrlRoom && !urlRoomError && (
                <div className="exams-empty-state">
                  <div className="exams-empty-state-card">
                    <div className="exams-empty-icon-wrap">
                      <BookOpen size={32} strokeWidth={1.6} />
                    </div>
                    <h3>Chọn chương để xem đề thi</h3>
                    <p>Chọn một chương của {ALL_CURRICULA[activeGradeFilter]?.label || 'khối đã chọn'} ở thanh bên trái để hiển thị các bài học và bộ đề.</p>
                    <button
                      type="button"
                      className="btn btn-primary exams-empty-open-btn"
                      onClick={() => setIsExamsSidebarOpen(true)}
                    >
                      <BookOpen size={16} /> Chọn chương
                    </button>
                  </div>
                </div>
              )
            ) : selectedChapter ? (
              <div key={`${activeGradeFilter}-${selectedChapter.chapterId}`} className="grade10-curriculum-container tab-panel-smooth">
                <div className="chapters-list">
                  {[selectedChapter].map((chapter) => {
                    const matchingItems = chapter.items.filter(item =>
                      item.name.toLowerCase().includes(searchLessonQuery.toLowerCase()) ||
                      getExamsByCurriculumId(item.id).some(ex =>
                        (ex.title || '').toLowerCase().includes(searchLessonQuery.toLowerCase())
                      )
                    );

                    return (
                      <div
                        key={chapter.chapterId}
                        id={`chapter-${chapter.chapterId}`}
                        className={`chapter-block card ${chapter.isTermExams ? 'term-exams-chapter' : ''}`}
                      >
                        {searchLessonQuery && matchingItems.length === 0 ? (
                          <div className="no-exam-empty-hint" style={{ padding: '1.25rem', textAlign: 'center' }}>
                            <span className="text-muted-status">Không tìm thấy bài học hoặc đề thi phù hợp trong chương này.</span>
                          </div>
                        ) : (
                          <div className="chapter-items-grid" style={{ paddingTop: '0.9rem' }}>
                            {(searchLessonQuery ? matchingItems : chapter.items).map((item) => {
                              const rawLessonExams = getExamsByCurriculumId(item.id);
                              const lessonExams = isTeacher
                                ? rawLessonExams
                                : rawLessonExams.filter(ex => !ex.isHidden && ex.isPublished !== false);
                              const hasExams = lessonExams.length > 0;

                              return (
                                <div
                                  key={item.id}
                                  className={`lesson-exam-block card ${item.type === 'chapter_test' ? 'is-chapter-test' : ''} ${item.type === 'term_exam' ? 'is-term-exam' : ''}`}
                                >
                                  <div className="lesson-exam-header-row">
                                    <div className="lesson-exam-left">
                                      <div className="lesson-type-icon">
                                        {item.type === 'term_exam' ? (
                                          <Calendar size={18} className="text-amber" />
                                        ) : item.type === 'chapter_test' ? (
                                          <Award size={18} className="text-indigo" />
                                        ) : (
                                          <BookOpen size={18} className="text-emerald" />
                                        )}
                                      </div>
                                      <div className="lesson-meta-box">
                                        <h4 className="lesson-name">{item.name}</h4>
                                        <div className="lesson-sub-meta">
                                          <span className="meta-q-count">
                                            {hasExams ? (
                                              <span className="badge-has-q">
                                                <CheckSquare size={13} /> {lessonExams.length} bộ đề thi
                                              </span>
                                            ) : (
                                              <span className="badge-no-q">Chưa có đề</span>
                                            )}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    {isTeacher && (
                                      <button
                                        className="btn btn-outline btn-sm btn-add-sub-exam"
                                        onClick={() => handleOpenAddNewExamToLesson(item, chapter, activeGradeFilter)}
                                        title="Thêm một bộ đề thi mới cho bài học này"
                                      >
                                        <Plus size={14} /> Thêm đề thi mới
                                      </button>
                                    )}
                                  </div>

                                  {/* DANH SÁCH TẤT CẢ CÁC ĐỀ THI ĐÃ TẠO CHO BÀI NÀY */}
                                  {hasExams ? (
                                    <div className="lesson-sub-exams-list">
                                      {lessonExams.filter(ex => isTeacher || !ex.isHidden).map((ex, exIdx) => {
                                        const history = completedExamsMap[ex.id] || [];
                                        return (
                                          <div key={ex.id} className="sub-exam-container" style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', marginBottom: '0.5rem' }}>
                                            <div className={`sub-exam-item-row ${ex.isHidden ? 'opacity-60' : ''}`} style={{ marginBottom: 0 }}>
                                              <div className="sub-exam-left-info">
                                                <span className="sub-exam-tag" style={ex.isHidden ? { background: '#e5e7eb', color: '#6b7280' } : {}}>Đề {exIdx + 1}</span>
                                                <h5 className="sub-exam-title">
                                                  {ex.title}
                                                </h5>
                                                <span className="sub-exam-pill"><Clock size={12} /> {ex.duration} phút</span>
                                                <span className="sub-exam-pill is-count"><CheckSquare size={12} /> {ex.questions?.length || 0} câu</span>
                                              </div>

                                              <div className="sub-exam-actions">
                                                <button
                                                  className="btn btn-primary btn-sm btn-take-sub-exam"
                                                  onClick={() => handleStartExam(ex)}
                                                >
                                                  <Play size={14} /> Làm bài
                                                </button>

                                                {isTeacher && (
                                                  <button
                                                    className={`btn btn-sm btn-create-exam-link ${activeRoomsMap[ex.id] ? 'is-active-room' : ''}`}
                                                    onClick={() => handleOpenOnlineExamModal(ex)}
                                                    title={activeRoomsMap[ex.id] ? "Xem link thi & mã QR đang mở cho học sinh" : "Tạo link thi trực tuyến & mã QR"}
                                                    style={{
                                                      display: 'inline-flex',
                                                      alignItems: 'center',
                                                      gap: '5px',
                                                      borderRadius: '8px',
                                                      padding: '0.35rem 0.65rem',
                                                      fontSize: '0.8rem',
                                                      fontWeight: 600,
                                                      background: activeRoomsMap[ex.id] ? 'rgba(16, 185, 129, 0.12)' : 'var(--sub-heading-bg)',
                                                      color: activeRoomsMap[ex.id] ? '#10b981' : 'var(--sub-heading-color)',
                                                      border: `1px solid ${activeRoomsMap[ex.id] ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-color)'}`,
                                                      cursor: 'pointer',
                                                      transition: 'background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease',
                                                      whiteSpace: 'nowrap'
                                                    }}
                                                  >
                                                    <QrCode size={13} /> {activeRoomsMap[ex.id] ? 'Đang mở link thi' : 'Tạo link thi'}
                                                  </button>
                                                )}

                                                {isTeacher && (
                                                  <div className="teacher-sub-btn-group">
                                                    <button
                                                      className="icon-btn group"
                                                      onClick={() => handleDownloadTex(ex)}
                                                      title="Tải file .tex để lưu trữ"
                                                    >
                                                      <AnimatedIcon defaultIcon={I_Download} hoverIcon={I_ArrowDownToLine} size={14} />
                                                    </button>
                                                    <button
                                                      className="icon-btn"
                                                      onClick={() => handleToggleHideExam(ex.id)}
                                                      title={ex.isHidden ? "Hiển thị đề thi này" : "Ẩn đề thi này"}
                                                    >
                                                      {ex.isHidden ? <EyeOff size={14} /> : <Eye size={14} />}
                                                    </button>
                                                    <button
                                                      className="icon-btn edit-sub-btn"
                                                      onClick={() => handleOpenEditSpecificExam(ex, item, chapter, activeGradeFilter)}
                                                      title="Chỉnh sửa đề thi này (LaTeX)"
                                                    >
                                                      <Edit size={14} />
                                                    </button>
                                                    <button
                                                      className="icon-btn delete-sub-btn"
                                                      onClick={() => handleDeleteSpecificExam(ex.id, ex.title)}
                                                      title="Xóa đề thi này"
                                                    >
                                                      <Trash2 size={14} />
                                                    </button>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                            {history.length > 0 && isStudent && (
                                              <div className="sub-exam-history-badges" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', padding: '0 0.2rem', marginTop: '0.3rem' }}>
                                                <div style={{ fontSize: '0.7rem', color: '#9ca3af', fontStyle: 'italic', marginBottom: '-0.2rem' }}>
                                                  <Eye size={12} style={{ display: 'inline', marginRight: '3px', verticalAlign: 'text-bottom' }} /> Bấm vào lần thi để xem lại chi tiết bài làm
                                                </div>
                                                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                                  {history.map((h, i) => (
                                                    <span
                                                      key={i}
                                                      className="badge"
                                                      onClick={() => handleReviewHistory(h, ex)}
                                                      title="Bấm để xem lại chi tiết bài làm"
                                                      style={{ backgroundColor: '#f3f4f6', color: '#4b5563', fontSize: '0.75rem', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #e5e7eb', cursor: 'pointer', transition: 'all 0.2s' }}
                                                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#e5e7eb'; e.currentTarget.style.borderColor = '#d1d5db'; }}
                                                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#f3f4f6'; e.currentTarget.style.borderColor = '#e5e7eb'; }}
                                                    >
                                                      Lần {i + 1}: <strong>{h.score}đ</strong> <span style={{ fontSize: '0.65rem', opacity: 0.8 }}>({new Date(h.completedAt).toLocaleDateString('vi-VN')})</span>
                                                    </span>
                                                  ))}
                                                </div>
                                              </div>
                                            )}
                                            {teacherExamStats[ex.id]?.length > 0 && isTeacher && (
                                              <div className="sub-exam-teacher-stats" style={{ borderTop: '1px dashed #e5e7eb', marginTop: '0.4rem', paddingTop: '0.4rem', paddingLeft: '0.5rem' }}>
                                                <div
                                                  style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0 0 0.3rem 0', fontWeight: '500', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}
                                                >
                                                  <div
                                                    onClick={() => toggleTeacherStats(ex.id)}
                                                    style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                  >
                                                    {expandedTeacherStats[ex.id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                                    Danh sách các học sinh đã làm ({teacherExamStats[ex.id].length})
                                                  </div>
                                                  <button
                                                    type="button"
                                                    onClick={(e) => handleRegradeExam(e, ex)}
                                                    title="Chấm lại toàn bộ bài làm theo đáp án và cấu hình điểm mới nhất"
                                                    style={{
                                                      background: 'rgba(16, 185, 129, 0.08)',
                                                      border: '1px solid #10b981',
                                                      color: '#059669',
                                                      borderRadius: '4px',
                                                      padding: '1px 6px',
                                                      fontSize: '0.7rem',
                                                      fontWeight: 600,
                                                      cursor: 'pointer',
                                                      display: 'inline-flex',
                                                      alignItems: 'center',
                                                      gap: '3px'
                                                    }}
                                                  >
                                                    <RotateCcw size={10} /> Chấm lại điểm
                                                  </button>
                                                </div>
                                                {expandedTeacherStats[ex.id] && (
                                                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', maxHeight: '150px', overflowY: 'auto' }}>
                                                    {teacherExamStats[ex.id].map((h, i) => (
                                                      <span
                                                        key={i}
                                                        className="badge"
                                                        onClick={() => handleReviewHistory(h, ex)}
                                                        title="Bấm để xem lại bài làm của học sinh này"
                                                        style={{ backgroundColor: '#f3f4f6', color: '#1f2937', fontSize: '0.75rem', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer', transition: 'all 0.2s', position: 'relative' }}
                                                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#e5e7eb'; e.currentTarget.style.borderColor = '#d1d5db'; }}
                                                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#f3f4f6'; e.currentTarget.style.borderColor = '#e5e7eb'; }}
                                                      >
                                                        <span style={{ fontWeight: 600 }}>{h.studentName} {h.className && <span style={{ fontSize: '0.7rem', fontWeight: 400, color: '#6b7280' }}>({h.className})</span>}</span>
                                                        <span style={{ color: '#059669', fontWeight: 600 }}>{h.score}đ</span>
                                                        <span style={{ fontSize: '0.65rem', opacity: 0.8 }}>({new Date(h.completedAt).toLocaleDateString('vi-VN')})</span>
                                                        <button
                                                          onClick={(e) => handleDeleteStudentSession(e, h, ex.id)}
                                                          title="Xóa bài làm này"
                                                          style={{
                                                            background: 'none', border: 'none', padding: '2px',
                                                            cursor: 'pointer', display: 'flex', alignItems: 'center',
                                                            justifyContent: 'center', color: '#ef4444', marginLeft: '2px',
                                                            borderRadius: '50%', hover: { backgroundColor: '#fee2e2' }
                                                          }}
                                                        >
                                                          <X size={12} strokeWidth={3} />
                                                        </button>
                                                      </span>
                                                    ))}
                                                  </div>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        )
                                      })}
                                    </div>
                                  ) : (
                                    !isTeacher && (
                                      <div className="no-exam-empty-hint">
                                        <span className="text-muted-status">Giáo viên đang cập nhật đề thi cho bài học này...</span>
                                      </div>
                                    )
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* GIAO DIỆN CHO CÁC ĐỀ THI TỰ DO (THPT QUỐC GIA & VACT) */
              <div key={activeGradeFilter} className="freeform-exams-wrapper tab-panel-smooth">
                {isTeacher && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
                    <button className="btn btn-primary" onClick={handleOpenAddExam}>
                      <Plus size={16} /> Thêm đề {ALL_CURRICULA[activeGradeFilter]?.label} mới
                    </button>
                  </div>
                )}

                <div className="exams-grid">
                  {exams.filter(ex => ex.grade === activeGradeFilter && (isTeacher || (!ex.isHidden && ex.isPublished !== false))).map((exam) => {
                    const history = completedExamsMap[exam.id] || [];
                    return (
                      <div key={exam.id} className={`exam-card card ${exam.isHidden ? 'opacity-60' : ''}`}>
                        <div className="exam-card-main-row">
                          <div className="exam-card-main-info">
                            <div className="exam-card-badge-row">
                              <span className="exam-grade-badge">{exam.gradeLabel || ALL_CURRICULA[exam.grade]?.label || 'THPTQG'}</span>
                              <div className="exam-meta-pill">
                                <Clock size={14} /> {exam.duration} phút
                              </div>
                            </div>

                            <h3 className="exam-card-title">
                              {exam.title}
                            </h3>

                            <div className="exam-card-details">
                              <div className="detail-item">
                                <HelpCircle size={15} /> {exam.questions?.length || 0} câu hỏi (Đầy đủ 4 dạng)
                              </div>
                            </div>
                          </div>

                          <div className="exam-card-footer">
                            <button className="btn btn-primary btn-start-exam" onClick={() => handleStartExam(exam)}>
                              <Play size={16} /> Bắt đầu làm bài
                            </button>

                            {isTeacher && (
                              <button
                                className={`btn btn-sm btn-create-exam-link ${activeRoomsMap[exam.id] ? 'is-active-room' : ''}`}
                                onClick={() => handleOpenOnlineExamModal(exam)}
                                title={activeRoomsMap[exam.id] ? "Xem link thi & mã QR đang mở cho học sinh" : "Tạo link thi trực tuyến & mã QR"}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  borderRadius: '8px',
                                  padding: '0.45rem 0.8rem',
                                  fontSize: '0.85rem',
                                  fontWeight: 600,
                                  background: activeRoomsMap[exam.id] ? 'rgba(16, 185, 129, 0.12)' : 'var(--sub-heading-bg)',
                                  color: activeRoomsMap[exam.id] ? '#10b981' : 'var(--sub-heading-color)',
                                  border: `1px solid ${activeRoomsMap[exam.id] ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-color)'}`,
                                  cursor: 'pointer',
                                  transition: 'background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                <QrCode size={14} /> {activeRoomsMap[exam.id] ? 'Đang mở link thi' : 'Tạo link thi'}
                              </button>
                            )}

                            {isTeacher && (
                              <div className="teacher-exam-actions">
                                <button className="icon-btn" onClick={() => handleToggleHideExam(exam.id)} title={exam.isHidden ? "Hiển thị đề thi" : "Ẩn đề thi"}>
                                  {exam.isHidden ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                                <button className="icon-btn edit-btn" onClick={() => handleOpenEditFreeformExam(exam)} title="Sửa đề (LaTeX)">
                                  <Edit size={16} />
                                </button>
                                <button className="icon-btn delete-btn" onClick={() => handleDeleteFreeformExam(exam.id, exam.title)} title="Xóa đề">
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {history.length > 0 && isStudent && (
                          <div className="exam-history-section" style={{ borderTop: '1px dashed var(--border-color)', paddingTop: '0.6rem', marginTop: '0.6rem' }}>
                            <div style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0 0 0.3rem 0', fontWeight: '500' }}>
                              Lịch sử làm bài: <span style={{ fontSize: '0.7rem', color: '#9ca3af', fontWeight: 'normal', fontStyle: 'italic', marginLeft: '4px' }}><Eye size={12} style={{ display: 'inline', marginRight: '2px', verticalAlign: 'text-bottom' }} /> Bấm vào để xem lại</span>
                            </div>
                            <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                              {history.map((h, i) => (
                                <span
                                  key={i}
                                  className="badge"
                                  onClick={() => handleReviewHistory(h, exam)}
                                  title="Bấm để xem lại chi tiết bài làm"
                                  style={{ backgroundColor: '#f8fafc', color: '#475569', fontSize: '0.75rem', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #e2e8f0', cursor: 'pointer', transition: 'all 0.2s' }}
                                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                >
                                  Lần {i + 1}: <strong style={{ color: '#059669' }}>{h.score}đ</strong> <span style={{ fontSize: '0.65rem', opacity: 0.8 }}>({new Date(h.completedAt).toLocaleDateString('vi-VN')})</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {teacherExamStats[exam.id]?.length > 0 && isTeacher && (
                          <div className="exam-history-section" style={{ borderTop: '1px dashed var(--border-color)', paddingTop: '0.6rem', marginTop: '0.6rem' }}>
                            <div
                              style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0 0 0.3rem 0', fontWeight: '500', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}
                            >
                              <div
                                onClick={() => toggleTeacherStats(exam.id)}
                                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                              >
                                {expandedTeacherStats[exam.id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                Danh sách các học sinh đã làm ({teacherExamStats[exam.id].length})
                              </div>
                              <button
                                type="button"
                                onClick={(e) => handleRegradeExam(e, exam)}
                                title="Chấm lại toàn bộ bài làm theo đáp án và cấu hình điểm mới nhất"
                                style={{
                                  background: 'rgba(16, 185, 129, 0.08)',
                                  border: '1px solid #10b981',
                                  color: '#059669',
                                  borderRadius: '4px',
                                  padding: '1px 6px',
                                  fontSize: '0.7rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px'
                                }}
                              >
                                <RotateCcw size={10} /> Chấm lại điểm
                              </button>
                            </div>
                            {expandedTeacherStats[exam.id] && (
                              <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', maxHeight: '180px', overflowY: 'auto' }}>
                                {teacherExamStats[exam.id].map((h, i) => (
                                  <span
                                    key={i}
                                    className="badge"
                                    onClick={() => handleReviewHistory(h, exam)}
                                    title="Bấm để xem lại bài làm của học sinh này"
                                    style={{ backgroundColor: '#f8fafc', color: '#1e293b', fontSize: '0.75rem', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer', transition: 'all 0.2s', position: 'relative' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                  >
                                    <span style={{ fontWeight: 600 }}>{h.studentName} {h.className && <span style={{ fontSize: '0.7rem', fontWeight: 400, color: '#6b7280' }}>({h.className})</span>}</span>
                                    <span style={{ color: '#059669', fontWeight: 600 }}>{h.score}đ</span>
                                    <span style={{ fontSize: '0.65rem', opacity: 0.8 }}>({new Date(h.completedAt).toLocaleDateString('vi-VN')})</span>
                                    <button
                                      onClick={(e) => handleDeleteStudentSession(e, h, exam.id)}
                                      title="Xóa bài làm này"
                                      style={{
                                        background: 'none', border: 'none', padding: '2px',
                                        cursor: 'pointer', display: 'flex', alignItems: 'center',
                                        justifyContent: 'center', color: '#ef4444', marginLeft: '2px',
                                        borderRadius: '50%', hover: { backgroundColor: '#fee2e2' }
                                      }}
                                    >
                                      <X size={12} strokeWidth={3} />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
                </div>
              </main>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================== MODAL SOẠN ĐỀ 2 CỘT (IDE LATEX & LIVE COMPILED VIEW) ===================== */}
      <AnimatedPopup
        isOpen={Boolean(isTeacher && isEditorOpen)}
        overlayClassName="modal-overlay latex-fullscreen-overlay"
        containerClassName="modal-content exam-editor-modal modal-dual-pane latex-fullscreen-modal"
        fullscreen
      >
        <div className="modal-header">
          <div className="modal-title-box">
            <div className="modal-title-left">
              <FileCode size={22} className="text-indigo" />
              <h3>{editingExamId ? 'Soạn & Biên dịch đề thi LaTeX' : 'Tạo đề thi mới (Trình soạn LaTeX)'}</h3>
            </div>
            <span className="modal-sub-badge">
              {ALL_CURRICULA[examFormData.grade]?.label} • {examFormData.title}
            </span>
          </div>
          <button className="icon-btn" onClick={() => setIsEditorOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSaveExam} className="modal-form-dual">
          <LayoutGroup id="exams-mobile-ed-switch">
            <div className="mobile-editor-switcher">
              <button
                type="button"
                className={`m-ed-switch-btn ${mobileEditorPane === 'code' ? 'active' : ''}`}
                onClick={() => setMobileEditorPane('code')}
              >
                {mobileEditorPane === 'code' && (
                  <motion.span
                    layoutId="exams-mobile-ed-pill"
                    className="m-ed-active-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34, mass: 0.78 }}
                  />
                )}
                <span className="m-ed-switch-label"><FileCode size={14} /> Mã nguồn LaTeX</span>
              </button>
              <button
                type="button"
                className={`m-ed-switch-btn ${mobileEditorPane === 'preview' ? 'active' : ''}`}
                onClick={() => setMobileEditorPane('preview')}
              >
                {mobileEditorPane === 'preview' && (
                  <motion.span
                    layoutId="exams-mobile-ed-pill"
                    className="m-ed-active-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34, mass: 0.78 }}
                  />
                )}
                <span className="m-ed-switch-label"><Eye size={14} /> Kết quả ({editorQuestions.length} câu)</span>
              </button>
            </div>
          </LayoutGroup>
          <div className={`editor-two-columns-layout mobile-show-${mobileEditorPane}`}>
            {/* CỘT TRÁI */}
            <div className="editor-left-column">
              <div className="editor-dropdowns-compact">
                <div className="form-group">
                  <label>Khối:</label>
                  <select
                    className="input select-input select-compact"
                    value={examFormData.grade}
                    onChange={(e) => handleGradeChangeInModal(e.target.value)}
                  >
                    <option value="grade-10">Khối 10</option>
                    <option value="grade-11">Khối 11</option>
                    <option value="grade-12">Khối 12</option>
                    <option value="grade-thptqg">THPTQG</option>
                    <option value="grade-vact">VACT</option>
                  </select>
                </div>

                {ALL_CURRICULA[examFormData.grade]?.data && (
                  <div className="form-group">
                    <label>Chương:</label>
                    <select
                      className="input select-input select-compact"
                      value={examFormData.chapterId}
                      onChange={(e) => handleChapterChangeInModal(e.target.value)}
                    >
                      {ALL_CURRICULA[examFormData.grade]?.data.map(chap => (
                        <option key={chap.chapterId} value={chap.chapterId}>
                          {chap.isTermExams ? '🏆 ĐỊNH KỲ (GK1, CK1...)' : `${chap.chapterName}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {ALL_CURRICULA[examFormData.grade]?.data && (
                  <div className="form-group">
                    <label>Bài học / Kỳ thi:</label>
                    <select
                      className="input select-input select-compact"
                      value={examFormData.itemId}
                      onChange={(e) => handleItemChangeInModal(e.target.value)}
                    >
                      {ALL_CURRICULA[examFormData.grade]?.data
                        .find(c => c.chapterId === examFormData.chapterId)
                        ?.items?.map(item => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))
                      }
                    </select>
                  </div>
                )}

                <div className="form-group time-group">
                  <label>Thời gian:</label>
                  <div className="time-input-wrap">
                    <input
                      type="number"
                      className="input select-compact"
                      min="5"
                      max="180"
                      value={examFormData.duration}
                      onChange={(e) => setExamFormData({ ...examFormData, duration: e.target.value })}
                      required
                    />
                    <span className="unit-text">phút</span>
                  </div>
                </div>
                <div className="form-group title-compact-group" style={{ flex: '1 1 250px' }}>
                  <label>Tiêu đề bài kiểm tra:</label>
                  <input
                    type="text"
                    className="input select-compact"
                    value={examFormData.title}
                    onChange={(e) => setExamFormData({ ...examFormData, title: e.target.value })}
                    required
                    style={{ height: '36px' }}
                  />
                </div>
              </div>

              {/* POINTS CONFIG UI - COMPACT */}
              {(() => {
                const mcCount = editorQuestions.filter(q => q.questionType === 'multiple_choice' || !q.questionType).length;
                const tfCount = editorQuestions.filter(q => q.questionType === 'true_false').length;
                const saCount = editorQuestions.filter(q => q.questionType === 'short_answer').length;
                const essayCount = editorQuestions.filter(q => q.questionType === 'essay').length;
                const totalPoints = (
                  mcCount * (parseFloat(examFormData.pointsConfig?.multipleChoice) || 0) +
                  tfCount * (parseFloat(examFormData.pointsConfig?.trueFalse?.correct4) || 0) +
                  saCount * (parseFloat(examFormData.pointsConfig?.shortAnswer) || 0) +
                  essayCount * (parseFloat(examFormData.pointsConfig?.essay) || 0)
                ).toFixed(2);
                return (
                  <div className="points-config-compact">
                    <div className="points-total-label">Tổng: {totalPoints}</div>
                    <div className="points-groups-row">
                      <div className="points-group-item">
                        <label>TN ({mcCount}):</label>
                        <input
                          type="number" step="0.01" min="0"
                          className="points-score-input"
                          value={examFormData.pointsConfig?.multipleChoice ?? 0.25}
                          onChange={(e) => setExamFormData(prev => ({ ...prev, pointsConfig: { ...prev.pointsConfig, multipleChoice: parseFloat(e.target.value) || 0 } }))}
                        />
                      </div>

                      <div className="points-group-item points-group-tf">
                        <label>ĐS ({tfCount}):</label>
                        <div className="points-tf-inputs">
                          {[
                            { key: 'correct1', def: 0.1, label: 'Đúng 1 ý' },
                            { key: 'correct2', def: 0.25, label: 'Đúng 2 ý' },
                            { key: 'correct3', def: 0.5, label: 'Đúng 3 ý' },
                            { key: 'correct4', def: 1.0, label: 'Đúng 4 ý' },
                          ].map(({ key, def, label }) => (
                            <input
                              key={key}
                              type="number"
                              step="0.01"
                              min="0"
                              title={label}
                              className="points-score-input is-tf"
                              value={examFormData.pointsConfig?.trueFalse?.[key] ?? def}
                              onChange={(e) => setExamFormData(prev => ({
                                ...prev,
                                pointsConfig: {
                                  ...prev.pointsConfig,
                                  trueFalse: { ...prev.pointsConfig.trueFalse, [key]: parseFloat(e.target.value) || 0 }
                                }
                              }))}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="points-group-item">
                        <label>TLN ({saCount}):</label>
                        <input
                          type="number" step="0.01" min="0"
                          className="points-score-input"
                          value={examFormData.pointsConfig?.shortAnswer ?? 0.5}
                          onChange={(e) => setExamFormData(prev => ({ ...prev, pointsConfig: { ...prev.pointsConfig, shortAnswer: parseFloat(e.target.value) || 0 } }))}
                        />
                      </div>

                      <div className="points-group-item">
                        <label>TL ({essayCount}):</label>
                        <input
                          type="number" step="0.01" min="0"
                          className="points-score-input"
                          value={examFormData.pointsConfig?.essay ?? 1.0}
                          onChange={(e) => setExamFormData(prev => ({ ...prev, pointsConfig: { ...prev.pointsConfig, essay: parseFloat(e.target.value) || 0 } }))}
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="latex-toolbar-compact">
                <div className="toolbar-status-badge">
                  <span>Mã nguồn LaTeX</span>
                </div>

                <div className="toolbar-actions-group" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    type="button"
                    className={`btn btn-outline btn-xs ${isTexSearchOpen ? 'btn-active' : ''}`}
                    onClick={() => setIsTexSearchOpen(!isTexSearchOpen)}
                    title="Tìm kiếm trong mã LaTeX"
                  >
                    <Search size={13} />
                  </button>

                  <input
                    type="file"
                    ref={texFileInputRef}
                    accept=".tex,.txt"
                    style={{ display: 'none' }}
                    onChange={handleUploadTexFile}
                  />
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => texFileInputRef.current?.click()}
                  >
                    <Upload size={13} /> Tải file .tex
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-xs"
                    onClick={handleParseLatexInput}
                  >
                    <FileText size={13} /> Biên dịch lại
                  </button>
                </div>
              </div>

              {isTexSearchOpen && (
                <div className="tex-search-bar" style={{ padding: '8px', background: 'var(--surface-raised)', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: '8px' }}>
                  <div className="search-input-wrapper" style={{ margin: 0, padding: 0, position: 'relative', flex: 1 }}>
                    <Search size={13} className="search-icon" style={{ left: '8px', top: '50%', transform: 'translateY(-50%)', position: 'absolute', color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      ref={texSearchInputRef}
                      className="input input-sm"
                      placeholder="Gõ từ khóa và ấn Enter để tìm..."
                      defaultValue=""
                      onKeyDown={handleTexSearchKeyDown}
                      autoFocus
                      style={{ paddingLeft: '28px', height: '28px', fontSize: '12px', width: '100%', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => { e.preventDefault(); handleTexSearchKeyDown({ key: 'Enter', preventDefault: () => { } }); }}
                    style={{ height: '28px', minHeight: '28px', fontSize: '12px' }}
                  >
                    Tìm tiếp
                  </button>
                </div>
              )}

              <div
                className={`latex-dropzone-container flex-grow-editor ${isDraggingFile ? 'is-dragging' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                {isDraggingFile && (
                  <div className="drag-overlay-indicator">
                    <div className="drag-overlay-card">
                      <div className="drag-icon-glow">
                        <Upload size={32} />
                      </div>
                      <p className="drag-main-title">📂 Thả tệp .tex hoặc .txt vào đây</p>
                      <span className="drag-sub-hint">Hệ thống sẽ tự động nạp và biên dịch tức thì</span>
                    </div>
                  </div>
                )}

                <LatexCodeEditor
                  ref={texTextareaRef}
                  contextMode="exam"
                  style={{ flex: 1, height: '100%', minHeight: '280px' }}
                  placeholder={LATEX_QUESTION_PLACEHOLDER}
                  value={examFormData.latexBulkCode}
                  onChange={(e) => {
                    // Chuẩn hóa Unicode (NFC) ngay khi gõ để tránh lỗi tìm kiếm tiếng Việt
                    const val = e.target.value.normalize('NFC');
                    setExamFormData((prev) => ({ ...prev, latexBulkCode: val }));
                  }}
                />
              </div>
            </div>

            {/* CỘT PHẢI: KẾT QUẢ BIÊN DỊCH */}
            <div className="editor-right-column">
              <div className="preview-column-header">
                <div className="preview-title-wrap">
                  <Eye size={18} className="text-emerald" />
                  <h4>Kết quả biên dịch hiển thị</h4>
                </div>
                <span className="parsed-count-pill">
                  {editorQuestions.length} câu hỏi
                </span>
              </div>

              <div className="compiled-questions-scroll-area">
                {editorQuestions.length === 0 ? (
                  <div className="empty-preview-state">
                    <FileCode size={36} className="text-muted" />
                    <p>Chưa có câu hỏi nào được biên dịch.</p>
                    <span>Nhập mã LaTeX hoặc kéo thả file <code>.tex</code> ở cột bên trái để xem kết quả.</span>
                  </div>
                ) : (
                  groupQuestionsBySection(editorQuestions).map((section) => (
                    <React.Fragment key={`ed-sec-${section.partIndex}`}>
                      <div className="exam-section-banner">
                        <h3 className="exam-section-banner-title">{section.title}</h3>
                        <span className="exam-section-banner-count">{section.items.length} câu</span>
                      </div>
                      {section.items.map(({ question, globalIndex: qIdx, localNumber }) => (
                        <React.Fragment key={question.id || qIdx}>
                          {question.clusterContext && (
                            <div
                              className="cluster-context-box"
                              onClick={() => handleQuestionClick(question)}
                              title="Nhấn để cuộn đến mã nguồn LaTeX của cụm này"
                              style={{ cursor: 'pointer', marginBottom: '1rem', padding: '1.25rem', background: '#f8fafc', borderLeft: '4px solid #3b82f6', borderRadius: '6px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}
                            >
                              <p style={{ fontWeight: 700, marginBottom: '0.75rem', color: '#1e293b', fontSize: '1.05rem' }}>
                                Dựa vào thông tin dưới đây để trả lời các câu từ {localNumber} đến {localNumber + question.clusterLength - 1}.
                              </p>
                              <div style={{ fontSize: '1.05rem', color: '#334155' }}>
                                <MathView text={question.clusterContext} />
                              </div>
                            </div>
                          )}
                          <div
                            className="compiled-question-card"
                            onClick={() => handleQuestionClick(question)}
                            style={{ cursor: 'pointer' }}
                            title="Nhấn để cuộn đến mã nguồn LaTeX của câu này"
                          >
                            <div className="compiled-q-header">
                              <span className="compiled-q-badge">Câu {localNumber}</span>
                              {question.questionType === 'multiple_choice' && (
                                <span className="compiled-correct-badge">
                                  Đáp án đúng: <strong>{question.correctAnswer}</strong>
                                </span>
                              )}
                              {question.questionType === 'short_answer' && (
                                <span className="compiled-correct-badge">
                                  Đáp án: <strong>{question.correctAnswer}</strong>
                                </span>
                              )}
                            </div>

                            <div className="compiled-q-content">
                              <MathView text={question.content} />
                            </div>

                            {/* 1. Dạng Trắc nghiệm Đúng / Sai */}
                            {question.questionType === 'true_false' && (
                              <div className="compiled-tf-list">
                                {(question.options || []).map((opt) => (
                                  <div key={opt.key} className={`compiled-tf-item ${opt.isCorrectTrue ? 'is-tf-true' : 'is-tf-false'}`}>
                                    <span className="tf-key-badge">{opt.key})</span>
                                    <div className="tf-item-text">
                                      <MathView text={opt.text} />
                                    </div>
                                    <span className={`tf-val-badge ${opt.isCorrectTrue ? 'val-true' : 'val-false'}`}>
                                      {opt.isCorrectTrue ? '✓ ĐÚNG' : '✗ SAI'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* 2. Dạng Trả lời ngắn */}
                            {question.questionType === 'short_answer' && (
                              <div className="compiled-shortans-box">
                                <span className="sa-label">Đáp án điền ngắn:</span>
                                <span className="sa-value-badge">{String(question.correctAnswer || '').replace(/\{,\}/g, ',').replace(/\$/g, '').trim()}</span>
                              </div>
                            )}

                            {/* 3. Dạng 4 phương án */}
                            {(!question.questionType || question.questionType === 'multiple_choice') && (
                              <div className="compiled-options-grid">
                                {question.options.map((opt) => {
                                  const isCorrect = opt.key === question.correctAnswer;
                                  return (
                                    <div key={opt.key} className={`compiled-option-item ${isCorrect ? 'is-correct-choice' : ''}`}>
                                      <div className="opt-key-circle-sm">{opt.key}</div>
                                      <div className="opt-text-sm">
                                        <MathView text={opt.text} />
                                      </div>
                                      {isCorrect && <Check size={14} className="text-emerald check-icon-sm" />}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Lời giải chi tiết */}
                            {question.explanation && (
                              <div className="compiled-explanation-box">
                                <span className="exp-label">Lời giải:</span>
                                <div className="exp-content">
                                  <MathView text={question.explanation} />
                                </div>
                              </div>
                            )}
                          </div>
                        </React.Fragment>
                      ))}
                    </React.Fragment>
                  ))
                )}

                {editorQuestions.length > 0 && (
                  <ExamAnswerKeyTable questions={editorQuestions} />
                )}
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="modal-actions modal-dual-footer">
            <div className="footer-right-buttons">
              <button type="button" className="btn btn-outline" onClick={() => setIsEditorOpen(false)} disabled={isSavingExam}>
                Hủy
              </button>
              <button type="submit" className="btn btn-primary" disabled={isSavingExam}>
                <Save size={16} /> {isSavingExam ? (tikzCompileStatus || 'Đang lưu lên hệ thống...') : `Lưu đề thi (${editorQuestions.length} câu) vào hệ thống`}
              </button>
            </div>
          </div>
        </form>
      </AnimatedPopup>

      {/* Modal Tạo Link Thi & Mã QR */}
      <OnlineExamModal
        isOpen={isOnlineExamModalOpen}
        onClose={() => setIsOnlineExamModalOpen(false)}
        exam={selectedExamForModal}
        initialRoom={selectedExamForModal ? (activeRoomsMap[selectedExamForModal.id] || null) : null}
        onRoomUpdated={handleRoomUpdated}
        onReviewSubmission={(sub, roomExamData) => {
          setIsOnlineExamModalOpen(false);
          handleReviewHistory(sub, roomExamData || selectedExamForModal);
        }}
      />

      {/* Modal Xác Nhận Nộp Bài Thi (In-app, chống mất focus window) */}
      {renderSubmitConfirmModal()}

      {/* Popup Cảnh Báo Gian Lận Chuyển Tab */}
      {renderAntiCheatModal()}
    </>
  );
};

export default Exams;
