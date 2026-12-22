import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, MessageSquare, X, Trash2, CheckSquare, FileText, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole } from '../context/RoleContext';
import { getClasses, subscribeToClasses, getDisplayStudentCode } from '../services/classService';
import { getNotices, subscribeToNotices } from '../services/noticeService';
import { getExamsMetadata, getStudentSubmittedExamIds, subscribeToExams, getActiveExamRooms, subscribeToExamRooms } from '../services/examService';
import { getAssignments, subscribeToAssignments } from '../services/assignmentService';
import { getDocumentsMetadata, subscribeToDocuments } from '../services/documentService';
import { getSetting } from '../services/settingService';
import { createFocusVisibilityHandler } from '../utils/syncThrottle';
import './NotificationBell.css';

import { Bell as I_Bell, BellRing as I_BellRing } from 'lucide';
import AnimatedIcon from './AnimatedIcon';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_VALID_EPOCH_MS = 1577836800000; // 2020-01-01T00:00:00Z
const MAX_READ_CACHE = 400;

const parseValidTimestamp = (...candidates) => {
  const maxAllowed = Date.now() + 5 * 60 * 1000;
  for (const raw of candidates) {
    if (raw === null || raw === undefined || raw === '') continue;
    if (typeof raw === 'number') {
      if (Number.isFinite(raw) && raw >= MIN_VALID_EPOCH_MS && raw <= maxAllowed) return raw;
      continue;
    }
    const str = String(raw).trim();
    if (!str) continue;

    // Extract 13-digit epoch embedded inside IDs such as asg-1700..., exam_1700..., doc_1700..., room_1700...
    const idEpochMatch = str.match(/^(?:asg|exam|doc|room)[_-](\d{13})(?:[_-]|$)/i);
    if (idEpochMatch) {
      const ts = Number(idEpochMatch[1]);
      if (Number.isFinite(ts) && ts >= MIN_VALID_EPOCH_MS && ts <= maxAllowed) return ts;
      continue;
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      const [y, m, d] = str.split('-').map(Number);
      const localDate = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
      if (Number.isFinite(localDate) && localDate >= MIN_VALID_EPOCH_MS && localDate <= maxAllowed) {
        return localDate;
      }
      continue;
    }

    const parsed = new Date(str).getTime();
    if (Number.isFinite(parsed) && parsed >= MIN_VALID_EPOCH_MS && parsed <= maxAllowed) {
      return parsed;
    }
  }
  return 0;
};

const normalizeViText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toLowerCase();

const formatNotifTime = (timestamp, nowMs = Date.now()) => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date(nowMs);
  const isToday = date.toDateString() === now.toDateString();

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  if (isToday) return `Hôm nay, ${hours}:${minutes}`;
  if (isYesterday) return `Hôm qua, ${hours}:${minutes}`;

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${hours}:${minutes}, ${day}/${month}`;
};

const formatDeadline = (deadlineStr) => {
  if (!deadlineStr) return null;
  const parts = String(deadlineStr).split('/');
  let d = null;
  if (parts.length === 3) {
    d = new Date(`${parts[2]}-${parts[1]}-${parts[0]}T23:59:59`);
  } else {
    d = new Date(deadlineStr);
  }
  if (Number.isNaN(d.getTime())) return `Hạn: ${deadlineStr}`;
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `Hạn nộp: ${hours}:${minutes} ngày ${day}/${month}/${year}`;
};

const resolveStudentProfile = (classes, currentStudentId) => {
  const identifiers = new Set();
  if (currentStudentId) {
    const raw = String(currentStudentId).trim();
    identifiers.add(raw);
    identifiers.add(raw.toLowerCase());
  }

  for (const cls of classes || []) {
    for (const s of cls.students || []) {
      if (!s) continue;
      const sid = String(s.id || '').trim();
      const displayCode = getDisplayStudentCode(s, cls.id);
      const phone = String(s.phone || '').trim();
      const candidates = [sid, displayCode, phone].filter(Boolean);
      const matched = candidates.some((c) => identifiers.has(c) || identifiers.has(c.toLowerCase()));
      if (matched) {
        candidates.forEach((c) => {
          identifiers.add(c);
          identifiers.add(c.toLowerCase());
        });
        return {
          classId: cls.id ? String(cls.id) : null,
          className: cls.name ? String(cls.name).trim() : null,
          grade: cls.grade ? String(cls.grade).trim() : '12',
          identifiers,
        };
      }
    }
  }

  const rawId = String(currentStudentId || '');
  const gMatch = rawId.match(/^(\d{2})/);
  const cMatch = rawId.match(/^([A-Za-z0-9]+)-/);
  return {
    classId: null,
    className: cMatch ? cMatch[1] : null,
    grade: gMatch ? gMatch[1] : '',
    identifiers,
  };
};

const hasIdentifierMatch = (mapObj, identifiers) => {
  if (!mapObj || typeof mapObj !== 'object') return false;
  for (const id of identifiers) {
    if (mapObj[id]) return true;
  }
  return false;
};

const doesNoticeMatchStudent = (notice, profile) => {
  const target = String(notice?.targetClass || 'ALL').trim();
  if (!target || target.toUpperCase() === 'ALL') return true;
  const gradeMatch = target.match(/^(?:kh[oôố]i|grade)[-\s]*(\d{2})$/i);
  if (gradeMatch) {
    return Boolean(profile.grade) && gradeMatch[1] === profile.grade;
  }
  if (profile.classId && target === profile.classId) return true;
  if (profile.className && target.toLowerCase() === profile.className.toLowerCase()) return true;
  return false;
};

const doesAssignmentMatchStudent = (asg, profile) => {
  if (asg.classId) {
    if (profile.classId) return String(asg.classId) === profile.classId;
    if (profile.className && asg.className) {
      return String(asg.className).trim().toLowerCase() === profile.className.toLowerCase();
    }
    return false;
  }
  if (asg.className && profile.className) {
    return String(asg.className).trim().toLowerCase() === profile.className.toLowerCase();
  }
  return false;
};

const doesExamMatchStudent = (exam, profile) => {
  if (exam.classId) {
    if (!profile.classId || String(exam.classId) !== profile.classId) return false;
  }
  const examGrade = normalizeViText(exam.grade);
  if (!examGrade) return true;

  let targetGrade = '';
  if (
    examGrade.includes('vact') ||
    examGrade.includes('dgnl') ||
    examGrade.includes('thptqg') ||
    examGrade.includes('12')
  ) {
    targetGrade = '12';
  } else if (examGrade.includes('11')) {
    targetGrade = '11';
  } else if (examGrade.includes('10')) {
    targetGrade = '10';
  }

  if (!targetGrade) return true;
  return Boolean(profile.grade) && profile.grade === targetGrade;
};

const doesRoomMatchStudent = (room, profile) => {
  const allowedIds = Array.isArray(room?.target_class_ids)
    ? room.target_class_ids.filter(Boolean).map(String)
    : Array.isArray(room?.exam_data?.target_class_ids)
      ? room.exam_data.target_class_ids.filter(Boolean).map(String)
      : [];
  const allowedNames = Array.isArray(room?.target_class_names)
    ? room.target_class_names.filter(Boolean).map((n) => String(n).trim().toLowerCase())
    : Array.isArray(room?.exam_data?.target_class_names)
      ? room.exam_data.target_class_names.filter(Boolean).map((n) => String(n).trim().toLowerCase())
      : [];

  if (allowedIds.length === 0 && allowedNames.length === 0) {
    return true; // "Tất cả các lớp" -> thông báo cả 3 khối
  }
  if (profile.classId && allowedIds.includes(profile.classId)) return true;
  if (profile.className && allowedNames.includes(profile.className.toLowerCase())) return true;
  return false;
};

const doesDocMatchStudent = (doc, profile, customCatMap) => {
  const cat = String(doc?.category || '').trim();
  if (!cat || cat === 'handbook') return true; // Sổ tay -> cả 3 khối
  if (cat === 'grade-10') return profile.grade === '10';
  if (cat === 'grade-11') return profile.grade === '11';
  if (cat === 'grade-12') return profile.grade === '12';

  const label = normalizeViText(customCatMap.get(cat) || cat);
  if (/dgnl|vact|thptqg|lop\s*12|khoi\s*12|\b12\b/.test(label)) {
    return profile.grade === '12';
  }
  if (/lop\s*11|khoi\s*11|\b11\b/.test(label)) {
    return profile.grade === '11';
  }
  if (/lop\s*10|khoi\s*10|\b10\b/.test(label)) {
    return profile.grade === '10';
  }
  return true;
};

const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sessionUnreadIds, setSessionUnreadIds] = useState(() => new Set());
  const [nowTick, setNowTick] = useState(() => Date.now());
  const dropdownRef = useRef(null);
  const fetchSeqRef = useRef(0);
  const debounceTimerRef = useRef(null);
  const navigate = useNavigate();

  const { currentStudentId, isStudent, isTeacher, currentUserEmail } = useRole();
  const userScope = isTeacher ? currentUserEmail : (currentStudentId || 'guest');

  const getDeletedKey = useCallback(() => `edumanager_deleted_notifs_${userScope}`, [userScope]);
  const getReadIdsKey = useCallback(() => `edumanager_read_notifs_${userScope}`, [userScope]);
  const getLegacyReadIdsKey = useCallback(() => `edumanager_last_read_notif_${userScope}_ids`, [userScope]);

  const readStoredIdList = useCallback((key) => {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, []);

  const getReadIdSet = useCallback(() => {
    const current = readStoredIdList(getReadIdsKey());
    const legacy = readStoredIdList(getLegacyReadIdsKey());
    return new Set([...legacy, ...current]);
  }, [getLegacyReadIdsKey, getReadIdsKey, readStoredIdList]);

  const persistReadIds = useCallback((idsToMark) => {
    if (!Array.isArray(idsToMark) || idsToMark.length === 0) return;
    const merged = Array.from(new Set([...getReadIdSet(), ...idsToMark])).slice(-MAX_READ_CACHE);
    try {
      localStorage.setItem(getReadIdsKey(), JSON.stringify(merged));
    } catch {}
  }, [getReadIdSet, getReadIdsKey]);

  const addDeletedNotifId = (id) => {
    const key = getDeletedKey();
    const deleted = readStoredIdList(key);
    if (!deleted.includes(id)) {
      deleted.push(id);
      try {
        localStorage.setItem(key, JSON.stringify(deleted.slice(-MAX_READ_CACHE)));
      } catch {}
    }
    setNotifications((prev) => {
      const next = prev.filter((n) => n.id !== id);
      const readSet = getReadIdSet();
      setUnreadCount(next.filter((n) => !n.isPinned && !readSet.has(n.id)).length);
      return next;
    });
  };

  const handleClearAllNotifications = (e) => {
    e.stopPropagation();
    const deletable = notifications.filter((n) => !n.isPinned);
    if (deletable.length === 0) return;
    const key = getDeletedKey();
    const allIds = deletable.map((n) => n.id);
    const prevDeleted = readStoredIdList(key);
    const newDeleted = Array.from(new Set([...prevDeleted, ...allIds])).slice(-MAX_READ_CACHE);
    try {
      localStorage.setItem(key, JSON.stringify(newDeleted));
    } catch {}
    setNotifications((prev) => prev.filter((n) => n.isPinned));
    setSessionUnreadIds(new Set());
    setUnreadCount(0);
  };

  const handleMarkAllAsRead = (e) => {
    if (e) e.stopPropagation();
    const allIds = notifications.map((n) => n.id);
    persistReadIds(allIds);
    setSessionUnreadIds(new Set());
    setUnreadCount(0);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSessionUnreadIds(new Set());
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const fetchNotifications = useCallback(async () => {
    const seq = ++fetchSeqRef.current;
    try {
      const classes = (await getClasses(true)) || [];
      if (seq !== fetchSeqRef.current) return;

      const studentProfile = isStudent && currentStudentId
        ? resolveStudentProfile(classes, currentStudentId)
        : { classId: null, className: null, grade: '', identifiers: new Set() };

      const deletedSet = new Set(readStoredIdList(getDeletedKey()));
      const notices = (await getNotices(true)) || [];
      if (seq !== fetchSeqRef.current) return;

      const nowMs = Date.now();
      let notifs = [];

      // 1. BẢNG TIN (NOTICES)
      (Array.isArray(notices) ? notices : []).forEach((notice) => {
        if (!notice || !notice.id) return;
        const shouldAdd = isTeacher ? true : doesNoticeMatchStudent(notice, studentProfile);
        if (!shouldAdd) return;

        const createdTs = parseValidTimestamp(notice.createdAt);
        const editedTs = parseValidTimestamp(notice.editedAt);
        const isEdited = editedTs > 0 && (createdTs === 0 || editedTs > createdTs + 5000);
        const noticeTime = isEdited ? editedTs : createdTs;

        if (noticeTime > 0 && nowMs - noticeTime <= SEVEN_DAYS_MS) {
          const contentPreview = notice.content
            ? (notice.content.length > 75 ? `${notice.content.substring(0, 75)}...` : notice.content)
            : 'Giáo viên vừa đăng thông báo mới.';
          notifs.push({
            id: isEdited ? `notice_${notice.id}_edit_${Math.floor(editedTs / 1000)}` : `notice_${notice.id}`,
            type: 'notice',
            title: `${isEdited ? 'Bản tin cập nhật' : 'Bản tin'}: ${notice.title}`,
            desc: contentPreview,
            deadlineText: null,
            createdAt: noticeTime,
            link: '/',
            isNotice: true,
          });
        }
      });

      // 2. VỚI HỌC SINH: BÀI TẬP, ĐỀ THI, PHÒNG THI TRỰC TUYẾN, TÀI LIỆU
      if (isStudent && currentStudentId) {
        const [exams, assignments, documents, activeRooms, submittedExamIdList, customDocCats] = await Promise.all([
          getExamsMetadata().then((d) => d || []),
          getAssignments(false).then((d) => d || []),
          getDocumentsMetadata().then((d) => d || []),
          getActiveExamRooms().catch(() => []),
          getStudentSubmittedExamIds(currentStudentId).then((d) => d || []),
          getSetting('custom_doc_categories').catch(() => null),
        ]);
        if (seq !== fetchSeqRef.current) return;

        const submittedExamIds = new Set(submittedExamIdList);
        const customCatMap = new Map();
        try {
          const cachedCats = JSON.parse(localStorage.getItem('edumanager_custom_doc_categories') || '[]');
          (Array.isArray(cachedCats) ? cachedCats : []).forEach((c) => {
            if (c?.id && c?.label) customCatMap.set(String(c.id), String(c.label));
          });
        } catch {}
        if (Array.isArray(customDocCats)) {
          customDocCats.forEach((c) => {
            if (c?.id && c?.label) customCatMap.set(String(c.id), String(c.label));
          });
        }

        // A. BÀI TẬP (ASSIGNMENTS) — CHỈ ĐÚNG LỚP ĐƯỢC GIAO
        assignments.forEach((asg) => {
          if (!asg || asg.isHidden) return;
          if (!doesAssignmentMatchStudent(asg, studentProfile)) return;
          if (hasIdentifierMatch(asg.submissions, studentProfile.identifiers)) return;

          const asgTime = parseValidTimestamp(asg.createdAt, asg.assignedAt, asg.id);
          if (asgTime > 0 && nowMs - asgTime <= SEVEN_DAYS_MS) {
            notifs.push({
              id: `asg_${asg.id}`,
              type: 'assignment',
              title: `Bài tập mới: ${asg.title}`,
              desc: `Lớp ${asg.className || studentProfile.className || ''} • Giáo viên vừa giao bài tập.`,
              deadlineText: asg.deadline ? formatDeadline(asg.deadline) : null,
              createdAt: asgTime,
              link: '/assignments',
              targetState: { targetAssignmentId: asg.id, targetClassId: asg.classId },
            });
          }
        });

        // B. ĐỀ THI THỬ (EXAMS) — THEO KHỐI (ĐGNL/VACT & THPTQG -> KHỐI 12)
        exams.forEach((exam) => {
          if (!exam || exam.isPublished === false || exam.isHidden) return;
          if (!doesExamMatchStudent(exam, studentProfile)) return;
          if (submittedExamIds.has(exam.id)) return;

          const examTime = parseValidTimestamp(exam.createdAt, exam.id);
          if (examTime > 0 && nowMs - examTime <= SEVEN_DAYS_MS) {
            const gradeTag = exam.grade ? String(exam.grade).replace('grade-', '').toUpperCase() : (studentProfile.grade || '');
            notifs.push({
              id: `exam_${exam.id}`,
              type: 'exam',
              title: `Đề thi mới: ${exam.title}`,
              desc: `${gradeTag ? `${gradeTag} • ` : ''}Thời gian làm bài: ${exam.duration || 45} phút.`,
              deadlineText: exam.deadline ? formatDeadline(exam.deadline) : null,
              createdAt: examTime,
              link: '/exams',
              targetState: { targetExamId: exam.id },
            });
          }
        });

        // B2. PHÒNG THI TRỰC TUYẾN ĐANG MỞ (LIVE ROOMS) — ĐÚNG LỚP HOẶC TẤT CẢ
        (activeRooms || []).forEach((rm) => {
          if (!rm || rm.status !== 'active') return;
          if (!doesRoomMatchStudent(rm, studentProfile)) return;
          if (hasIdentifierMatch(rm.students_attempted, studentProfile.identifiers)) return;

          const rmTime = parseValidTimestamp(rm.created_at, rm.id);
          if (rmTime > 0 && nowMs - rmTime <= SEVEN_DAYS_MS) {
            notifs.push({
              id: `live_room_${rm.id}`,
              type: 'exam',
              title: `🟢 Phòng thi đang mở: ${rm.exam_title}`,
              desc: `Thời gian làm bài: ${rm.duration || 45} phút • Bấm để vào thi ngay!`,
              deadlineText: null,
              createdAt: rmTime,
              link: `/exams?room=${rm.id}`,
            });
          }
        });

        // C. TÀI LIỆU (DOCUMENTS) — THEO KHỐI, SỔ TAY CHO CẢ 3 KHỐI, ĐGNL CHO KHỐI 12
        documents.forEach((doc) => {
          if (!doc || !doesDocMatchStudent(doc, studentProfile, customCatMap)) return;

          const docTime = parseValidTimestamp(doc.createdAt, doc.id);
          if (docTime > 0 && nowMs - docTime <= SEVEN_DAYS_MS) {
            notifs.push({
              id: `doc_${doc.id}`,
              type: 'document',
              title: `Tài liệu mới: ${doc.title}`,
              desc: doc.subject ? `Chuyên đề: ${doc.subject}` : 'Giáo viên vừa thêm tài liệu mới.',
              deadlineText: null,
              createdAt: docTime,
              link: '/documents',
              isDoc: true,
              driveLink: doc.driveLink,
            });
          }
        });
      }

      // Lọc bỏ thông báo đã xóa & chống lặp
      const uniqueNotifs = new Map();
      notifs.forEach((item) => {
        if (!deletedSet.has(item.id) && !uniqueNotifs.has(item.id)) {
          uniqueNotifs.set(item.id, item);
        }
      });

      const finalNotifs = Array.from(uniqueNotifs.values()).sort((a, b) => b.createdAt - a.createdAt);

      if (isStudent && currentStudentId) {
        const todayStart = new Date(nowMs).setHours(0, 0, 0, 0);
        finalNotifs.unshift({
          id: 'daily_review_pinned',
          type: 'daily_review',
          title: '📌 Ôn tập mỗi ngày',
          desc: 'Nhấn vào đây để làm các câu hỏi ôn tập chuyên đề hôm nay nhé!',
          deadlineText: null,
          createdAt: todayStart,
          link: '/',
          targetState: { action: 'startDailyReview' },
          isPinned: true,
        });
      }

      setNowTick(nowMs);
      setNotifications(finalNotifs);

      const readSet = getReadIdSet();
      const unread = finalNotifs.filter((n) => !n.isPinned && !readSet.has(n.id)).length;
      setUnreadCount(unread);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  }, [currentStudentId, getDeletedKey, getReadIdSet, isStudent, isTeacher, readStoredIdList]);

  useEffect(() => {
    const scheduleFetch = () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        fetchNotifications();
      }, 100);
    };

    fetchNotifications();
    const timeTick = setInterval(() => setNowTick(Date.now()), 60000);

    const unsubDocs = subscribeToDocuments(scheduleFetch);
    const unsubExams = subscribeToExams(scheduleFetch);
    const unsubExamRooms = subscribeToExamRooms(scheduleFetch);
    const unsubNotices = subscribeToNotices(scheduleFetch);
    const unsubAssignments = subscribeToAssignments(scheduleFetch);
    const unsubClasses = subscribeToClasses(scheduleFetch);

    const handleVisible = createFocusVisibilityHandler(() => {
      setNowTick(Date.now());
      scheduleFetch();
    }, 60000);
    const handleStorage = (e) => {
      if (
        e.key === 'edumanager_notices' ||
        e.key === 'edumanager_exams_data_v8' ||
        e.key === 'edumanager_class_assignments_v2' ||
        e.key === 'edumanager_teacher_documents' ||
        e.key === 'edumanager_online_exam_rooms'
      ) {
        scheduleFetch();
      }
    };

    window.addEventListener('documents_updated', scheduleFetch);
    window.addEventListener('exams_updated', scheduleFetch);
    window.addEventListener('exam_rooms_updated', scheduleFetch);
    window.addEventListener('notices_updated', scheduleFetch);
    window.addEventListener('assignments_updated', scheduleFetch);
    window.addEventListener('classes_updated', scheduleFetch);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleVisible);
    document.addEventListener('visibilitychange', handleVisible);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      clearInterval(timeTick);
      unsubDocs();
      unsubExams();
      unsubExamRooms();
      unsubNotices();
      unsubAssignments();
      unsubClasses();
      window.removeEventListener('documents_updated', scheduleFetch);
      window.removeEventListener('exams_updated', scheduleFetch);
      window.removeEventListener('exam_rooms_updated', scheduleFetch);
      window.removeEventListener('notices_updated', scheduleFetch);
      window.removeEventListener('assignments_updated', scheduleFetch);
      window.removeEventListener('classes_updated', scheduleFetch);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleVisible);
      document.removeEventListener('visibilitychange', handleVisible);
    };
  }, [fetchNotifications]);

  const handleOpenDropdown = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      const readSet = getReadIdSet();
      const newlyRead = new Set(
        notifications.filter((n) => !n.isPinned && !readSet.has(n.id)).map((n) => n.id)
      );
      setSessionUnreadIds(newlyRead);
      persistReadIds(notifications.map((n) => n.id));
      setUnreadCount(0);
    } else {
      setSessionUnreadIds(new Set());
    }
  };

  const handleNotificationClick = (notif) => {
    persistReadIds([notif.id]);
    setIsOpen(false);
    setSessionUnreadIds(new Set());
    if (notif.isDoc && notif.driveLink) {
      window.open(notif.driveLink, '_blank');
    } else if (notif.link) {
      navigate(notif.link, { state: notif.targetState });
    }
  };

  const handleDeleteNotification = (e, id) => {
    e.stopPropagation();
    addDeletedNotifId(id);
  };

  const hasDeletableNotifs = notifications.some((n) => !n.isPinned);

  return (
    <div className="notification-container" ref={dropdownRef}>
      <button
        className="bell-btn group"
        onClick={handleOpenDropdown}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        title="Thông báo"
      >
        <AnimatedIcon defaultIcon={I_Bell} hoverIcon={I_BellRing} size={20} isHoveredExternal={isOpen || isHovered || unreadCount > 0} />
        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              className="notification-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => {
                setIsOpen(false);
                setSessionUnreadIds(new Set());
              }}
            />
            <motion.div
              className="notification-dropdown"
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="notification-header">
                <h3>Thông báo</h3>
                <button onClick={handleMarkAllAsRead}>Đánh dấu đã đọc</button>
              </div>

              {notifications.length === 0 ? (
                <div className="notification-empty">
                  Bạn không có thông báo nào.
                </div>
              ) : (
                <ul className="notification-list">
                  {notifications.map((notif) => (
                    <li
                      key={notif.id}
                      className={`notification-item ${sessionUnreadIds.has(notif.id) ? 'unread' : ''}`}
                      onClick={() => handleNotificationClick(notif)}
                    >
                      <div className={`notification-icon ${notif.type}`}>
                        {notif.type === 'notice' ? <MessageSquare size={16} /> :
                         notif.type === 'assignment' ? <CheckSquare size={16} /> :
                         notif.type === 'exam' ? <FileText size={16} /> :
                         notif.type === 'daily_review' ? <Target size={16} /> :
                         <BookOpen size={16} />}
                      </div>
                      <div className="notification-content">
                        <div className="notification-top">
                          <h4 className="notification-title" title={notif.title}>{notif.title}</h4>
                          <span className="notification-created-time">{formatNotifTime(notif.createdAt, nowTick)}</span>
                        </div>
                        <p className="notification-desc">{notif.desc}</p>
                        {notif.deadlineText && (
                          <span className="notification-deadline">{notif.deadlineText}</span>
                        )}
                      </div>
                      {!notif.isPinned && (
                        <button
                          className="delete-notif-btn"
                          onClick={(e) => handleDeleteNotification(e, notif.id)}
                          title="Xóa thông báo này"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {hasDeletableNotifs && (
                <div className="notification-footer">
                  <button className="clear-all-notifs-btn" onClick={handleClearAllNotifications}>
                    <Trash2 size={13} /> Xóa tất cả thông báo
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default React.memo(NotificationBell);
