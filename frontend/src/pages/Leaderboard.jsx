import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, LayoutGroup } from 'framer-motion';
import {
  Trophy,
  Medal,
  Star,
  Filter,
  Flame,
  Award,
  Users,
  RefreshCw,
  ArrowUpDown,
  CheckCircle2,
} from 'lucide-react';
import { Search as I_Search, ScanSearch as I_ScanSearch } from 'lucide';
import AnimatedIcon from '../components/AnimatedIcon';
import { useRole } from '../context/RoleContext';
import StudentName from '../components/StudentName';
import EmojiRankIcon from '../components/EmojiRankIcon';
import { getClasses, getDisplayStudentCode } from '../services/classService';
import { getAllExamSessions, getAllGamification } from '../services/examService';
import { calculateRank } from '../utils/rankUtils';
import { BADGES_CONFIG, parseUserBadges } from '../utils/badgeUtils';
import {
  getAllAppearances,
  getCachedAppearances,
  getFrameStyle,
  getProfileAppearance,
  subscribeToAppearances,
} from '../utils/avatarUtils';
import './Leaderboard.css';

const loadCachedClasses = () => {
  try {
    const v2 = localStorage.getItem('edumanager_classes_data_v2');
    if (v2) {
      const parsed = JSON.parse(v2);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    const legacy = localStorage.getItem('edumanager_classes_data');
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
};

const buildStudentExamStats = (sessionsByExam, localHistory) => {
  const stats = {};
  const ensure = (sid) => {
    if (!stats[sid]) {
      stats[sid] = { examIds: new Set(), attempts: 0, scoreSum: 0, scoredCount: 0 };
    }
    return stats[sid];
  };

  if (sessionsByExam && typeof sessionsByExam === 'object') {
    for (const [examId, list] of Object.entries(sessionsByExam)) {
      if (!Array.isArray(list)) continue;
      for (const s of list) {
        if (!s?.studentId) continue;
        const entry = ensure(s.studentId);
        entry.examIds.add(examId);
        entry.attempts += 1;
        if (typeof s.score === 'number' && !Number.isNaN(s.score)) {
          entry.scoreSum += s.score;
          entry.scoredCount += 1;
        }
      }
    }
  }

  if (localHistory && typeof localHistory === 'object') {
    for (const [studentId, examsMap] of Object.entries(localHistory)) {
      if (!examsMap || typeof examsMap !== 'object') continue;
      const entry = ensure(studentId);
      for (const [examId, payload] of Object.entries(examsMap)) {
        const hadExam = entry.examIds.has(examId);
        entry.examIds.add(examId);
        if (!hadExam) {
          const arr = Array.isArray(payload) ? payload : [payload];
          entry.attempts += arr.length;
          for (const item of arr) {
            if (typeof item?.score === 'number' && !Number.isNaN(item.score)) {
              entry.scoreSum += item.score;
              entry.scoredCount += 1;
            }
          }
        }
      }
    }
  }

  const normalized = {};
  for (const [sid, val] of Object.entries(stats)) {
    normalized[sid] = {
      completedCount: val.examIds.size,
      attemptCount: val.attempts,
      avgScore: val.scoredCount > 0 ? Number((val.scoreSum / val.scoredCount).toFixed(1)) : null,
    };
  }
  return normalized;
};

const getDiligenceProfile = (streak, completedCount) => {
  const score = streak * 2 + completedCount * 3;
  if (streak >= 14 || completedCount >= 12) {
    return { label: 'Xuất sắc', score, color: '#047857', bg: '#dcfce7', border: '#86efac' };
  }
  if (streak >= 7 || completedCount >= 6) {
    return { label: 'Rất siêng', score, color: '#1d4ed8', bg: '#dbeafe', border: '#93c5fd' };
  }
  if (streak >= 3 || completedCount >= 2) {
    return { label: 'Siêng năng', score, color: '#b45309', bg: '#fef3c7', border: '#fcd34d' };
  }
  if (streak >= 1 || completedCount >= 1) {
    return { label: 'Đều đặn', score, color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' };
  }
  return { label: 'Chưa tích cực', score: 0, color: '#64748b', bg: '#f8fafc', border: '#e2e8f0' };
};

const formatDateShort = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
};

const pickDefaultClassId = (list, isTeacher, currentStudentId) => {
  if (!Array.isArray(list) || list.length === 0) return '';
  if (!isTeacher && currentStudentId) {
    const matched = list.find((cls) => (cls.students || []).some((s) => s.id === currentStudentId));
    if (matched) return matched.id;
  }
  return list[0].id;
};

const Leaderboard = () => {
  const { isTeacher, currentStudentId } = useRole();
  const [classes, setClasses] = useState(() => loadCachedClasses());
  const [selectedClassId, setSelectedClassId] = useState(() =>
    pickDefaultClassId(loadCachedClasses(), isTeacher, currentStudentId)
  );
  const [examStatsByStudent, setExamStatsByStudent] = useState({});
  const [gamificationMap, setGamificationMap] = useState({});
  const [appearancesMap, setAppearancesMap] = useState(() => getCachedAppearances());
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('xp');
  const [loading, setLoading] = useState(true);

  const syncLeaderboardData = useCallback(
    async (forceSync = true, isActive = () => true) => {
      let localHistory = {};
      try {
        localHistory = JSON.parse(localStorage.getItem('edumanager_completed_exams') || '{}');
      } catch {
        localHistory = {};
      }

      try {
        const [freshClasses, gamiAll, sessionsByExam, freshAppearances] = await Promise.all([
          getClasses(forceSync),
          getAllGamification(),
          getAllExamSessions(),
          getAllAppearances(forceSync),
        ]);
        if (!isActive()) return;

        const cached = loadCachedClasses();
        const finalClasses =
          Array.isArray(freshClasses) && freshClasses.length > 0 ? freshClasses : cached;
        setClasses(finalClasses);
        setGamificationMap(gamiAll || {});
        if (freshAppearances) setAppearancesMap(freshAppearances);
        setExamStatsByStudent(buildStudentExamStats(sessionsByExam, localHistory));

        if (finalClasses.length > 0) {
          setSelectedClassId((prev) => {
            if (prev === 'ALL' && isTeacher) return 'ALL';
            if (prev && finalClasses.some((c) => c.id === prev)) return prev;
            return pickDefaultClassId(finalClasses, isTeacher, currentStudentId);
          });
        }
      } catch (err) {
        console.error('[Leaderboard] load error:', err);
      } finally {
        if (isActive()) setLoading(false);
      }
    },
    [isTeacher, currentStudentId]
  );

  const handleRefresh = () => {
    setLoading(true);
    syncLeaderboardData(true);
  };

  useEffect(() => {
    let active = true;
    syncLeaderboardData(true, () => active);

    const refreshAppearances = async () => {
      const map = await getAllAppearances(true);
      if (active && map) setAppearancesMap(map);
    };
    const unsubAppearances = subscribeToAppearances(refreshAppearances);
    const handleLocalAvatar = () => {
      setAppearancesMap(getCachedAppearances());
      refreshAppearances();
    };
    const handleFocus = () => {
      if (document.visibilityState === 'visible') refreshAppearances();
    };

    window.addEventListener('avatar_updated', handleLocalAvatar);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    const pollId = setInterval(() => {
      if (!document.hidden) refreshAppearances();
    }, 15000);

    return () => {
      active = false;
      unsubAppearances();
      window.removeEventListener('avatar_updated', handleLocalAvatar);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
      clearInterval(pollId);
    };
  }, [syncLeaderboardData]);

  const activeClass = useMemo(() => {
    if (selectedClassId === 'ALL' && isTeacher && classes.length > 0) {
      const mergedStudents = [];
      const seenIds = new Set();
      for (const cls of classes) {
        for (const st of cls.students || []) {
          if (!seenIds.has(st.id)) {
            seenIds.add(st.id);
            mergedStudents.push({ ...st, className: cls.name, classId: cls.id });
          }
        }
      }
      return {
        id: 'ALL',
        name: 'Tất cả các lớp',
        schoolFullName: `${classes.length} lớp học`,
        students: mergedStudents,
      };
    }
    return classes.find((c) => c.id === selectedClassId) || classes[0] || null;
  }, [classes, selectedClassId, isTeacher]);

  const rankedStudents = useMemo(() => {
    if (!activeClass || !activeClass.students) return [];

    const enriched = activeClass.students.map((student) => {
      const stats = examStatsByStudent[student.id] || {
        completedCount: 0,
        attemptCount: 0,
        avgScore: null,
      };
      const gami = gamificationMap[student.id] || { xp: 0, streak: 0, badges: [] };
      const xp = gami.xp || 0;
      const streak = gami.streak || 0;
      const rankInfo = calculateRank(xp);

      const parsedBadges = parseUserBadges(gami.badges || []);
      const badgeDetails = BADGES_CONFIG.map((b) => ({
        ...b,
        ...parsedBadges[b.id],
      }));
      const unlockedBadges = badgeDetails.filter((b) => b.unlocked);
      const inProgressBadges = badgeDetails.filter((b) => !b.unlocked && b.progress > 0);
      const diligence = getDiligenceProfile(streak, stats.completedCount);
      const lastActiveStr = formatDateShort(gami.lastActiveDate || gami.lastLoginDate);

      return {
        ...student,
        displayCode: getDisplayStudentCode(student, activeClass.id),
        completedCount: stats.completedCount,
        attemptCount: stats.attemptCount,
        avgScore: stats.avgScore,
        xp,
        streak,
        rankInfo,
        badgeDetails,
        unlockedBadges,
        inProgressBadges,
        diligence,
        lastActiveStr,
      };
    });

    enriched.sort((a, b) => {
      if (sortBy === 'diligence') {
        if (b.diligence.score !== a.diligence.score) return b.diligence.score - a.diligence.score;
        if (b.streak !== a.streak) return b.streak - a.streak;
        if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
        return b.xp - a.xp;
      }
      if (sortBy === 'badges') {
        if (b.unlockedBadges.length !== a.unlockedBadges.length) {
          return b.unlockedBadges.length - a.unlockedBadges.length;
        }
        if (b.xp !== a.xp) return b.xp - a.xp;
        return (a.name || '').localeCompare(b.name || '');
      }
      if (sortBy === 'name') {
        return (a.name || '').localeCompare(b.name || '', 'vi');
      }
      if (b.xp !== a.xp) return b.xp - a.xp;
      if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
      if (b.streak !== a.streak) return b.streak - a.streak;
      return (a.name || '').localeCompare(b.name || '', 'vi');
    });

    let currentRank = 1;
    let prevKey = null;
    let tieCount = 0;

    return enriched.map((student, index) => {
      const key =
        sortBy === 'diligence'
          ? `${student.diligence.score}-${student.streak}-${student.completedCount}`
          : sortBy === 'badges'
            ? `${student.unlockedBadges.length}-${student.xp}`
            : `${student.xp}-${student.completedCount}`;
      if (key !== prevKey) {
        currentRank = currentRank + tieCount;
        prevKey = key;
        tieCount = 1;
        if (index === 0) currentRank = 1;
      } else {
        tieCount++;
      }
      return {
        ...student,
        rank: sortBy === 'name' ? index + 1 : currentRank,
      };
    });
  }, [activeClass, examStatsByStudent, gamificationMap, sortBy]);

  const classSummary = useMemo(() => {
    const totalStudents = rankedStudents.length;
    const diligentCount = rankedStudents.filter(
      (s) => s.streak >= 3 || s.completedCount >= 2
    ).length;
    const totalCompleted = rankedStudents.reduce((sum, s) => sum + s.completedCount, 0);
    const totalUnlockedBadges = rankedStudents.reduce(
      (sum, s) => sum + s.unlockedBadges.length,
      0
    );
    return { totalStudents, diligentCount, totalCompleted, totalUnlockedBadges };
  }, [rankedStudents]);

  const filteredRankings = useMemo(() => {
    if (!searchTerm.trim()) return rankedStudents;
    const q = searchTerm.trim().toLowerCase();
    return rankedStudents.filter(
      (s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.displayCode || s.id || '').toLowerCase().includes(q) ||
        (s.rankInfo?.currentRank?.name || '').toLowerCase().includes(q) ||
        (s.className || '').toLowerCase().includes(q)
    );
  }, [rankedStudents, searchTerm]);

  const getRankBadge = (rank) => {
    switch (rank) {
      case 1:
        return (
          <div className="rank-badge gold">
            <Trophy size={15} /> Hạng 1
          </div>
        );
      case 2:
        return (
          <div className="rank-badge silver">
            <Medal size={15} /> Hạng 2
          </div>
        );
      case 3:
        return (
          <div className="rank-badge bronze">
            <Medal size={15} /> Hạng 3
          </div>
        );
      default:
        return <div className="rank-badge normal">#{rank}</div>;
    }
  };

  const podiumFirst = rankedStudents.find((s) => s.rank === 1);
  const podiumSecond = rankedStudents.find((s) => s.rank === 2);
  const podiumThird = rankedStudents.find((s) => s.rank === 3);

  return (
    <div className="leaderboard-page">
      <div className="leaderboard-header">
        <div className="title-area">
          <h1>
            <Star className="text-primary" size={28} />
            BẢNG XẾP HẠNG HỌC TẬP
          </h1>
        </div>

        <div className="header-controls">
          {isTeacher && classes.length > 0 && (
            <div className="class-selector">
              <Filter size={16} className="text-gray-500" />
              <select
                className="input"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                {classes.length > 1 && (
                  <option value="ALL">Tất cả các lớp ({classes.length} lớp)</option>
                )}
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.students?.length || 0} HS)
                    {cls.schoolFullName ? ` — ${cls.schoolFullName}` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            className="refresh-btn"
            onClick={handleRefresh}
            disabled={loading}
            title="Đồng bộ lại dữ liệu mới nhất"
          >
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
            <span>{loading ? 'Đang tải...' : 'Làm mới'}</span>
          </button>
        </div>
      </div>

      {/* Quick Class Pills for Teacher */}
      {isTeacher && classes.length > 0 && (
        <LayoutGroup id="leaderboard-class-pills">
          <div className="class-pills-bar">
            {classes.length > 1 && (
              <button
                type="button"
                className={`class-pill-btn ${selectedClassId === 'ALL' ? 'active' : ''}`}
                onClick={() => setSelectedClassId('ALL')}
              >
                {selectedClassId === 'ALL' && (
                  <motion.span
                    layoutId="leaderboard-class-pill-bg"
                    className="class-pill-active-bg"
                    transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.72 }}
                  />
                )}
                <span className="class-pill-label">Tất cả các lớp</span>
                <span className="class-pill-count">
                  {classes.reduce((sum, c) => sum + (c.students?.length || 0), 0)} HS
                </span>
              </button>
            )}
            {classes.map((cls) => {
              const isSelected = selectedClassId === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  className={`class-pill-btn ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedClassId(cls.id)}
                  title={cls.schoolFullName || cls.school || cls.name}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="leaderboard-class-pill-bg"
                      className="class-pill-active-bg"
                      transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.72 }}
                    />
                  )}
                  <span className="class-pill-label">{cls.name}</span>
                  <span className="class-pill-count">{cls.students?.length || 0} HS</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      )}

      {loading && classes.length === 0 ? (
        <div className="empty-state">
          <h3>Đang tải dữ liệu lớp học và xếp hạng...</h3>
        </div>
      ) : !activeClass ? (
        <div className="empty-state">
          <h3>Không tìm thấy dữ liệu lớp học</h3>
          <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
            Hãy tạo lớp học và thêm danh sách học sinh trong mục Lớp học để hiển thị bảng xếp hạng.
          </p>
        </div>
      ) : (
        <motion.div
          key={selectedClassId}
          className="leaderboard-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Class Summary KPIs */}
          {isTeacher && (
            <div className="leaderboard-kpi-grid">
              <div className="kpi-card">
                <div className="kpi-icon blue">
                  <Users size={20} />
                </div>
                <div>
                  <div className="kpi-label">Sĩ số ({activeClass.name})</div>
                  <div className="kpi-value">{classSummary.totalStudents} học sinh</div>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-icon orange">
                  <Flame size={20} />
                </div>
                <div>
                  <div className="kpi-label">Học sinh siêng năng</div>
                  <div className="kpi-value">
                    {classSummary.diligentCount}/{classSummary.totalStudents} HS
                  </div>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-icon green">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <div className="kpi-label">Tổng bài đã hoàn thành</div>
                  <div className="kpi-value">{classSummary.totalCompleted} bài</div>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-icon purple">
                  <Award size={20} />
                </div>
                <div>
                  <div className="kpi-label">Tổng huy hiệu đã đạt</div>
                  <div className="kpi-value">{classSummary.totalUnlockedBadges} huy hiệu</div>
                </div>
              </div>
            </div>
          )}

          {/* Top 3 Podium */}
          {rankedStudents.length > 0 && !searchTerm && sortBy === 'xp' && (
            <div className="podium-container">
              {podiumSecond && (() => {
                const app = appearancesMap[podiumSecond.id];
                return (
                <div className="podium-item silver">
                  <div className="podium-avatar" style={app?.avatar ? { background: 'white', ...getFrameStyle(app.frame) } : undefined}>
                    {app?.avatar ? (
                      <>
                        <img src={app.avatar} alt={podiumSecond.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                        <span style={{ position: 'absolute', right: '-4px', bottom: '-4px', background: 'white', borderRadius: '50%', padding: '1px', boxShadow: '0 1px 4px rgba(0,0,0,0.2)' }}>
                          <EmojiRankIcon rank={podiumSecond.rankInfo.currentRank} size={20} />
                        </span>
                      </>
                    ) : (
                      <EmojiRankIcon rank={podiumSecond.rankInfo.currentRank} size={44} />
                    )}
                  </div>
                  <div className="podium-name">
                    <StudentName studentId={podiumSecond.id} name={podiumSecond.name} showRank={false} />
                  </div>
                  <div className="podium-rank-title">{podiumSecond.rankInfo.currentRank.name}</div>
                  <div className="podium-score" style={{ color: '#ca8a04' }}>
                    {podiumSecond.xp} XP · 🔥 {podiumSecond.streak}d
                  </div>
                  <div className="podium-step step-2">2</div>
                </div>
                );
              })()}

              {podiumFirst && (() => {
                const app = appearancesMap[podiumFirst.id];
                return (
                <div className="podium-item gold">
                  <div className="podium-avatar" style={app?.avatar ? { background: 'white', ...getFrameStyle(app.frame) } : undefined}>
                    {app?.avatar ? (
                      <>
                        <img src={app.avatar} alt={podiumFirst.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                        <span style={{ position: 'absolute', right: '-4px', bottom: '-4px', background: 'white', borderRadius: '50%', padding: '1px', boxShadow: '0 1px 4px rgba(0,0,0,0.2)' }}>
                          <EmojiRankIcon rank={podiumFirst.rankInfo.currentRank} size={22} />
                        </span>
                      </>
                    ) : (
                      <EmojiRankIcon rank={podiumFirst.rankInfo.currentRank} size={50} />
                    )}
                    <Trophy className="crown-icon" size={20} />
                  </div>
                  <div className="podium-name">
                    <StudentName studentId={podiumFirst.id} name={podiumFirst.name} showRank={false} />
                  </div>
                  <div className="podium-rank-title">{podiumFirst.rankInfo.currentRank.name}</div>
                  <div className="podium-score" style={{ color: '#ca8a04' }}>
                    {podiumFirst.xp} XP · 🔥 {podiumFirst.streak}d
                  </div>
                  <div className="podium-step step-1">1</div>
                </div>
                );
              })()}

              {podiumThird && (() => {
                const app = appearancesMap[podiumThird.id];
                return (
                <div className="podium-item bronze">
                  <div className="podium-avatar" style={app?.avatar ? { background: 'white', ...getFrameStyle(app.frame) } : undefined}>
                    {app?.avatar ? (
                      <>
                        <img src={app.avatar} alt={podiumThird.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                        <span style={{ position: 'absolute', right: '-4px', bottom: '-4px', background: 'white', borderRadius: '50%', padding: '1px', boxShadow: '0 1px 4px rgba(0,0,0,0.2)' }}>
                          <EmojiRankIcon rank={podiumThird.rankInfo.currentRank} size={20} />
                        </span>
                      </>
                    ) : (
                      <EmojiRankIcon rank={podiumThird.rankInfo.currentRank} size={44} />
                    )}
                  </div>
                  <div className="podium-name">
                    <StudentName studentId={podiumThird.id} name={podiumThird.name} showRank={false} />
                  </div>
                  <div className="podium-rank-title">{podiumThird.rankInfo.currentRank.name}</div>
                  <div className="podium-score" style={{ color: '#ca8a04' }}>
                    {podiumThird.xp} XP · 🔥 {podiumThird.streak}d
                  </div>
                  <div className="podium-step step-3">3</div>
                </div>
                );
              })()}
            </div>
          )}

          {/* Toolbar */}
          <div className="toolbar">
            <div className="search-box group">
              <AnimatedIcon
                defaultIcon={I_Search}
                hoverIcon={I_ScanSearch}
                size={16}
                className="text-gray-400 group-focus-within:text-indigo-500 transition-colors"
              />
              <input
                type="text"
                className="input"
                placeholder="Tìm theo tên, mã HS, danh hiệu..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="toolbar-right">
              <div className="sort-control">
                <ArrowUpDown size={15} className="text-gray-500" />
                <select
                  className="input"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sắp xếp theo"
                >
                  <option value="xp">Sắp xếp: Kinh nghiệm (XP)</option>
                  <option value="diligence">Sắp xếp: Độ siêng cao nhất</option>
                  <option value="badges">Sắp xếp: Nhiều huy hiệu nhất</option>
                  <option value="name">Sắp xếp: Tên A → Z</option>
                </select>
              </div>
              <div className="total-info">
                Hiển thị: <strong>{filteredRankings.length}/{activeClass.students?.length || 0} HS</strong>
              </div>
            </div>
          </div>

          {/* Student Rankings Table */}
          <div className="ranking-list">
            {filteredRankings.length > 0 ? (
              <div className="table-responsive">
                <table className="ranking-table">
                  <thead>
                    <tr>
                      <th style={{ width: '130px', whiteSpace: 'nowrap' }}>Thứ Hạng</th>
                      <th>Học Sinh</th>
                      <th style={{ width: '210px' }}>Danh Hiệu</th>
                      <th style={{ width: '220px' }}>Độ Siêng</th>
                      <th style={{ width: '120px', textAlign: 'center' }}>Kinh Nghiệm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRankings.map((student) => {
                      const isMe = !isTeacher && student.id === currentStudentId;
                      const currentRank = student.rankInfo.currentRank;
                      return (
                        <tr key={student.id} className={isMe ? 'my-row-highlight' : ''}>
                          <td>{getRankBadge(student.rank)}</td>
                          <td>
                            <div className="student-cell">
                              {(() => {
                                const studentApp =
                                  appearancesMap[student.id] ||
                                  (isMe ? getProfileAppearance({ isTeacher: false, studentId: student.id }) : null);
                                if (studentApp?.avatar) {
                                  return (
                                    <div
                                      className="student-mini-avatar"
                                      style={{
                                        overflow: 'hidden',
                                        background: 'white',
                                        ...getFrameStyle(studentApp.frame),
                                      }}
                                    >
                                      <img
                                        src={studentApp.avatar}
                                        alt={student.name}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                                      />
                                    </div>
                                  );
                                }
                                return (
                                  <div className="student-mini-avatar">
                                    {student.name
                                      ? student.name.charAt(student.name.lastIndexOf(' ') + 1) ||
                                        student.name.charAt(0)
                                      : 'H'}
                                  </div>
                                );
                              })()}
                              <div className="student-meta">
                                <div className="student-name-line">
                                  <StudentName
                                    studentId={student.id}
                                    name={student.name}
                                    showRank={false}
                                    style={{
                                      fontWeight: isMe ? '700' : '600',
                                      color: isMe ? '#1e40af' : 'inherit',
                                    }}
                                  />
                                  {isMe && <span className="me-pill">Bạn</span>}
                                  {student.className && (
                                    <span className="student-class-chip">{student.className}</span>
                                  )}
                                </div>
                                <div className="student-id-sub">
                                  {isTeacher || isMe ? `Mã HS: ${student.displayCode}` : 'Mã HS đã ẩn'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="rank-title-cell">
                              <EmojiRankIcon rank={currentRank} size={30} />
                              <span
                                className="rank-title-pill"
                                style={{
                                  backgroundColor: currentRank.bg,
                                  color: 'var(--text-primary)',
                                  borderColor: currentRank.color,
                                }}
                              >
                                {currentRank.name}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className="diligence-cell">
                              <div className="diligence-top">
                                <span
                                  className="diligence-pill"
                                  style={{
                                    backgroundColor: student.diligence.bg,
                                    color: student.diligence.color,
                                    borderColor: student.diligence.border,
                                  }}
                                >
                                  {student.diligence.label}
                                </span>
                                <span
                                  className={`streak-mini-pill ${student.streak >= 2 ? 'hot' : ''}`}
                                  title={`${student.streak} ngày đăng nhập/làm bài liên tiếp`}
                                >
                                  <Flame size={13} />
                                  {student.streak} ngày
                                </span>
                              </div>
                              <div className="diligence-sub">
                                <span>{student.completedCount} đề hoàn thành</span>
                                {student.lastActiveStr && <span>· Gần nhất {student.lastActiveStr}</span>}
                              </div>
                            </div>
                          </td>
                          <td style={{ textAlign: 'center', fontWeight: '800', color: '#ca8a04' }}>
                            {student.xp}{' '}
                            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#ca8a04' }}>
                              XP
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                Không tìm thấy học sinh nào phù hợp.
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Leaderboard;
