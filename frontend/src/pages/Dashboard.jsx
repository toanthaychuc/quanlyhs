import React, { useState, useEffect, useRef } from 'react';
import AnimatedPopup from '../components/AnimatedPopup';
import { 
  Clock, 
  Target, 
  CheckCircle2, 
  AlertCircle, 
  TrendingUp, 
  BookOpen, 
  GraduationCap, 
  FileText, 
  Award, 
  Play, 
  Bell, 
  BarChart2, 
  Compass, 
  Flame,
  Layers,
  ArrowUpRight,
  Plus,
  Edit2,
  Trash2,
  X,
  Medal,
  Users,
  SlidersHorizontal,
  Swords
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';
import { useRole } from '../context/RoleContext';
import { GRADE_10_CURRICULUM } from '../data/grade10Curriculum';
import { GRADE_11_CURRICULUM } from '../data/grade11Curriculum';
import { GRADE_12_CURRICULUM } from '../data/grade12Curriculum';
import DailyReview from '../components/DailyReview';
import { getClasses, subscribeToClasses, getDisplayStudentCode } from '../services/classService';
import { getExamsMetadata, getExamsByIds, getStudentHistory, getGamification, subscribeToExams } from '../services/examService';
import { getNotices, saveNotice, deleteNotice, subscribeToNotices } from '../services/noticeService';
import { getAssignments, subscribeToAssignments } from '../services/assignmentService';
import { calculateRank } from '../utils/rankUtils';
import { computeStudentAnalytics, getWeakTopics } from '../utils/analyticsUtils';
import { BADGES_CONFIG, parseUserBadges } from '../utils/badgeUtils';
import {
  AVATAR_OPTIONS,
  DEFAULT_AVATAR,
  FRAME_OPTIONS,
  getFrameStyle,
  getProfileAppearance,
  saveProfileAppearance,
  syncProfileAppearance,
  syncTeacherProfileAppearance,
  subscribeToAppearances,
} from '../utils/avatarUtils';
import BadgeDetailModal from '../components/BadgeDetailModal';
import { createFocusVisibilityHandler } from '../utils/syncThrottle';
import './Dashboard.css';

const CURRICULUM_MAP = {
  '10': GRADE_10_CURRICULUM,
  '11': GRADE_11_CURRICULUM,
  '12': GRADE_12_CURRICULUM,
};

function findStudentInfoInClasses(classes, studentId) {
  if (!studentId || !Array.isArray(classes)) return null;
  const normalizedTarget = String(studentId).trim().toLowerCase();
  for (const cls of classes) {
    const found = (cls.students || []).find((s) => {
      if (!s) return false;
      if (String(s.id || '').trim().toLowerCase() === normalizedTarget) return true;
      const code = getDisplayStudentCode(s, cls.id);
      if (code && code.trim().toLowerCase() === normalizedTarget) return true;
      if (s.phone && String(s.phone).trim().toLowerCase() === normalizedTarget) return true;
      return false;
    });
    if (found) {
      return {
        grade: String(cls.grade || '12'),
        className: cls.name || '',
        school: cls.school || '',
        classId: cls.id || '',
        name: found.name || '',
      };
    }
  }
  return null;
}

function getNoticeTimestampMs(notice) {
  const candidates = [notice?.editedAt, notice?.createdAt, notice?.updatedAt];
  for (const raw of candidates) {
    if (!raw) continue;
    const ms = new Date(raw).getTime();
    if (Number.isFinite(ms) && ms > 0) return ms;
  }
  return 0;
}

function formatRealtimeNoticeDate(notice, nowMs) {
  const ts = getNoticeTimestampMs(notice);
  if (!ts) return notice?.date || '';
  const d = new Date(ts);
  const now = new Date(nowMs || Date.now());
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);

  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');

  let timeStr;
  if (d.toDateString() === now.toDateString()) {
    timeStr = `Hôm nay lúc ${hh}:${mm}`;
  } else if (d.toDateString() === yesterday.toDateString()) {
    timeStr = `Hôm qua lúc ${hh}:${mm}`;
  } else {
    const dd = String(d.getDate()).padStart(2, '0');
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    timeStr = `${dd}/${mo}/${yyyy} lúc ${hh}:${mm}`;
  }

  const createdMs = notice?.createdAt ? new Date(notice.createdAt).getTime() : 0;
  const editedMs = notice?.editedAt ? new Date(notice.editedAt).getTime() : 0;
  if (Number.isFinite(editedMs) && Number.isFinite(createdMs) && editedMs > createdMs + 5000) {
    return `Cập nhật • ${timeStr}`;
  }
  return timeStr;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { role, isTeacher, isStudent, currentStudentId } = useRole();
  const [isSavingNotice, setIsSavingNotice] = useState(false);

  // Xác định thông tin lớp và khối của học sinh
  const [studentInfo, setStudentInfo] = useState(() => {
    try {
      const raw = localStorage.getItem('edumanager_classes_data_v2');
      const cachedClasses = raw ? JSON.parse(raw) : [];
      const matched = findStudentInfoInClasses(cachedClasses, currentStudentId);
      if (matched) return matched;
    } catch {}
    return { grade: '', className: '', classId: '' };
  });
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [completedExamsMap, setCompletedExamsMap] = useState({});
  const [allExamsList, setAllExamsList] = useState([]);
  const [allAssignmentsList, setAllAssignmentsList] = useState(() => {
    try {
      const raw = localStorage.getItem('edumanager_class_assignments_v2');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [dueTasks, setDueTasks] = useState([]);
  
  // Gamification (XP, Streak, Badges)
  const [gamificationData, setGamificationData] = useState({ xp: 0, streak: 0, badges: [] });
  const [selectedBadge, setSelectedBadge] = useState(null);

  // Danh sách huy hiệu hiển thị dưới dạng logo (chỉ hiển thị những huy hiệu học sinh đã đạt được)
  const userBadges = React.useMemo(() => {
    const rawBadges = gamificationData.badges || [];
    const parsed = parseUserBadges(rawBadges);
    const seenIds = new Set();
    const list = [];

    // Chỉ lấy các huy hiệu người dùng đã thực sự mở khóa (unlocked = true)
    rawBadges.forEach(item => {
      const id = item.includes(':') ? item.split(':')[0] : item;
      if (!seenIds.has(id)) {
        const badgeData = parsed[id];
        if (badgeData?.unlocked) {
          seenIds.add(id);
          const config = BADGES_CONFIG.find(b => b.id === id) || {
            id,
            name: id,
            icon: '🏅',
            description: 'Huy hiệu thành tích',
            maxProgress: 1,
            color: '#9d5c63'
          };
          list.push({
            ...config,
            ...badgeData
          });
        }
      }
    });

    // Bổ sung các huy hiệu trong BADGES_CONFIG nếu đã mở khóa mà chưa có trong danh sách
    BADGES_CONFIG.forEach(b => {
      if (parsed[b.id]?.unlocked && !seenIds.has(b.id)) {
        seenIds.add(b.id);
        list.push({
          ...b,
          ...parsed[b.id]
        });
      }
    });

    return list;
  }, [gamificationData.badges]);

  // Bảng tin thông báo (đồng bộ trực tiếp với Supabase, không ghi đè dữ liệu máy chủ từ localStorage)
  const [notices, setNotices] = useState(() => {
    try {
      const saved = localStorage.getItem('edumanager_notices');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Tải & đồng bộ realtime bảng tin thông báo từ Supabase
  useEffect(() => {
    let active = true;
    const syncNoticesFromCloud = async () => {
      try {
        const freshData = await getNotices(true);
        if (active && Array.isArray(freshData)) {
          setNotices(freshData);
        }
      } catch (err) {
        console.error('getNotices cloud error:', err);
      }
    };

    getNotices(false).then((data) => {
      if (active && Array.isArray(data) && data.length > 0) setNotices(data);
    }).catch(() => {});

    syncNoticesFromCloud();

    const unsubNotices = subscribeToNotices(syncNoticesFromCloud);
    const handleNoticesUpdated = () => syncNoticesFromCloud();
    const handleVisible = createFocusVisibilityHandler(() => {
      setNowTick(Date.now());
      syncNoticesFromCloud();
    }, 30000);
    const handleStorage = (e) => {
      if (e.key === 'edumanager_notices') syncNoticesFromCloud();
    };

    window.addEventListener('notices_updated', handleNoticesUpdated);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleVisible);
    document.addEventListener('visibilitychange', handleVisible);

    return () => {
      active = false;
      unsubNotices();
      window.removeEventListener('notices_updated', handleNoticesUpdated);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleVisible);
      document.removeEventListener('visibilitychange', handleVisible);
    };
  }, []);

  const [classList, setClassList] = useState([]);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  
  // State for ID Analytics
  const [analyticsStats, setAnalyticsStats] = useState(null);
  const [weakTopics, setWeakTopics] = useState([]);
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    content: '',
    targetClass: 'ALL',
    isPinned: false
  });

  // Tải tất cả dữ liệu từ Supabase & đồng bộ realtime khi có thay đổi
  useEffect(() => {
    let active = true;
    const loadData = async (forceSync = false) => {
      try {
        const [classes, examsMeta, assignments] = await Promise.all([
          getClasses(forceSync),
          getExamsMetadata(),
          getAssignments(forceSync),
        ]);
        if (!active) return;

        setClassList(classes || []);
        setAllExamsList(examsMeta || []);
        setAllAssignmentsList(Array.isArray(assignments) ? assignments : []);

        const matchedStudent = findStudentInfoInClasses(classes || [], currentStudentId);
        if (matchedStudent) {
          setStudentInfo(matchedStudent);
        }

        if (isStudent && currentStudentId) {
          const [history, myGami] = await Promise.all([
            getStudentHistory(currentStudentId),
            getGamification(currentStudentId),
          ]);
          if (!active) return;

          setCompletedExamsMap(history || {});
          const completedIds = Object.keys(history || {}).sort();
          const metaById = new Map((examsMeta || []).map((e) => [String(e.id), e.updatedAt || '']));
          const sig = completedIds
            .map((id) => `${id}:${(history[id] || []).length}:${metaById.get(String(id)) || ''}`)
            .join('|');
          const cacheKey = `edumanager_dashboard_analytics_v1_${currentStudentId}`;

          let cachedHit = null;
          try {
            const raw = localStorage.getItem(cacheKey);
            const parsed = raw ? JSON.parse(raw) : null;
            if (parsed && parsed.sig === sig && parsed.stats) {
              cachedHit = parsed;
            }
          } catch {}

          if (cachedHit) {
            setAnalyticsStats(cachedHit.stats);
            setWeakTopics(cachedHit.weakTopics || []);
          } else {
            const analyticsExams = completedIds.length > 0
              ? await getExamsByIds(completedIds)
              : [];
            if (!active) return;

            const stats = computeStudentAnalytics(history || {}, analyticsExams);
            const weak = getWeakTopics(stats, 3);
            setAnalyticsStats(stats);
            setWeakTopics(weak);
            try {
              localStorage.setItem(cacheKey, JSON.stringify({ sig, stats, weakTopics: weak }));
            } catch {}
          }
          setGamificationData(myGami);
        }
      } catch (err) {
        console.error('Dashboard loadData error:', err);
      }
    };

    loadData(false);

    const refreshFromCloud = () => loadData(true);
    const unsubClasses = subscribeToClasses(refreshFromCloud);
    const unsubExams = subscribeToExams(refreshFromCloud);
    const unsubAssignments = subscribeToAssignments(refreshFromCloud);
    const handleVisible = createFocusVisibilityHandler(refreshFromCloud, 60000);

    window.addEventListener('classes_updated', refreshFromCloud);
    window.addEventListener('exams_updated', refreshFromCloud);
    window.addEventListener('assignments_updated', refreshFromCloud);
    window.addEventListener('focus', handleVisible);
    document.addEventListener('visibilitychange', handleVisible);

    return () => {
      active = false;
      unsubClasses();
      unsubExams();
      unsubAssignments();
      window.removeEventListener('classes_updated', refreshFromCloud);
      window.removeEventListener('exams_updated', refreshFromCloud);
      window.removeEventListener('assignments_updated', refreshFromCloud);
      window.removeEventListener('focus', handleVisible);
      document.removeEventListener('visibilitychange', handleVisible);
    };
  }, [currentStudentId, role, isStudent]);

  useEffect(() => {
    if (isStudent && currentStudentId) {
      const handleGamificationUpdated = async () => {
        const myGami = await getGamification(currentStudentId);
        setGamificationData(myGami);
      };
      
      window.addEventListener('gamification_updated', handleGamificationUpdated);
      return () => window.removeEventListener('gamification_updated', handleGamificationUpdated);
    }
  }, [currentStudentId, isStudent]);

  const handleOpenNoticeModal = (notice = null) => {
    if (notice) {
      setEditingNotice(notice);
      setNoticeForm({
        title: notice.title,
        content: notice.content,
        targetClass: notice.targetClass || 'ALL',
        isPinned: notice.isPinned || false
      });
    } else {
      setEditingNotice(null);
      setNoticeForm({
        title: '',
        content: '',
        targetClass: 'ALL',
        isPinned: false
      });
    }
    setShowNoticeModal(true);
  };

  const handleSaveNotice = async (e) => {
    e.preventDefault();
    if (isSavingNotice) return;
    if (!noticeForm.title.trim() || !noticeForm.content.trim()) return;

    const now = new Date();
    const nowIso = now.toISOString();
    const formattedDate = `Hôm nay lúc ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const noticeId = editingNotice ? editingNotice.id : crypto.randomUUID();

    const noticePayload = {
      id: noticeId,
      title: noticeForm.title.trim(),
      content: noticeForm.content.trim(),
      author: editingNotice?.author || 'Thầy Lê Công Chức',
      date: formattedDate,
      createdAt: editingNotice?.createdAt || nowIso,
      updatedAt: nowIso,
      editedAt: editingNotice ? nowIso : null,
      isPinned: Boolean(noticeForm.isPinned),
      targetClass: noticeForm.targetClass || 'ALL',
    };

    setIsSavingNotice(true);
    try {
      const saveRes = await saveNotice(noticePayload);
      if (!saveRes?.success) {
        alert(`⚠️ Không thể lưu thông báo lên máy chủ: ${saveRes?.error || 'Lỗi kết nối'}.\nVui lòng kiểm tra kết nối mạng và thử lại!`);
        return;
      }

      const savedNotice = saveRes.notice || noticePayload;
      const updatedNotices = editingNotice
        ? notices.map((n) => (n.id === editingNotice.id ? savedNotice : n))
        : [savedNotice, ...notices.filter((n) => n.id !== savedNotice.id)];

      setNotices(updatedNotices);
      setShowNoticeModal(false);
    } finally {
      setIsSavingNotice(false);
    }
  };

  const handleDeleteNotice = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa thông báo này?')) return;
    const prevNotices = notices;
    const updatedNotices = notices.filter((n) => n.id !== id);
    setNotices(updatedNotices);

    const res = await deleteNotice(id);
    if (!res?.success) {
      setNotices(prevNotices);
      alert(`Không thể xóa thông báo trên máy chủ: ${res?.error || 'Vui lòng thử lại.'}`);
    }
  };

  const studentGrade = isStudent ? (studentInfo.grade || '12') : '12';
  const currentCurriculum = CURRICULUM_MAP[studentGrade] || GRADE_12_CURRICULUM;

  // Trạng thái Avatar và Khung viền (đồng bộ với Sidebar góc trái dưới & đa thiết bị)
  const [userAvatar, setUserAvatar] = useState(() => getProfileAppearance({ isTeacher, studentId: currentStudentId }).avatar);
  const [userFrame, setUserFrame] = useState(() => getProfileAppearance({ isTeacher, studentId: currentStudentId }).frame);
  const [teacherAppearance, setTeacherAppearance] = useState(() => getProfileAppearance({ isTeacher: true }));
  const [draftAvatar, setDraftAvatar] = useState(userAvatar);
  const [draftFrame, setDraftFrame] = useState(userFrame);
  const [showAvatarModal, setShowAvatarModal] = useState(false);

  const openAvatarModal = () => {
    setDraftAvatar(userAvatar);
    setDraftFrame(userFrame);
    setShowAvatarModal(true);
  };

  useEffect(() => {
    const syncFromStorage = () => {
      const appearance = getProfileAppearance({ isTeacher, studentId: currentStudentId });
      setUserAvatar(appearance.avatar);
      setUserFrame(appearance.frame);
      setTeacherAppearance(getProfileAppearance({ isTeacher: true }));
    };

    const syncFromCloud = () => {
      syncProfileAppearance({ isTeacher, studentId: currentStudentId }).then((appearance) => {
        if (appearance) {
          setUserAvatar(appearance.avatar);
          setUserFrame(appearance.frame);
        }
      });
      syncTeacherProfileAppearance().then((tApp) => {
        if (tApp) setTeacherAppearance(tApp);
      });
    };

    syncFromStorage();
    syncFromCloud();

    const unsubAppearances = subscribeToAppearances(syncFromCloud);
    const handleFocus = createFocusVisibilityHandler(() => syncFromCloud(), 30000);

    window.addEventListener('avatar_updated', syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    return () => {
      unsubAppearances();
      window.removeEventListener('avatar_updated', syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [isTeacher, currentStudentId]);

  const saveAvatarSettings = async (avatar, frameId) => {
    setUserAvatar(avatar);
    setUserFrame(frameId);
    setShowAvatarModal(false);
    await saveProfileAppearance({ avatar, frame: frameId, isTeacher, studentId: currentStudentId });
  };

  // Tính toán % tiến độ thực tế theo từng chương an toàn
  const validCurriculum = Array.isArray(currentCurriculum) ? currentCurriculum : GRADE_12_CURRICULUM;
  
  const topicProgressList = validCurriculum.map((chap, idx) => {
    const items = chap && Array.isArray(chap.items) ? chap.items : [];
    const itemIds = items.map(i => i.id);

    // Lọc chính xác các đề thi thuộc chương này
    const chapterExams = (allExamsList || []).filter(e => 
      e && !e.isHidden && (e.chapterId === chap.chapterId || itemIds.includes(e.curriculumId) || itemIds.includes(e.id))
    );

    const totalExamsCount = chapterExams.length;

    // Đếm chính xác số đề học sinh đã làm trong chương này
    const doneExamsCount = chapterExams.filter(e => completedExamsMap[e.id]).length;

    // Tính % hoàn thành
    const percent = totalExamsCount > 0 ? Math.round((doneExamsCount / totalExamsCount) * 100) : 0;

    return {
      id: chap.chapterId || `chap-${idx}`,
      title: chap.chapterName || `Chương ${idx + 1}`,
      progress: percent,
      doneCount: doneExamsCount,
      totalCount: totalExamsCount,
      color: 'var(--primary-color)'
    };
  });

  // Tính điểm % trung bình toàn bộ chương
  const totalPercentSum = topicProgressList.reduce((acc, curr) => acc + curr.progress, 0);
  const averageProgressPercent = topicProgressList.length > 0 ? Math.round(totalPercentSum / topicProgressList.length) : 0;

  // Lấy danh sách bài tập sắp đến hạn (Due Soon) cho học sinh từ dữ liệu đã đồng bộ Supabase
  useEffect(() => {
    if (isStudent && currentStudentId && studentInfo.classId) {
      try {
        const now = new Date();
        const msIn3Days = 3 * 24 * 60 * 60 * 1000;

        const filtered = (allAssignmentsList || []).filter(asg => {
          if (asg.classId !== studentInfo.classId) return false;
          if (asg.isHidden) return false;

          const submissions = asg.submissions || {};
          const submitted = submissions[currentStudentId] || submissions[currentStudentId.replace('10T8-', 'HS')] || submissions[currentStudentId.replace('HS', '10T8-')];
          if (submitted) return false;

          if (!asg.deadline) return false;
          const deadlineDate = new Date(asg.deadline);
          const diff = deadlineDate.getTime() - now.getTime();

          return diff > 0 && diff <= msIn3Days;
        });

        const formattedTasks = filtered.map(asg => {
          const deadlineDate = new Date(asg.deadline);
          const diffHours = (deadlineDate.getTime() - now.getTime()) / (1000 * 3600);

          let deadlineText = '';
          const hours = String(deadlineDate.getHours()).padStart(2, '0');
          const mins = String(deadlineDate.getMinutes()).padStart(2, '0');
          if (diffHours <= 24) deadlineText = `Hôm nay, ${hours}:${mins}`;
          else if (diffHours <= 48) deadlineText = `Ngày mai, ${hours}:${mins}`;
          else deadlineText = `${deadlineDate.toLocaleDateString('vi-VN')} ${hours}:${mins}`;

          return {
            id: asg.id,
            title: asg.title,
            subject: asg.className || 'Bài tập',
            deadline: deadlineText,
            isUrgent: diffHours <= 24,
            questions: asg.questionsCount || 0,
            link: '/assignments'
          };
        });

        formattedTasks.sort((a, b) => (a.isUrgent === b.isUrgent ? 0 : a.isUrgent ? -1 : 1));
        setDueTasks(formattedTasks);
      } catch (e) {
        console.error(e);
      }
    } else {
      setDueTasks([]);
    }
  }, [isStudent, currentStudentId, studentInfo.classId, allAssignmentsList]);

  const [inProgressExam, setInProgressExam] = useState(null);
  const [suggestedExams, setSuggestedExams] = useState([]);

  useEffect(() => {
    if (isStudent && currentStudentId) {
      // 1. Kiểm tra đề đang làm dở
      const unfinishedRaw = localStorage.getItem('edumanager_unfinished_exams');
      if (unfinishedRaw) {
        try {
          const unfinishedMap = JSON.parse(unfinishedRaw);
          const myUnfinished = unfinishedMap[currentStudentId];
          if (myUnfinished) {
            setInProgressExam(myUnfinished);
          } else {
            setInProgressExam(null);
          }
        } catch (e) {
          console.error(e);
        }
      } else {
        setInProgressExam(null);
      }

      // 2. Lấy đề gợi ý (chỉ thuộc khối của học sinh)
      const allExamsRaw = localStorage.getItem('edumanager_exams_data_v7');
      const completedExamsRaw = localStorage.getItem('edumanager_completed_exams');
      if (allExamsRaw) {
        try {
          const allExams = JSON.parse(allExamsRaw);
          const completedMap = completedExamsRaw ? JSON.parse(completedExamsRaw)[currentStudentId] || {} : {};
          
          // Tạo tập hợp ID chương trình học hiện hành
          const currentCurriculumIds = new Set();
          validCurriculum.forEach(chap => {
            if (chap.chapterId) currentCurriculumIds.add(chap.chapterId);
            if (chap.items) {
              chap.items.forEach(i => currentCurriculumIds.add(i.id));
            }
          });

          const notCompleted = allExams.filter(ex => {
            if (completedMap[ex.id] || ex.isHidden || !ex.questions || ex.questions.length === 0) return false;
            // Chỉ lấy những đề thuộc khối hiện hành
            return currentCurriculumIds.has(ex.chapterId) || currentCurriculumIds.has(ex.curriculumId) || currentCurriculumIds.has(ex.id);
          });
          
          setSuggestedExams(notCompleted.sort(() => 0.5 - Math.random()).slice(0, 2));
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, [isStudent, currentStudentId, validCurriculum]);

  const formatTimeMinutes = (seconds) => {
    const m = Math.floor(seconds / 60);
    return `${m} phút`;
  };

  // Biến thiên điểm số qua các lần thi thử gần nhất (Biểu đồ đường)
  const actualScoreHistory = Object.values(completedExamsMap || {})
    .flat()
    .filter(record => record.completedAt !== undefined && record.score !== undefined)
    .sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt))
    .slice(-10) // Lấy tối đa 10 lần gần nhất
    .map((record, index) => ({
      test: `Lần ${index + 1}`,
      score: record.score
    }));

  const scoreHistory = actualScoreHistory;

  let trendText = '';
  let trendColor = 'var(--text-secondary)';
  if (scoreHistory.length >= 2) {
    const firstScore = scoreHistory[0].score;
    const lastScore = scoreHistory[scoreHistory.length - 1].score;
    const diff = (lastScore - firstScore).toFixed(1);
    if (diff > 0) {
      trendText = `Tăng +${diff}đ`;
      trendColor = 'var(--secondary-color)';
    } else if (diff < 0) {
      trendText = `Giảm ${diff}đ`;
      trendColor = 'var(--danger-color)';
    } else {
      trendText = 'Ổn định';
      trendColor = 'var(--text-secondary)';
    }
  }

  // Đánh giá năng lực theo phân môn (Phân tích mạng nhện / Năng lực)
  const getBranchFromChapterName = (chapterName) => {
    const name = (chapterName || '').toUpperCase();
    if (name.includes('XÁC SUẤT') || name.includes('XAC SUAT') || name.includes('SỐ LIỆU') || name.includes('SO LIEU') || name.includes('TỔ HỢP') || name.includes('TO HOP') || name.includes('THỐNG KÊ') || name.includes('THONG KE')) {
      return 'Xác suất & Thống kê';
    }
    if (name.includes('HÌNH HỌC') || name.includes('HINH HOC') || name.includes('VECTƠ') || name.includes('VECTO') || name.includes('TOẠ ĐỘ') || name.includes('TOA DO') || name.includes('KHÔNG GIAN') || name.includes('KHONG GIAN') || name.includes('HỆ THỨC LƯỢNG') || name.includes('TAM GIÁC') || name.includes('MẶT PHẲNG') || name.includes('SONG SONG') || name.includes('VUÔNG GÓC')) {
      return 'Hình học';
    }
    return 'Đại số & Giải tích';
  };

  const branchStats = {
    'Đại số & Giải tích': { totalScore: 0, count: 0 },
    'Hình học': { totalScore: 0, count: 0 },
    'Xác suất & Thống kê': { totalScore: 0, count: 0 }
  };

  // Tạo tập hợp ID chương trình học hiện hành (để lọc Đánh giá năng lực theo phân môn)
  const branchCurriculumIds = new Set();
  validCurriculum.forEach(chap => {
    if (chap.chapterId) branchCurriculumIds.add(chap.chapterId);
    if (chap.items) {
      chap.items.forEach(i => branchCurriculumIds.add(i.id));
    }
  });

  Object.values(completedExamsMap || {}).forEach(examRecord => {
    const examDetail = (allExamsList || []).find(e => e.id === examRecord.examId);
    if (examDetail && examDetail.chapterName) {
      // KIỂM TRA: Đề thi này có thuộc chương trình học hiện hành của học sinh không?
      const isBelongToCurrentGrade = branchCurriculumIds.has(examDetail.chapterId) 
                                     || branchCurriculumIds.has(examDetail.curriculumId) 
                                     || branchCurriculumIds.has(examDetail.id);
                                     
      if (isBelongToCurrentGrade) {
        const branchName = getBranchFromChapterName(examDetail.chapterName);
        if (branchStats[branchName]) {
          branchStats[branchName].totalScore += (examRecord.score || 0);
          branchStats[branchName].count += 1;
        }
      }
    }
  });

  const branchStrengths = Object.keys(branchStats).map(branch => {
    const stat = branchStats[branch];
    const avgScore = stat.count > 0 ? (stat.totalScore / stat.count).toFixed(1) : '0.0';
    const numScore = parseFloat(avgScore);
    
    let status = 'neutral';
    if (numScore >= 8.0) status = 'strong';
    else if (numScore < 6.5 && stat.count > 0) status = 'weak';

    let dynamicDesc = '';
    if (stat.count === 0) dynamicDesc = 'Chưa có dữ liệu làm bài';
    else if (numScore >= 8.0) dynamicDesc = 'Nắm chắc kiến thức, xử lý nhanh';
    else if (numScore >= 6.5) dynamicDesc = 'Kiến thức khá, cần luyện thêm tốc độ';
    else dynamicDesc = 'Cần ôn lại lý thuyết và bổ sung kỹ năng giải';

    return {
      branch,
      score: stat.count > 0 ? numScore : '-',
      status,
      desc: dynamicDesc
    };
  });

  // Lọc và sắp xếp thông báo hiển thị cho học sinh và giáo viên
  const displayedNotices = (isTeacher
    ? notices
    : notices.filter(n => {
        const target = (n.targetClass || 'ALL').trim();
        if (!target || target.toUpperCase() === 'ALL') return true;
        const gradeMatch = target.match(/^(?:kh[oôố]i|grade)[-\s]*(\d{2})$/i);
        if (gradeMatch) {
          return Boolean(studentInfo.grade) && gradeMatch[1] === String(studentInfo.grade);
        }
        if (studentInfo.classId && target === String(studentInfo.classId)) return true;
        if (studentInfo.className && target.toLowerCase() === String(studentInfo.className).trim().toLowerCase()) {
          return true;
        }
        return false;
      })
  ).slice().sort((a, b) => {
    const pinDiff = (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0);
    if (pinDiff !== 0) return pinDiff;
    return getNoticeTimestampMs(b) - getNoticeTimestampMs(a);
  });

  // --- TEACHER SPECIFIC DATA ---
  const teacherStats = {
    totalClasses: classList.length,
    totalStudents: classList.reduce((sum, cls) => sum + (cls.students?.length || 0), 0),
    totalExams: (allExamsList || []).filter(e => !e.isHidden).length,
    recentAssignments: [],
    needsAttention: [],
    classAverages: []
  };

  if (isTeacher) {
    try {
      const allAssignments = (allAssignmentsList || []).filter(a => !a.isHidden);
      if (allAssignments.length > 0) {
        const sorted = [...allAssignments].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        
        teacherStats.recentAssignments = sorted.slice(0, 3).map(asg => {
          const cls = classList.find(c => c.id === asg.classId);
          const totalStudents = cls?.students?.length || 1;
          const submissionsCount = Object.keys(asg.submissions || {}).length;
          return {
            ...asg,
            className: cls?.name || 'Không rõ',
            submitted: submissionsCount,
            total: totalStudents,
            percent: Math.min(100, Math.round((submissionsCount / totalStudents) * 100))
          };
        });

        const now = new Date();
        allAssignments.forEach(asg => {
          if (!asg.deadline) return;
          const deadlineDate = new Date(asg.deadline);
          if (now > deadlineDate) {
            const cls = classList.find(c => c.id === asg.classId);
            if (cls && cls.students) {
              cls.students.forEach(st => {
                const sub1 = (asg.submissions || {})[st.id];
                const sub2 = (asg.submissions || {})[st.id.replace('10T8-', 'HS')];
                const sub3 = (asg.submissions || {})[st.id.replace('HS', '10T8-')];
                if (!sub1 && !sub2 && !sub3) {
                  const diffDays = (now - deadlineDate) / (1000 * 3600 * 24);
                  if (diffDays <= 7) {
                    teacherStats.needsAttention.push({
                      studentId: st.id,
                      studentName: st.name,
                      className: cls.name,
                      reason: `Chưa nộp bài: ${asg.title}`,
                      type: 'warning'
                    });
                  }
                }
              });
            }
          }
        });
      }

      const completedExamsRaw = localStorage.getItem('edumanager_completed_exams');
      if (completedExamsRaw) {
        const completedMap = JSON.parse(completedExamsRaw);
        classList.forEach(cls => {
          if (!cls.students || cls.students.length === 0) return;
          let totalScore = 0;
          let count = 0;
          cls.students.forEach(st => {
            const studentExams = completedMap[st.id] || {};
            Object.values(studentExams).forEach(record => {
              if (record.score !== undefined) {
                totalScore += record.score;
                count++;
                
                const completedDate = new Date(record.completedAt);
                const diffDays = (new Date() - completedDate) / (1000 * 3600 * 24);
                if (diffDays <= 7 && record.score < 5.0) {
                  teacherStats.needsAttention.push({
                    studentId: st.id,
                    studentName: st.name,
                    className: cls.name,
                    reason: `Điểm kém (${record.score}đ) đợt thi gần nhất`,
                    type: 'danger'
                  });
                }
              }
            });
          });
          
          if (count > 0) {
            teacherStats.classAverages.push({
              className: cls.name,
              avg: parseFloat((totalScore / count).toFixed(1))
            });
          }
        });
      }
      
      const uniqueAttention = [];
      const seenStudents = new Set();
      teacherStats.needsAttention.forEach(item => {
        if (!seenStudents.has(item.studentId)) {
          seenStudents.add(item.studentId);
          uniqueAttention.push(item);
        }
      });
      teacherStats.needsAttention = uniqueAttention.slice(0, 5);

    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div className="dashboard">
      {/* Profile Header Banner */}
      <div className="dashboard-profile-banner">
        <div className="dashboard-profile-main">
          <div
            className="dashboard-profile-avatar-wrap"
            style={{
              ...FRAME_OPTIONS.find(f => f.id === userFrame)?.style,
              border: userFrame === 'default' ? '2px solid var(--border-strong, var(--border-color))' : FRAME_OPTIONS.find(f => f.id === userFrame)?.style.border
            }}
            onClick={openAvatarModal}
          >
            <img
              src={userAvatar}
              alt="Avatar"
              className="dashboard-profile-avatar"
              style={{ borderRadius: userFrame === 'rainbow' ? '14px' : '12px' }}
            />
            {userFrame === 'gold' && (
              <div className="dashboard-profile-award">
                <Award size={12} color="white" />
              </div>
            )}
          </div>

          <div>
            <h1 className="dashboard-profile-name">
              {isTeacher ? 'Thầy Công Chức' : (studentInfo.name || 'Học sinh')}
            </h1>
            <div className="dashboard-profile-meta">
              {isTeacher ? (
                <>
                  <span className="dashboard-meta-chip">Quản trị viên</span>
                  <span className="dashboard-meta-chip">Giáo viên Toán</span>
                </>
              ) : (
                <>
                  <span className="dashboard-meta-chip">Lớp {studentInfo.grade || '12'}</span>
                  <span
                    className="dashboard-meta-chip"
                    style={{ color: calculateRank(gamificationData.xp).currentRank.color }}
                  >
                    {calculateRank(gamificationData.xp).currentRank.name}
                  </span>
                  <span className="dashboard-meta-chip">
                    Mã HS: {currentStudentId.replace(new RegExp(`^${studentInfo.classId}_`), '')}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="dashboard-customize-btn"
          onClick={openAvatarModal}
        >
          <SlidersHorizontal size={14} strokeWidth={1.6} />
          <span>Tùy chỉnh hồ sơ</span>
        </button>
      </div>

      {/* Gamification Bar (Chỉ Học Sinh) */}
      {isStudent && (
        <div className="dashboard-stats-row">
          <div className="dashboard-stat-card">
            <div className="dashboard-icon-box">
              <Award size={18} strokeWidth={1.6} />
            </div>
            <div>
              <div className="dashboard-stat-label">Tổng điểm (XP)</div>
              <div className="dashboard-stat-value" style={{ color: 'var(--primary-color)' }}>{gamificationData.xp}</div>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <div style={{ position: 'relative', width: '40px', height: '40px', flexShrink: 0 }}>
              <svg width="40" height="40" viewBox="0 0 40 40" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="20" cy="20" r="16" fill="none" stroke="var(--border-color)" strokeWidth="3.5" />
                <circle
                  cx="20" cy="20" r="16" fill="none" stroke="var(--danger-color)" strokeWidth="3.5"
                  strokeDasharray={2 * Math.PI * 16}
                  strokeDashoffset={2 * Math.PI * 16 * (1 - Math.min(gamificationData.streak || 0, 365) / 365)}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--danger-color)' }}>
                <Flame size={16} strokeWidth={1.6} />
              </div>
            </div>
            <div>
              <div className="dashboard-stat-label">Chuỗi ngày</div>
              <div className="dashboard-stat-value">
                {gamificationData.streak} <span className="dashboard-stat-unit">ngày</span>
              </div>
            </div>
          </div>

          <div className="dashboard-stat-card is-wide">
            <div className="dashboard-icon-box">
              <Medal size={18} strokeWidth={1.6} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="dashboard-stat-label" style={{ marginBottom: '6px' }}>Huy hiệu đã mở khóa</div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                {userBadges && userBadges.length > 0 ? (
                  userBadges.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className="dashboard-badge-item"
                      onClick={() => setSelectedBadge(b)}
                      title={`${b.name} (${b.unlocked ? 'Đã sở hữu' : `Tiến độ: ${b.progress}/${b.maxProgress}`})`}
                      style={{
                        width: '36px',
                        height: '36px',
                        backgroundColor: 'var(--bg-color)',
                        border: '1px solid var(--border-color)',
                        padding: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '18px',
                          lineHeight: 1,
                          filter: b.unlocked ? 'none' : 'grayscale(60%) opacity(0.7)'
                        }}
                      >
                        {b.icon}
                      </span>
                    </button>
                  ))
                ) : (
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Chưa có huy hiệu nào</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Row 1: Tổng quan tiến độ, Mục tiêu cá nhân & Bảng tin thông báo */}
      {!isTeacher && (
        <>
          <div
            className="card"
            style={{
              marginBottom: '1rem',
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  backgroundColor: 'var(--sub-heading-bg)',
                  color: 'var(--primary-color)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Swords size={19} strokeWidth={1.7} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '15px', color: 'var(--text-primary)' }}>
                  Math Arena · Luyện phản xạ nhanh 3 phút
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Điền khuyết công thức, quẹt Đúng/Sai & săn lỗi sai tích XP thẳng vào Rank Cú.
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate(`/arena?grade=${encodeURIComponent(studentInfo.grade || '12')}`)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Play size={15} />
              <span>Vào đấu trường</span>
            </button>
          </div>

          <DailyReview studentId={currentStudentId} studentGrade={studentInfo.grade} />
          
          <div className="dashboard-grid">
            {/* CỘT TRÁI */}
            <div className="flex flex-col gap-4">
        {/* 1. Tiến độ học theo chuyên đề */}
        <div className="card">
          <div className="card-title-bar">
            <h3>
              <Layers size={17} strokeWidth={1.6} color="var(--text-secondary)" />
              Tiến độ theo chuyên đề
            </h3>
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--primary-color)', fontVariantNumeric: 'tabular-nums' }}>
              Trung bình: {averageProgressPercent}%
            </span>
          </div>

          <div className="topic-progress-list" style={{ maxHeight: '280px', overflowY: 'auto', paddingRight: '4px' }}>
            {topicProgressList.map(topic => (
              <div key={topic.id} className="topic-item">
                <div className="topic-meta">
                  <span style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>
                    {topic.title}
                  </span>
                  <div className="flex items-center gap-2">
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      ({topic.doneCount}/{topic.totalCount} đề)
                    </span>
                    <span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
                      {topic.progress}%
                    </span>
                  </div>
                </div>
                <div className="progress-track">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${topic.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        
          {/* Bài tập sắp đến hạn */}
          <div className="card">
            <div className="card-title-bar">
              <h3>
                <Clock size={17} strokeWidth={1.6} color="var(--text-secondary)" />
                Bài tập sắp đến hạn
              </h3>
              <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => navigate('/exams')}>
                Xem tất cả
              </button>
            </div>

            <div className="task-list">
              {dueTasks.length === 0 && (
                <div style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                  Không có bài tập nào sắp đến hạn nộp.
                </div>
              )}
              {dueTasks.map(t => (
                <div key={t.id} className="task-card">
                  <div className="task-left">
                    <div 
                      className={`task-icon-circle ${t.isUrgent ? 'is-urgent' : ''}`}
                    >
                      <BookOpen size={17} strokeWidth={1.6} />
                    </div>
                    <div className="task-details">
                      <h4>{t.title}</h4>
                      <div className="task-meta">
                        <span>{t.subject}</span>
                        <span>•</span>
                        <span className={t.isUrgent ? 'due-urgent' : ''}>Hạn: {t.deadline}</span>
                        <span>•</span>
                        <span>{t.questions} câu</span>
                      </div>
                    </div>
                  </div>

                  <button 
                    className={`btn ${t.isUrgent ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ padding: '6px 12px', fontSize: '13px', whiteSpace: 'nowrap' }}
                    onClick={() => navigate(t.link)}
                  >
                    <span>Làm bài</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Tiếp Tục Làm Bài & Đề thi gợi ý */}
          <div className="card">
            <div className="card-title-bar">
              <h3>
                <GraduationCap size={17} strokeWidth={1.6} color="var(--text-secondary)" />
                Tiến độ &amp; gợi ý luyện đề
              </h3>
            </div>

            {/* Bài đang làm dở (In Progress) */}
            {inProgressExam && (
              <div className="in-progress-exam-box">
                <div>
                  <div className="flex items-center gap-2" style={{ marginBottom: '4px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600, backgroundColor: 'var(--btn-primary-bg, #9d5c63)', color: 'var(--btn-primary-text, #ffffff)', padding: '2px 8px', borderRadius: '6px' }}>
                      Đang làm dở
                    </span>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {inProgressExam.examTitle}
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                    Đã làm <strong>{inProgressExam.answeredCount}/{inProgressExam.totalCount} câu</strong> • Còn lại: <strong>{formatTimeMinutes(inProgressExam.timeLeft)}</strong>
                  </div>
                </div>

                <button 
                  className="btn btn-primary" 
                  style={{ padding: '6px 14px', fontSize: '13px' }}
                  onClick={() => navigate('/exams', { state: { resumeExamId: inProgressExam.examId } })}
                >
                  <Play size={14} />
                  <span>Tiếp tục làm</span>
                </button>
              </div>
            )}

            {/* Các đề thi gợi ý */}
            <div>
              {suggestedExams.map(ex => (
                <div key={ex.id} className="upcoming-exam-item">
                  <div>
                    <div className="flex items-center gap-2" style={{ marginBottom: '4px' }}>
                      <span className="exam-status-tag ongoing">
                        Gợi ý
                      </span>
                      <strong style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{ex.title}</strong>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                      Thời gian: {ex.duration} phút • {ex.questions?.length || 0} câu
                    </div>
                  </div>

                  <button 
                    className="btn btn-secondary" 
                    style={{ padding: '6px 12px', fontSize: '13px' }}
                    onClick={() => navigate('/exams')}
                  >
                    Vào phòng thi
                  </button>
                </div>
              ))}
              
              {suggestedExams.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '16px', fontSize: '13px' }}>
                  Hiện chưa có đề thi gợi ý hoặc bạn đã hoàn thành tất cả.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CỘT PHẢI */}
            <div className="flex flex-col gap-4">
              {/* Phân tích năng lực */}
        <div className="card">
          <div className="card-title-bar">
            <h3>
              <Target size={17} strokeWidth={1.6} color="var(--text-secondary)" />
              Phân tích năng lực
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>Dựa trên kết quả bài tập</span>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {analyticsStats && (analyticsStats.bySubject['D'] || analyticsStats.bySubject['H']) ? (
              <>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  {['D', 'H'].map(code => {
                    const subj = analyticsStats.bySubject[code];
                    if (!subj) return null;
                    const accuracy = subj.total > 0 ? Math.round((subj.correct / subj.total) * 100) : 0;
                    return (
                      <div key={code} style={{ flex: 1, minWidth: '120px', backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)', padding: '14px', borderRadius: '8px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                        <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)' }}>{subj.name}</div>
                        <div style={{ fontSize: '24px', fontWeight: 600, color: 'var(--primary-color)', marginTop: '4px' }}>{accuracy}%</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Đúng {subj.correct}/{subj.total}</div>
                      </div>
                    );
                  })}
                </div>
                
                {weakTopics && weakTopics.length > 0 && (
                  <div>
                    <h4 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-primary)' }}>Chuyên đề cần ôn tập thêm</h4>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {weakTopics.map(topic => (
                        <li key={topic.topicId} style={{ backgroundColor: 'rgba(220, 38, 38, 0.08)', border: '1px solid rgba(220, 38, 38, 0.22)', color: 'var(--danger-color)', padding: '8px 12px', borderRadius: '8px', fontSize: '13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontVariantNumeric: 'tabular-nums' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <AlertCircle size={14} />
                            <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{topic.label}</span>
                          </div>
                          <span style={{ fontWeight: 600 }}>{Math.round(topic.accuracy * 100)}%</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                Chưa đủ dữ liệu bài tập có gắn thẻ ID để phân tích.
              </div>
            )}
          </div>
        </div>


        {/* 3. Bảng tin (Notice Board) */}
        <div className="card">
          <div className="card-title-bar">
            <h3>
              {!isTeacher ? (
                <img
                  src={teacherAppearance?.avatar || DEFAULT_AVATAR}
                  alt="GV"
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    background: 'white',
                    ...getFrameStyle(teacherAppearance?.frame),
                  }}
                />
              ) : (
                <Bell size={17} strokeWidth={1.6} color="var(--text-secondary)" />
              )}
              Bảng tin {isTeacher ? 'lớp học' : 'giáo viên'}
            </h3>
            <div className="flex items-center gap-2">
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>{displayedNotices.length} tin</span>
              {isTeacher && (
                <button 
                  className="btn btn-primary" 
                  style={{ padding: '4px 10px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                  onClick={() => handleOpenNoticeModal()}
                >
                  <Plus size={14} /> Thêm tin
                </button>
              )}
            </div>
          </div>

          <div className="notice-list" style={{ maxHeight: '280px', overflowY: 'auto', paddingRight: '4px' }}>
            {displayedNotices.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                Chưa có thông báo nào.
              </div>
            ) : (
              displayedNotices.map(n => (
                <div key={n.id} className={`notice-item ${n.isPinned ? 'pinned' : ''}`} style={{ position: 'relative' }}>
                  <div className="notice-title-row">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="notice-title">{n.title}</span>
                      {n.targetClass && n.targetClass !== 'ALL' && (
                        <span style={{ 
                          fontSize: '11px', 
                          fontWeight: 500, 
                          backgroundColor: 'var(--sub-heading-bg)', 
                          color: 'var(--sub-heading-color)', 
                          padding: '2px 6px', 
                          borderRadius: '6px' 
                        }}>
                          {n.targetClass}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2" style={{ marginLeft: 'auto', flexShrink: 0 }}>
                      <span className="notice-time">{formatRealtimeNoticeDate(n, nowTick)}</span>
                      {isTeacher && (
                        <div className="flex items-center gap-1.5" style={{ marginLeft: '4px' }}>
                          <button 
                            onClick={() => handleOpenNoticeModal(n)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-color)', padding: '2px' }}
                            title="Sửa"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button 
                            onClick={() => handleDeleteNotice(n.id)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger-color)', padding: '2px' }}
                            title="Xóa"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <p style={{ margin: '4px 0 0 0', color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>
                    {n.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      
              {/* Cột Phải: Phân tích phong độ Analytics (Biểu đồ đường & Đánh giá năng lực) */}
          {/* Biểu đồ đường thể hiện phong độ thi thử */}
          <div className="card">
            <div className="card-title-bar">
              <h3>
                <TrendingUp size={17} strokeWidth={1.6} color="var(--text-secondary)" />
                Biến thiên phong độ thi thử
              </h3>
              {trendText && (
                <span style={{ fontSize: '12px', fontWeight: 500, color: trendColor, fontVariantNumeric: 'tabular-nums' }}>{trendText}</span>
              )}
            </div>

            <div className="chart-container-custom" style={{ width: '100%', height: 250 }}>
              {scoreHistory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={scoreHistory} margin={{ top: 12, right: 16, left: -20, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                    <XAxis dataKey="test" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} dy={8} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} domain={[0, 10]} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)', backgroundColor: 'var(--surface-color)', color: 'var(--text-primary)' }}
                      labelStyle={{ fontWeight: 600, color: 'var(--text-primary)' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="score" 
                      name="Điểm số"
                      stroke="var(--primary-color)" 
                      strokeWidth={2.5} 
                      activeDot={{ r: 5, fill: 'var(--primary-color)', stroke: 'var(--surface-color)', strokeWidth: 2 }}
                      dot={{ r: 3.5, fill: 'var(--surface-color)', stroke: 'var(--primary-color)', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-secondary)', fontSize: '13px' }}>
                  Chưa có dữ liệu thi thử. Hãy làm bài để theo dõi biến thiên điểm số.
                </div>
              )}
            </div>
          </div>

          {/* Đánh giá năng lực theo phân môn (Radar / Strength Matrix) */}
          <div className="card">
            <div className="card-title-bar">
              <h3>
                <Compass size={17} strokeWidth={1.6} color="var(--text-secondary)" />
                Đánh giá năng lực theo phân môn
              </h3>
            </div>

            <div className="radar-grid" style={{ width: '100%', height: 260, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={branchStrengths}>
                  <PolarGrid stroke="var(--border-color)" />
                  <PolarAngleAxis dataKey="branch" tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 500 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 10]} tick={{ fill: 'var(--text-muted, var(--text-secondary))', fontSize: 10 }} />
                  <Radar 
                    name="Điểm TB" 
                    dataKey="score" 
                    stroke="var(--primary-color)" 
                    fill="var(--primary-color)" 
                    fillOpacity={0.2} 
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--surface-color)', color: 'var(--text-primary)' }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            
            <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {branchStrengths.map((b, idx) => (
                <div key={idx} className="radar-sub-item">
                  <div className="radar-header">
                    <span>{b.branch}</span>
                    <span className={`radar-tag ${b.status}`}>
                      {b.score} / 10
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {b.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        </div>
        </>
      )}

      {/* TEACHER DASHBOARD */}
      {isTeacher && (
        <>
          {/* 4 Thẻ KPI */}
          <div className="dashboard-stats-row">
            <div className="dashboard-stat-card">
              <div className="dashboard-icon-box">
                <Layers size={18} strokeWidth={1.6} />
              </div>
              <div>
                <div className="dashboard-stat-label">Tổng số lớp</div>
                <div className="dashboard-stat-value">{teacherStats.totalClasses}</div>
              </div>
            </div>
            <div className="dashboard-stat-card">
              <div className="dashboard-icon-box">
                <Users size={18} strokeWidth={1.6} />
              </div>
              <div>
                <div className="dashboard-stat-label">Tổng sĩ số</div>
                <div className="dashboard-stat-value">{teacherStats.totalStudents}</div>
              </div>
            </div>
            <div className="dashboard-stat-card">
              <div className="dashboard-icon-box">
                <BookOpen size={18} strokeWidth={1.6} />
              </div>
              <div>
                <div className="dashboard-stat-label">Tổng đề thi</div>
                <div className="dashboard-stat-value">{teacherStats.totalExams}</div>
              </div>
            </div>
            <div className="dashboard-stat-card">
              <div className="dashboard-icon-box">
                <Target size={18} strokeWidth={1.6} />
              </div>
              <div>
                <div className="dashboard-stat-label">Điểm TB các lớp</div>
                <div className="dashboard-stat-value">
                  {teacherStats.classAverages.length > 0 
                    ? (teacherStats.classAverages.reduce((a,b) => a + b.avg, 0) / teacherStats.classAverages.length).toFixed(1)
                    : '-'}
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-grid">
            {/* CỘT TRÁI */}
            <div className="flex flex-col gap-4">
              {/* Học sinh cần chú ý */}
            <div className="card">
              <div className="card-title-bar">
                <h3>
                  <AlertCircle size={17} strokeWidth={1.6} color="var(--text-secondary)" />
                  Học sinh cần chú ý
                </h3>
                <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--danger-color)', fontVariantNumeric: 'tabular-nums' }}>
                  {teacherStats.needsAttention.length} cảnh báo
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '4px', maxHeight: '280px', overflowY: 'auto' }}>
                {teacherStats.needsAttention.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '24px 16px', fontSize: '13px' }}>
                    Tất cả học sinh đều đang hoàn thành tốt nhiệm vụ.
                  </div>
                ) : (
                  teacherStats.needsAttention.map((student, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: student.type === 'danger' ? 'rgba(220, 38, 38, 0.08)' : 'rgba(217, 119, 6, 0.08)', border: `1px solid ${student.type === 'danger' ? 'rgba(220, 38, 38, 0.2)' : 'rgba(217, 119, 6, 0.2)'}`, borderRadius: '8px' }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: student.type === 'danger' ? 'var(--danger-color)' : 'var(--warning-color, #b45309)' }}>
                          {student.studentName} <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--text-secondary)' }}>({student.className})</span>
                        </div>
                        <div style={{ fontSize: '12px', color: student.type === 'danger' ? 'var(--danger-color)' : 'var(--warning-color, #b45309)', marginTop: '2px' }}>
                          {student.reason}
                        </div>
                      </div>
                      <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '12px', backgroundColor: student.type === 'danger' ? '#dc2626' : '#b45309', color: 'white', border: 'none' }} onClick={() => navigate('/classes')}>
                        Xem lớp
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

                        {/* Bài tập / Đề thi mới giao */}
            <div className="card flex flex-col gap-4">
              <div className="card-title-bar">
                <h3>
                  <CheckCircle2 size={17} strokeWidth={1.6} color="var(--text-secondary)" />
                  Tiến độ nộp bài tập gần đây
                </h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {teacherStats.recentAssignments.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px', padding: '16px' }}>
                    Chưa có bài tập nào được giao gần đây.
                  </div>
                ) : (
                  teacherStats.recentAssignments.map(asg => (
                    <div key={asg.id} style={{ background: 'var(--bg-color)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <div>
                          <strong style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{asg.title}</strong>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                            Lớp: <span style={{ fontWeight: 500, color: 'var(--primary-color)' }}>{asg.className}</span> • {asg.questionsCount || 0} câu
                          </div>
                        </div>
                        <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={() => navigate('/assignments')}>Chi tiết</button>
                      </div>
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Tiến độ nộp bài</span>
                        <span style={{ color: asg.percent >= 80 ? 'var(--secondary-color)' : asg.percent >= 50 ? 'var(--warning-color, #b45309)' : 'var(--danger-color)' }}>
                          {asg.submitted} / {asg.total} ({asg.percent}%)
                        </span>
                      </div>
                      <div style={{ height: '6px', backgroundColor: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${asg.percent}%`, backgroundColor: asg.percent >= 80 ? 'var(--secondary-color)' : asg.percent >= 50 ? 'var(--warning-color, #b45309)' : 'var(--danger-color)', borderRadius: '4px', transition: 'width 0.4s cubic-bezier(0.22, 1, 0.36, 1)' }}></div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            </div>
            {/* CỘT PHẢI */}
            <div className="flex flex-col gap-4">
              {/* Bảng Tin (Dành cho Giáo viên) */}
            <div className="card">
              <div className="card-title-bar">
                <h3>
                  <Bell size={17} strokeWidth={1.6} color="var(--text-secondary)" />
                  Quản lý bảng tin lớp
                </h3>
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>{displayedNotices.length} tin</span>
                  <button 
                    className="btn btn-primary" 
                    style={{ padding: '4px 10px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                    onClick={() => handleOpenNoticeModal()}
                  >
                    <Plus size={14} /> Thêm tin
                  </button>
                </div>
              </div>
              <div className="notice-list" style={{ maxHeight: '280px', overflowY: 'auto', paddingRight: '4px' }}>
                {displayedNotices.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    Chưa có thông báo nào.
                  </div>
                ) : (
                  displayedNotices.map(n => (
                    <div key={n.id} className={`notice-item ${n.isPinned ? 'pinned' : ''}`} style={{ position: 'relative' }}>
                      <div className="notice-title-row">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="notice-title">{n.title}</span>
                          {n.targetClass && n.targetClass !== 'ALL' && (
                            <span style={{ fontSize: '11px', fontWeight: 500, backgroundColor: 'var(--sub-heading-bg)', color: 'var(--sub-heading-color)', padding: '2px 6px', borderRadius: '6px' }}>
                              {n.targetClass}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2" style={{ marginLeft: 'auto', flexShrink: 0 }}>
                          <span className="notice-time">{formatRealtimeNoticeDate(n, nowTick)}</span>
                          <div className="flex items-center gap-1.5" style={{ marginLeft: '4px' }}>
                            <button 
                              onClick={() => handleOpenNoticeModal(n)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-color)', padding: '2px' }}
                              title="Sửa"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button 
                              onClick={() => handleDeleteNotice(n.id)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger-color)', padding: '2px' }}
                              title="Xóa"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                      <p style={{ margin: '4px 0 0 0', color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>
                        {n.content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          
              {/* Phân tích chất lượng các lớp */}
            <div className="card flex flex-col gap-4">
              <div className="card-title-bar">
                <h3>
                  <BarChart2 size={17} strokeWidth={1.6} color="var(--text-secondary)" />
                  Điểm trung bình các lớp
                </h3>
              </div>
              <div className="chart-container-custom" style={{ width: '100%', height: 250, padding: '16px 4px' }}>
                {teacherStats.classAverages.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={teacherStats.classAverages} margin={{ top: 12, right: 24, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                      <XAxis dataKey="className" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} dy={8} />
                      <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} domain={[0, 10]} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)', backgroundColor: 'var(--surface-color)', color: 'var(--text-primary)' }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="avg" 
                        name="Điểm TB"
                        stroke="var(--primary-color)" 
                        strokeWidth={2.5} 
                        dot={{ r: 4.5, fill: 'var(--surface-color)', stroke: 'var(--primary-color)', strokeWidth: 2 }}
                        activeDot={{ r: 6, fill: 'var(--primary-color)', stroke: 'var(--surface-color)', strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    Chưa có đủ dữ liệu điểm số từ các lớp.
                  </div>
                )}
              </div>
            </div>
          </div>
          </div>
        </>
      )}

      {/* Row 3: Menu Truy Cập Nhanh (Quick Navigation) */}
      <div className="card">
        <div className="card-title-bar">
          <h3>
            <BarChart2 size={17} strokeWidth={1.6} color="var(--text-secondary)" />
            Truy cập nhanh
          </h3>
        </div>

        <div className="quick-tiles-grid">
          <div className="quick-tile" onClick={() => navigate('/exams')}>
            <div className="tile-icon">
              <GraduationCap size={18} strokeWidth={1.6} />
            </div>
            <strong style={{ fontSize: '14px', fontWeight: 600 }}>Luyện thi thử</strong>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
              {teacherStats.totalExams > 0 ? `${teacherStats.totalExams} đề thi có lời giải` : 'Đề thi theo chuyên đề'}
            </span>
          </div>

          <div className="quick-tile" onClick={() => navigate('/documents')}>
            <div className="tile-icon">
              <FileText size={18} strokeWidth={1.6} />
            </div>
            <strong style={{ fontSize: '14px', fontWeight: 600 }}>Kho tài liệu</strong>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Lý thuyết &amp; công thức</span>
          </div>

          <div className="quick-tile" onClick={() => navigate('/classes')}>
            <div className="tile-icon">
              <BookOpen size={18} strokeWidth={1.6} />
            </div>
            <strong style={{ fontSize: '14px', fontWeight: 600 }}>Lớp học của tôi</strong>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Bảng điểm &amp; bạn cùng lớp</span>
          </div>

          <div className="quick-tile" onClick={() => navigate('/leaderboard')}>
            <div className="tile-icon">
              <Award size={18} strokeWidth={1.6} />
            </div>
            <strong style={{ fontSize: '14px', fontWeight: 600 }}>Bảng xếp hạng</strong>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Top thi đua tuần &amp; tháng</span>
          </div>
        </div>
      </div>

      {/* Notice Management Modal */}
      <AnimatedPopup
        isOpen={Boolean(showNoticeModal && isTeacher)}
        onClose={() => setShowNoticeModal(false)}
        overlayStyle={{ zIndex: 9999 }}
        containerStyle={{ maxWidth: '500px', width: '92%' }}
      >
            <div className="modal-header">
              <h3>{editingNotice ? 'Chỉnh Sửa Thông Báo' : 'Thêm Thông Báo Mới'}</h3>
              <button className="close-btn" onClick={() => setShowNoticeModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveNotice} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem 1.5rem 1.5rem' }}>
              <div className="form-group">
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.25rem' }}>Tiêu đề thông báo</label>
                <input 
                  type="text" 
                  className="form-control"
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }}
                  value={noticeForm.title}
                  onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                  placeholder="Ví dụ: Lịch thi thử đợt 5..."
                  required
                />
              </div>

              <div className="form-group">
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.25rem' }}>Gửi đến lớp</label>
                <select 
                  className="form-control"
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }}
                  value={noticeForm.targetClass}
                  onChange={(e) => setNoticeForm({ ...noticeForm, targetClass: e.target.value })}
                >
                  <option value="ALL">Tất cả các lớp (Công khai)</option>
                  <optgroup label="Theo khối">
                    <option value="Khối 10">Khối 10</option>
                    <option value="Khối 11">Khối 11</option>
                    <option value="Khối 12">Khối 12</option>
                  </optgroup>
                  <optgroup label="Theo lớp">
                    {classList.map(cls => (
                      <option key={cls.id} value={cls.name}>{cls.name}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="form-group">
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.25rem' }}>Nội dung thông báo</label>
                <textarea 
                  className="form-control"
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', minHeight: '120px', resize: 'vertical', background: 'var(--bg-color)', color: 'var(--text-primary)' }}
                  value={noticeForm.content}
                  onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })}
                  placeholder="Nhập nội dung thông báo cụ thể gửi học sinh..."
                  required
                />
              </div>

              <div className="form-group flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input 
                  type="checkbox" 
                  id="isPinned"
                  checked={noticeForm.isPinned}
                  onChange={(e) => setNoticeForm({ ...noticeForm, isPinned: e.target.checked })}
                />
                <label htmlFor="isPinned" style={{ fontSize: '0.875rem', cursor: 'pointer', userSelect: 'none' }}>Ghim thông báo lên đầu (Màu đỏ)</label>
              </div>

              <div className="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowNoticeModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingNotice ? 'Lưu thay đổi' : 'Đăng thông báo'}
                </button>
              </div>
            </form>
      </AnimatedPopup>

      {/* Avatar Modal */}
      <AnimatedPopup
        isOpen={showAvatarModal}
        onClose={() => setShowAvatarModal(false)}
        containerStyle={{ maxWidth: '600px', width: '92%' }}
      >
            <div className="modal-header">
              <h3>Tùy chỉnh Hồ sơ cá nhân</h3>
              <button className="close-btn" onClick={() => setShowAvatarModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            
            <div style={{ padding: '1.5rem' }}>
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>Chọn Avatar</h4>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', maxHeight: '240px', overflowY: 'auto', padding: '4px' }}>
                  {AVATAR_OPTIONS.map((avatar, idx) => (
                    <div 
                      key={idx}
                      onClick={() => setDraftAvatar(avatar)}
                      style={{ 
                        width: '64px', height: '64px', borderRadius: '50%', cursor: 'pointer',
                        border: draftAvatar === avatar ? '2.5px solid var(--primary-color)' : '2px solid transparent',
                        backgroundColor: 'white'
                      }}
                    >
                      <img src={avatar} alt={`Avatar ${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem' }}>Chọn Khung viền (Frame)</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '1rem' }}>
                  {FRAME_OPTIONS.map((frame) => (
                    <div 
                      key={frame.id}
                      onClick={() => setDraftFrame(frame.id)}
                      style={{ 
                        padding: '0.75rem', borderRadius: 'var(--radius-md)', cursor: 'pointer',
                        textAlign: 'center', fontSize: '0.85rem', fontWeight: 500,
                        border: draftFrame === frame.id ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                        backgroundColor: draftFrame === frame.id ? 'var(--bg-color)' : 'transparent',
                        color: 'var(--text-primary)'
                      }}
                    >
                      <div style={{ 
                        width: '48px', height: '48px', margin: '0 auto 0.5rem', borderRadius: '50%',
                        ...frame.style
                      }}></div>
                      {frame.name}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '0 1.5rem 1.5rem' }}>
              <button className="btn btn-secondary" onClick={() => setShowAvatarModal(false)}>Đóng</button>
              <button className="btn btn-primary" onClick={() => saveAvatarSettings(draftAvatar, draftFrame)}>Lưu thay đổi</button>
            </div>
      </AnimatedPopup>

      {/* Badge Detail Modal */}
      <BadgeDetailModal 
        badge={selectedBadge} 
        onClose={() => setSelectedBadge(null)} 
      />
    </div>
  );
};

export default Dashboard;
