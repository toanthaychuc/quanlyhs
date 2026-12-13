import React, { useState, useEffect, useRef } from 'react';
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
  Wand2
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
import { getClasses, subscribeToClasses } from '../services/classService';
import { getExams, getStudentHistory, getGamification, subscribeToExams } from '../services/examService';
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
import './Dashboard.css';

const CURRICULUM_MAP = {
  '10': GRADE_10_CURRICULUM,
  '11': GRADE_11_CURRICULUM,
  '12': GRADE_12_CURRICULUM,
};

const CHAPTER_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#14b8a6', '#f97316'];

const Dashboard = () => {
  const navigate = useNavigate();
  const { role, isTeacher, isStudent, currentStudentId } = useRole();
  const [isSavingNotice, setIsSavingNotice] = useState(false);

  // Xác định thông tin lớp và khối của học sinh
  const [studentInfo, setStudentInfo] = useState({ grade: '12', className: 'Lớp 12T6', classId: '' });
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
            color: '#6366f1'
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
    const handleVisible = () => {
      if (document.visibilityState === 'visible') syncNoticesFromCloud();
    };

    window.addEventListener('notices_updated', handleNoticesUpdated);
    window.addEventListener('focus', handleVisible);
    document.addEventListener('visibilitychange', handleVisible);
    const pollId = setInterval(() => {
      if (!document.hidden) syncNoticesFromCloud();
    }, 15000);

    return () => {
      active = false;
      unsubNotices();
      window.removeEventListener('notices_updated', handleNoticesUpdated);
      window.removeEventListener('focus', handleVisible);
      document.removeEventListener('visibilitychange', handleVisible);
      clearInterval(pollId);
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
    const loadData = async () => {
      try {
        const [classes, exams, assignments] = await Promise.all([
          getClasses(true),
          getExams(true),
          getAssignments(true),
        ]);
        if (!active) return;

        setClassList(classes || []);
        setAllExamsList(exams || []);
        setAllAssignmentsList(Array.isArray(assignments) ? assignments : []);

        for (const cls of (classes || [])) {
          const found = cls.students?.find(s => s.id === currentStudentId);
          if (found) {
            setStudentInfo({ grade: cls.grade || '12', className: cls.name, school: cls.school, classId: cls.id, name: found.name });
            break;
          }
        }

        if (isStudent && currentStudentId) {
          const [history, myGami] = await Promise.all([
            getStudentHistory(currentStudentId),
            getGamification(currentStudentId),
          ]);
          if (!active) return;

          setCompletedExamsMap(history || {});
          const stats = computeStudentAnalytics(history || {}, exams || []);
          setAnalyticsStats(stats);
          setWeakTopics(getWeakTopics(stats, 3));
          setGamificationData(myGami);
        }
      } catch (err) {
        console.error('Dashboard loadData error:', err);
      }
    };

    loadData();

    const unsubClasses = subscribeToClasses(loadData);
    const unsubExams = subscribeToExams(loadData);
    const unsubAssignments = subscribeToAssignments(loadData);
    const handleVisible = () => {
      if (document.visibilityState === 'visible') loadData();
    };

    window.addEventListener('classes_updated', loadData);
    window.addEventListener('exams_updated', loadData);
    window.addEventListener('assignments_updated', loadData);
    window.addEventListener('focus', handleVisible);
    document.addEventListener('visibilitychange', handleVisible);

    return () => {
      active = false;
      unsubClasses();
      unsubExams();
      unsubAssignments();
      window.removeEventListener('classes_updated', loadData);
      window.removeEventListener('exams_updated', loadData);
      window.removeEventListener('assignments_updated', loadData);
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
    const formattedDate = `Hôm nay lúc ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const noticeId = editingNotice ? editingNotice.id : crypto.randomUUID();

    const noticePayload = {
      id: noticeId,
      title: noticeForm.title.trim(),
      content: noticeForm.content.trim(),
      author: editingNotice?.author || 'Thầy Lê Công Chức',
      date: formattedDate,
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

  const studentGrade = isStudent ? studentInfo.grade : '12';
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
    const handleFocus = () => {
      if (document.visibilityState === 'visible') syncFromCloud();
    };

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
      color: CHAPTER_COLORS[idx % CHAPTER_COLORS.length]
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
  let trendClass = '';
  if (scoreHistory.length >= 2) {
    const firstScore = scoreHistory[0].score;
    const lastScore = scoreHistory[scoreHistory.length - 1].score;
    const diff = (lastScore - firstScore).toFixed(1);
    if (diff > 0) {
      trendText = `📈 Xu hướng tăng (+${diff}đ)`;
      trendClass = 'text-emerald-600';
    } else if (diff < 0) {
      trendText = `📉 Xu hướng giảm (${diff}đ)`;
      trendClass = 'text-rose-600';
    } else {
      trendText = `➖ Phong độ ổn định`;
      trendClass = 'text-slate-500';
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

  // Lọc thông báo hiển thị cho học sinh và giáo viên
  const displayedNotices = isTeacher
    ? notices
    : notices.filter(n => {
        const target = (n.targetClass || 'ALL').trim();
        if (!target || target === 'ALL') return true;
        if (target.toLowerCase().startsWith('khoi ') || target.toLowerCase().startsWith('khối ')) {
          return target.split(/\s+/)[1] === String(studentInfo.grade);
        }
        return target === studentInfo.classId || target === studentInfo.className;
      });

  // --- TEACHER SPECIFIC DATA ---
  const teacherStats = {
    totalClasses: classList.length,
    totalStudents: classList.reduce((sum, cls) => sum + (cls.students?.length || 0), 0),
    totalExams: (allExamsList || []).filter(e => Array.isArray(e.questions) && e.questions.length > 0).length,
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
      {/* Profile Hero Banner Redesign */}
      <div className="dashboard-hero profile-mode" style={{ 
        position: 'relative', 
        overflow: 'hidden', 
        padding: '1.5rem 2rem', 
        borderRadius: 'var(--radius-lg)', 
        background: 'linear-gradient(135deg, #1e3a8a 0%, #312e81 100%)', 
        color: 'white',
        boxShadow: '0 10px 25px -5px rgba(30, 58, 138, 0.4)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem'
      }}>
        {/* Background Decorative Arcs */}
        <div style={{ position: 'absolute', right: '-10%', top: '-20%', width: '300px', height: '300px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '50%', pointerEvents: 'none' }}></div>
        <div style={{ position: 'absolute', right: '-5%', top: '-10%', width: '250px', height: '250px', border: '2px solid rgba(255,255,255,0.05)', borderRadius: '50%', pointerEvents: 'none', background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)' }}></div>

        {/* Top Right Action */}
        <div style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', zIndex: 2 }}>
          <button 
            onClick={openAvatarModal}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', padding: '0.4rem 0.75rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s' }}
            onMouseOver={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.5)'}
            onMouseOut={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.3)'}
          >
            <Wand2 size={14} /> Trang trí
          </button>
        </div>

        {/* Center Profile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', zIndex: 1, flexWrap: 'wrap' }}>
          {/* Squircle Avatar */}
          <div 
            style={{ 
              position: 'relative', 
              width: '85px', 
              height: '85px', 
              borderRadius: '24px', 
              backgroundColor: 'white',
              boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
              cursor: 'pointer',
              ...FRAME_OPTIONS.find(f => f.id === userFrame)?.style,
              border: userFrame === 'default' ? '3px solid rgba(255,255,255,0.8)' : FRAME_OPTIONS.find(f => f.id === userFrame)?.style.border
            }}
            onClick={openAvatarModal}
          >
            <img src={userAvatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: userFrame === 'rainbow' ? '21px' : '20px' }} />
            {userFrame === 'gold' && <div style={{ position: 'absolute', bottom: '-8px', left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(45deg, #fbbf24, #f59e0b)', borderRadius: '50%', padding: '2px', border: '2px solid white' }}><Award size={14} color="white" /></div>}
          </div>

          {/* User Info */}
          <div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, margin: '0 0 0.5rem 0', letterSpacing: '0.02em', textShadow: '0 2px 4px rgba(0,0,0,0.3)', color: '#ffffff' }}>
              {isTeacher ? 'Thầy Công Chức' : (studentInfo.name || 'Học sinh')}
            </h1>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {isTeacher ? (
                <>
                  <span style={{ background: 'rgba(0,0,0,0.4)', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid rgba(255,255,255,0.1)' }}>QUẢN TRỊ VIÊN</span>
                  <span style={{ background: 'rgba(0,0,0,0.4)', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid rgba(255,255,255,0.1)' }}>GIÁO VIÊN TOÁN</span>
                </>
              ) : (
                <>
                  <span style={{ background: 'rgba(0,0,0,0.4)', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid rgba(255,255,255,0.1)' }}>LỚP {studentInfo.grade || '12'}</span>
                  <span style={{ background: 'rgba(0,0,0,0.4)', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid rgba(255,255,255,0.1)', color: calculateRank(gamificationData.xp).currentRank.color }}>{calculateRank(gamificationData.xp).currentRank.name.toUpperCase()}</span>
                  <span style={{ background: 'rgba(0,0,0,0.4)', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid rgba(255,255,255,0.1)' }}>Mã HS: {currentStudentId.replace(new RegExp(`^${studentInfo.classId}_`), '')}</span>
                </>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Gamification Bar (Chỉ Học Sinh) */}
      {isStudent && (
        <div style={{
          display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap'
        }}>
          {/* XP */}
          <div style={{ flex: 1, minWidth: '150px', background: 'var(--surface-color)', padding: '1rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ background: 'rgba(234, 179, 8, 0.15)', color: '#ca8a04', padding: '0.5rem', borderRadius: '50%' }}>
              <Award size={24} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TỔNG ĐIỂM (XP)</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary-color)' }}>{gamificationData.xp}</div>
            </div>
          </div>
          
          {/* Streak */}
          <div style={{ flex: 1, minWidth: '150px', background: 'var(--surface-color)', padding: '1rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ position: 'relative', width: '48px', height: '48px' }}>
              <svg width="48" height="48" viewBox="0 0 48 48" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(239, 68, 68, 0.15)" strokeWidth="4" />
                <circle 
                  cx="24" cy="24" r="20" fill="none" stroke="#ef4444" strokeWidth="4" 
                  strokeDasharray={2 * Math.PI * 20} 
                  strokeDashoffset={2 * Math.PI * 20 * (1 - Math.min(gamificationData.streak || 0, 365) / 365)} 
                  strokeLinecap="round" 
                  style={{ transition: 'stroke-dashoffset 1s ease-out' }}
                />
              </svg>
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
                <Flame size={20} />
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>CHUỖI NGÀY</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#ef4444' }}>{gamificationData.streak} <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>ngày</span></div>
            </div>
          </div>

          {/* Badges */}
          <div style={{ flex: 2, minWidth: '250px', background: 'var(--surface-color)', padding: '1rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1', padding: '0.5rem', borderRadius: '50%', flexShrink: 0 }}>
              <Medal size={24} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.35rem' }}>HUY HIỆU ĐÃ MỞ KHÓA</div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {userBadges && userBadges.length > 0 ? (
                  userBadges.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className="dashboard-badge-item"
                      onClick={() => setSelectedBadge(b)}
                      title={`${b.name} (${b.unlocked ? 'Đã sở hữu' : `Tiến độ: ${b.progress}/${b.maxProgress}`})`}
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: b.unlocked ? `${b.color}18` : 'rgba(255, 255, 255, 0.04)',
                        border: `1.5px solid ${b.unlocked ? b.color + '55' : 'rgba(255, 255, 255, 0.12)'}`,
                        boxShadow: b.unlocked ? `0 2px 8px ${b.color}25` : 'none',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      <span 
                        style={{ 
                          fontSize: '1.25rem', 
                          lineHeight: 1, 
                          filter: b.unlocked ? 'none' : 'grayscale(60%) opacity(0.7)' 
                        }}
                      >
                        {b.icon}
                      </span>
                    </button>
                  ))
                ) : (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Chưa có huy hiệu nào. Hãy nỗ lực nhé!</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Row 1: Tổng quan tiến độ, Mục tiêu cá nhân & Bảng tin thông báo */}
      {!isTeacher && (
        <>
          <DailyReview studentId={currentStudentId} studentGrade={studentInfo.grade} />
          
          <div className="dashboard-grid">
            {/* CỘT TRÁI */}
            <div className="flex flex-col gap-4">
        {/* 1. Tiến độ học theo chuyên đề */}
        <div className="card">
          <div className="card-title-bar">
            <h3>
              <Layers size={18} color="var(--primary-color)" />
              Tiến Độ Theo Chuyên Đề
            </h3>
            <span className="text-xs font-semibold" style={{ color: 'var(--primary-color)' }}>
              Trung bình: {averageProgressPercent}%
            </span>
          </div>

          <div className="topic-progress-list" style={{ maxHeight: '280px', overflowY: 'auto', paddingRight: '0.25rem' }}>
            {topicProgressList.map(topic => (
              <div key={topic.id} className="topic-item">
                <div className="topic-meta">
                  <span style={{ fontSize: '0.825rem', color: '#334155', fontWeight: 600 }}>
                    {topic.title}
                  </span>
                  <div className="flex items-center gap-2">
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      ({topic.doneCount}/{topic.totalCount} đề)
                    </span>
                    <span style={{ color: topic.color, fontWeight: 700 }}>
                      {topic.progress}%
                    </span>
                  </div>
                </div>
                <div className="progress-track">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${topic.progress}%`, backgroundColor: topic.color }}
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
                <Clock size={18} color="#dc2626" />
                Nhiệm Vụ & Bài Tập Sắp Đến Hạn (Due Soon)
              </h3>
              <button className="btn btn-secondary" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} onClick={() => navigate('/exams')}>
                Xem tất cả
              </button>
            </div>

            <div className="task-list">
              {dueTasks.length === 0 && (
                <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  🎉 Tuyệt vời! Bạn không có bài tập nào sắp đến hạn nộp.
                </div>
              )}
              {dueTasks.map(t => (
                <div key={t.id} className="task-card">
                  <div className="task-left">
                    <div 
                      className="task-icon-circle" 
                      style={{ 
                        backgroundColor: t.isUrgent ? '#fee2e2' : '#e0e7ff',
                        color: t.isUrgent ? '#dc2626' : '#4338ca'
                      }}
                    >
                      <BookOpen size={18} />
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
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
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
                <GraduationCap size={18} color="#059669" />
                Tiến Độ & Gợi Ý Luyện Đề
              </h3>
            </div>

            {/* Bài đang làm dở (In Progress) */}
            {inProgressExam && (
              <div style={{ 
                background: '#f0fdf4', 
                border: '1px solid #bbf7d0', 
                borderRadius: 'var(--radius-md)', 
                padding: '1rem 1.25rem',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap'
              }}>
                <div>
                  <div className="flex items-center gap-2" style={{ marginBottom: '0.25rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, background: '#22c55e', color: 'white', padding: '2px 6px', borderRadius: '4px' }}>
                      ĐANG LÀM DỞ
                    </span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#15803d' }}>
                      {inProgressExam.examTitle}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.775rem', color: '#166534' }}>
                    Đã làm <strong>{inProgressExam.answeredCount}/{inProgressExam.totalCount} câu</strong> • Thời gian còn lại: <strong>{formatTimeMinutes(inProgressExam.timeLeft)}</strong>
                  </div>
                </div>

                <button 
                  className="btn btn-primary" 
                  style={{ backgroundColor: '#16a34a', borderColor: '#16a34a', padding: '0.45rem 1rem', fontSize: '0.85rem' }}
                  onClick={() => navigate('/exams', { state: { resumeExamId: inProgressExam.examId } })}
                >
                  <Play size={15} />
                  <span>Tiếp tục làm</span>
                </button>
              </div>
            )}

            {/* Các đề thi gợi ý */}
            <div>
              {suggestedExams.map(ex => (
                <div key={ex.id} className="upcoming-exam-item">
                  <div>
                    <div className="flex items-center gap-2" style={{ marginBottom: '0.2rem' }}>
                      <span className="exam-status-tag ongoing" style={{background: '#fef3c7', color: '#d97706'}}>
                        GỢI Ý LÀM BÀI
                      </span>
                      <strong style={{ fontSize: '0.875rem' }}>{ex.title}</strong>
                    </div>
                    <div style={{ fontSize: '0.775rem', color: 'var(--text-secondary)' }}>
                      Thời gian: {ex.duration} phút • {ex.questions?.length || 0} câu
                    </div>
                  </div>

                  <button 
                    className="btn btn-secondary" 
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                    onClick={() => navigate('/exams')}
                  >
                    Vào phòng thi
                  </button>
                </div>
              ))}
              
              {suggestedExams.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '1rem', fontSize: '0.85rem' }}>
                  Hiện tại không có đề thi gợi ý nào hoặc bạn đã hoàn thành tất cả!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CỘT PHẢI */}
            <div className="flex flex-col gap-4">
              {/* 2. Phân tích năng lực (AI) */}
        <div className="card">
          <div className="card-title-bar">
            <h3>
              <Wand2 size={18} color="#8b5cf6" />
              Phân Tích Năng Lực (AI)
            </h3>
            <span className="text-xs text-gray-500 font-semibold">Dựa trên kết quả bài tập</span>
          </div>
          
          <div style={{ padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {analyticsStats && (analyticsStats.bySubject['D'] || analyticsStats.bySubject['H']) ? (
              <>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  {['D', 'H'].map(code => {
                    const subj = analyticsStats.bySubject[code];
                    if (!subj) return null;
                    const accuracy = subj.total > 0 ? Math.round((subj.correct / subj.total) * 100) : 0;
                    return (
                      <div key={code} style={{ flex: 1, minWidth: '120px', background: 'rgba(139, 92, 246, 0.05)', border: '1px solid rgba(139, 92, 246, 0.2)', padding: '1rem', borderRadius: '12px', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{subj.name}</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#8b5cf6', marginTop: '0.25rem' }}>{accuracy}%</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Đúng {subj.correct}/{subj.total}</div>
                      </div>
                    );
                  })}
                </div>
                
                {weakTopics && weakTopics.length > 0 && (
                  <div>
                    <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Gợi Ý Ôn Tập Trọng Tâm:</h4>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {weakTopics.map(topic => (
                        <li key={topic.topicId} style={{ background: '#fee2e2', color: '#991b1b', padding: '0.6rem 0.8rem', borderRadius: '8px', fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <AlertCircle size={14} />
                            <span style={{ fontWeight: 600 }}>{topic.label}</span>
                          </div>
                          <span style={{ fontWeight: 700 }}>{Math.round(topic.accuracy * 100)}%</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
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
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    backgroundColor: 'white',
                    ...getFrameStyle(teacherAppearance?.frame),
                  }}
                />
              ) : (
                <Bell size={18} color="#f59e0b" />
              )}
              Bảng Tin {isTeacher ? 'Lớp Học' : 'Giáo Viên'}
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-semibold">{displayedNotices.length} tin</span>
              {isTeacher && (
                <button 
                  className="btn btn-primary" 
                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '2px' }}
                  onClick={() => handleOpenNoticeModal()}
                >
                  <Plus size={14} /> Thêm tin
                </button>
              )}
            </div>
          </div>

          <div className="notice-list" style={{ maxHeight: '280px', overflowY: 'auto', paddingRight: '0.25rem' }}>
            {displayedNotices.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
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
                          fontSize: '0.675rem', 
                          fontWeight: '700', 
                          background: '#e0e7ff', 
                          color: '#4338ca', 
                          padding: '1px 6px', 
                          borderRadius: '4px' 
                        }}>
                          {n.targetClass}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2" style={{ marginLeft: 'auto', flexShrink: 0 }}>
                      <span className="notice-time">{n.date}</span>
                      {isTeacher && (
                        <div className="flex items-center gap-1.5" style={{ marginLeft: '4px' }}>
                          <button 
                            onClick={() => handleOpenNoticeModal(n)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4f46e5', padding: '2px' }}
                            title="Sửa"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button 
                            onClick={() => handleDeleteNotice(n.id)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '2px' }}
                            title="Xóa"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <p style={{ margin: '0.35rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.4, whiteSpace: 'pre-wrap' }}>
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
                <TrendingUp size={18} color="#4f46e5" />
                Biến Thiên Phong Độ Thi Thử
              </h3>
              {trendText && (
                <span className={`text-xs font-semibold ${trendClass}`}>{trendText}</span>
              )}
            </div>

            <div className="chart-container-custom" style={{ width: '100%', height: 250 }}>
              {scoreHistory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={scoreHistory} margin={{ top: 15, right: 20, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="test" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} domain={[0, 10]} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)', background: 'var(--surface-color)' }}
                      labelStyle={{ fontWeight: 'bold', color: 'var(--text-primary)' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="score" 
                      name="Điểm số"
                      stroke="#4f46e5" 
                      strokeWidth={3} 
                      activeDot={{ r: 6, fill: '#4f46e5', stroke: '#fff', strokeWidth: 2 }}
                      dot={{ r: 4, fill: '#fff', stroke: '#4f46e5', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Chưa có dữ liệu thi thử. Bạn hãy làm bài để xem biến thiên phong độ nhé!
                </div>
              )}
            </div>
          </div>

          {/* Đánh giá năng lực theo phân môn (Radar / Strength Matrix) */}
          <div className="card hover-lift">
            <div className="card-title-bar">
              <h3>
                <Compass size={18} color="#0ea5e9" />
                Đánh Giá Năng Lực Theo Phân Môn
              </h3>
            </div>

            <div className="radar-grid" style={{ width: '100%', height: 280, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={branchStrengths}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="branch" tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 10]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Radar 
                    name="Điểm TB" 
                    dataKey="score" 
                    stroke="#0ea5e9" 
                    fill="#0ea5e9" 
                    fillOpacity={0.3} 
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            
            <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {branchStrengths.map((b, idx) => (
                <div key={idx} className="radar-sub-item" style={{ padding: '0.5rem' }}>
                  <div className="radar-header">
                    <span>{b.branch}</span>
                    <span className={`radar-tag ${b.status}`}>
                      {b.score} / 10
                    </span>
                  </div>
                  <div style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', lineHeight: 1.35 }}>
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="card hover-lift flex items-center gap-4" style={{ padding: '1.25rem' }}>
              <div style={{ background: '#e0e7ff', color: '#4338ca', padding: '0.75rem', borderRadius: '50%' }}>
                <Layers size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TỔNG SỐ LỚP</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{teacherStats.totalClasses}</div>
              </div>
            </div>
            <div className="card hover-lift flex items-center gap-4" style={{ padding: '1.25rem' }}>
              <div style={{ background: '#ecfdf5', color: '#047857', padding: '0.75rem', borderRadius: '50%' }}>
                <Users size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TỔNG SĨ SỐ</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{teacherStats.totalStudents}</div>
              </div>
            </div>
            <div className="card hover-lift flex items-center gap-4" style={{ padding: '1.25rem' }}>
              <div style={{ background: '#fef3c7', color: '#b45309', padding: '0.75rem', borderRadius: '50%' }}>
                <BookOpen size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TỔNG ĐỀ THI</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{teacherStats.totalExams}</div>
              </div>
            </div>
            <div className="card hover-lift flex items-center gap-4" style={{ padding: '1.25rem' }}>
              <div style={{ background: '#fdf2f8', color: '#db2777', padding: '0.75rem', borderRadius: '50%' }}>
                <Target size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>ĐIỂM TB CÁC LỚP</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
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
                  <AlertCircle size={18} color="#ef4444" />
                  Học Sinh Cần Chú Ý
                </h3>
                <span className="text-xs font-semibold text-rose-500">{teacherStats.needsAttention.length} cảnh báo</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingRight: '0.25rem', maxHeight: '280px', overflowY: 'auto' }}>
                {teacherStats.needsAttention.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem 1rem', fontSize: '0.85rem' }}>
                    Tất cả học sinh đều đang hoàn thành tốt nhiệm vụ!
                  </div>
                ) : (
                  teacherStats.needsAttention.map((student, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: student.type === 'danger' ? 'rgba(239, 68, 68, 0.08)' : 'rgba(245, 158, 11, 0.08)', border: `1px solid ${student.type === 'danger' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)'}`, borderRadius: 'var(--radius-md)' }}>
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: student.type === 'danger' ? 'var(--danger-color)' : '#f59e0b' }}>
                          {student.studentName} <span style={{ fontSize: '0.75rem', fontWeight: 400 }}>({student.className})</span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: student.type === 'danger' ? 'var(--danger-color)' : '#f59e0b', marginTop: '0.1rem' }}>
                          {student.reason}
                        </div>
                      </div>
                      <button className={`btn ${student.type === 'danger' ? 'btn-danger' : 'btn-secondary'}`} style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', backgroundColor: student.type === 'danger' ? 'var(--danger-color)' : '#f59e0b', color: 'white', border: 'none' }} onClick={() => navigate('/classes')}>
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
                  <CheckCircle2 size={18} color="#10b981" />
                  Tiến Độ Nộp Bài Tập Gần Đây
                </h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {teacherStats.recentAssignments.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', padding: '1rem' }}>
                    Chưa có bài tập nào được giao gần đây.
                  </div>
                ) : (
                  teacherStats.recentAssignments.map(asg => (
                    <div key={asg.id} style={{ background: 'var(--bg-color)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div>
                          <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{asg.title}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                            Lớp: <span style={{ fontWeight: 600, color: '#4f46e5' }}>{asg.className}</span> • {asg.questionsCount || 0} câu
                          </div>
                        </div>
                        <button className="btn btn-secondary" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} onClick={() => navigate('/assignments')}>Chi tiết</button>
                      </div>
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem', fontWeight: 600 }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Tiến độ nộp bài</span>
                        <span style={{ color: asg.percent >= 80 ? '#10b981' : asg.percent >= 50 ? '#f59e0b' : '#ef4444' }}>
                          {asg.submitted} / {asg.total} ({asg.percent}%)
                        </span>
                      </div>
                      <div style={{ height: '6px', background: 'var(--border-color)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${asg.percent}%`, background: asg.percent >= 80 ? '#10b981' : asg.percent >= 50 ? '#f59e0b' : '#ef4444', borderRadius: '3px', transition: 'width 0.5s ease' }}></div>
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
                  <Bell size={18} color="#f59e0b" />
                  Quản Lý Bảng Tin Lớp
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 font-semibold">{displayedNotices.length} tin</span>
                  <button 
                    className="btn btn-primary" 
                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '2px' }}
                    onClick={() => handleOpenNoticeModal()}
                  >
                    <Plus size={14} /> Thêm tin
                  </button>
                </div>
              </div>
              <div className="notice-list" style={{ maxHeight: '280px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                {displayedNotices.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    Chưa có thông báo nào.
                  </div>
                ) : (
                  displayedNotices.map(n => (
                    <div key={n.id} className={`notice-item ${n.isPinned ? 'pinned' : ''}`} style={{ position: 'relative' }}>
                      <div className="notice-title-row">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="notice-title">{n.title}</span>
                          {n.targetClass && n.targetClass !== 'ALL' && (
                            <span style={{ fontSize: '0.675rem', fontWeight: '700', background: '#e0e7ff', color: '#4338ca', padding: '1px 6px', borderRadius: '4px' }}>
                              {n.targetClass}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2" style={{ marginLeft: 'auto', flexShrink: 0 }}>
                          <span className="notice-time">{n.date}</span>
                          <div className="flex items-center gap-1.5" style={{ marginLeft: '4px' }}>
                            <button 
                              onClick={() => handleOpenNoticeModal(n)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4f46e5', padding: '2px' }}
                              title="Sửa"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button 
                              onClick={() => handleDeleteNotice(n.id)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '2px' }}
                              title="Xóa"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                      <p style={{ margin: '0.35rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.4, whiteSpace: 'pre-wrap' }}>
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
                  <BarChart2 size={18} color="#6366f1" />
                  Điểm Trung Bình Các Lớp
                </h3>
              </div>
              <div className="chart-container-custom" style={{ width: '100%', height: 250, padding: '1rem 0' }}>
                {teacherStats.classAverages.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={teacherStats.classAverages} margin={{ top: 15, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="className" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                      <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} domain={[0, 10]} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="avg" 
                        name="Điểm TB"
                        stroke="#6366f1" 
                        strokeWidth={4} 
                        dot={{ r: 6, fill: '#fff', stroke: '#6366f1', strokeWidth: 2 }}
                        activeDot={{ r: 8, fill: '#6366f1', stroke: '#fff', strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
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
            <BarChart2 size={18} color="var(--primary-color)" />
            Lối Tắt Truy Cập Nhanh
          </h3>
        </div>

        <div className="quick-tiles-grid">
          <div className="quick-tile hover-lift" onClick={() => navigate('/exams')}>
            <div className="tile-icon" style={{ background: '#e0e7ff', color: '#4338ca' }}>
              <GraduationCap size={24} />
            </div>
            <strong style={{ fontSize: '0.85rem' }}>Luyện Thi Thử</strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>120+ đề thi có lời giải</span>
          </div>

          <div className="quick-tile hover-lift" onClick={() => navigate('/documents')}>
            <div className="tile-icon" style={{ background: '#ecfdf5', color: '#047857' }}>
              <FileText size={24} />
            </div>
            <strong style={{ fontSize: '0.85rem' }}>Kho Tài Liệu</strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Lý thuyết & công thức</span>
          </div>

          <div className="quick-tile hover-lift" onClick={() => navigate('/classes')}>
            <div className="tile-icon" style={{ background: '#fef3c7', color: '#b45309' }}>
              <BookOpen size={24} />
            </div>
            <strong style={{ fontSize: '0.85rem' }}>Lớp Học Của Tôi</strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Bảng điểm & bạn cùng lớp</span>
          </div>

          <div className="quick-tile hover-lift" onClick={() => navigate('/leaderboard')}>
            <div className="tile-icon" style={{ background: '#fdf2f8', color: '#db2777' }}>
              <Award size={24} />
            </div>
            <strong style={{ fontSize: '0.85rem' }}>Bảng Xếp Hạng</strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Top thi đua tuần & tháng</span>
          </div>
        </div>
      </div>

      {/* Notice Management Modal */}
      {showNoticeModal && isTeacher && (
        <div className="modal-overlay" style={{ zIndex: 9999 }} onClick={() => setShowNoticeModal(false)}>
          <div 
            className="modal-content" 
            style={{ maxWidth: '500px', width: '92%' }} 
            onClick={(e) => e.stopPropagation()}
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
                  {classList.map(cls => (
                    <option key={cls.id} value={cls.name}>{cls.name}</option>
                  ))}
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
          </div>
        </div>
      )}

      {/* Avatar Modal */}
      {showAvatarModal && (
        <div className="modal-overlay" onClick={() => setShowAvatarModal(false)}>
          <div 
            className="modal-content" 
            style={{ maxWidth: '600px', width: '92%' }} 
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>Tùy chỉnh Hồ sơ cá nhân</h3>
              <button className="close-btn" onClick={() => setShowAvatarModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            
            <div style={{ padding: '1.5rem' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem' }}>Chọn Avatar</h4>
                <div style={{ display: 'flex', gap: '0.9rem', flexWrap: 'wrap', maxHeight: '240px', overflowY: 'auto', padding: '6px 4px' }}>
                  {AVATAR_OPTIONS.map((avatar, idx) => (
                    <div 
                      key={idx}
                      onClick={() => setDraftAvatar(avatar)}
                      style={{ 
                        width: '64px', height: '64px', borderRadius: '50%', cursor: 'pointer',
                        border: draftAvatar === avatar ? '3px solid var(--primary-color)' : '3px solid transparent',
                        transition: 'transform 0.2s', transform: draftAvatar === avatar ? 'scale(1.1)' : 'scale(1)',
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
                        background: draftFrame === frame.id ? 'var(--bg-color)' : 'transparent',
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
          </div>
        </div>
      )}

      {/* Badge Detail Modal */}
      {selectedBadge && (
        <BadgeDetailModal 
          badge={selectedBadge} 
          onClose={() => setSelectedBadge(null)} 
        />
      )}
    </div>
  );
};

export default Dashboard;
