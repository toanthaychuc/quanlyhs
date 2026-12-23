import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { Swords } from 'lucide-react';
import { useRole } from '../../context/RoleContext';
import { getStageMeta, STAGE_COMPLETION_XP } from './constants/arenaConfig';
import { findTopicMeta, getArenaChapters, resolveCanonicalTopicId } from './constants/arenaCurriculum';
import { generateDrillQuestions } from './generators';
import { getTopicNodeMeta } from './utils/progressUtils';
import {
  getArenaQuestions,
  fetchCuratedTopicBank,
  getUserArenaProfile,
  saveUserArenaProfile,
  getUserTopicMasteryMap,
  updateTopicMasteryStage,
  recordQuestionAttempt,
  getUserAttempts,
  completeArenaSessionAndSync,
} from './services/arenaService';
import ArenaTopBar from './components/hub/ArenaTopBar';
import ArenaPathSidebar from './components/hub/ArenaPathSidebar';
import ArenaLessonPath from './components/hub/ArenaLessonPath';
import EmergencyRoom from './components/hub/EmergencyRoom';
import MiniExamPanel from './components/hub/MiniExamPanel';
import ArenaLeaderboard from './components/hub/ArenaLeaderboard';
import ArenaProfileModal from './components/hub/ArenaProfileModal';
import ArenaAdminPanel from './components/admin/ArenaAdminPanel';
import LessonPlayer from './components/player/LessonPlayer';
import './MathArena.css';

export default function MathArenaPage() {
  const location = useLocation();
  const { isTeacher, currentStudentId, currentUserEmail } = useRole();

  const isEnrolledStudent =
    !isTeacher &&
    Boolean(
      currentStudentId &&
        currentStudentId !== 'khach_tudolamde@gmail.com' &&
        String(currentStudentId).trim() !== ''
    );
  const isActualGuest = !isTeacher && !isEnrolledStudent;
  const effectiveUserId = isTeacher ? 'teacher_preview' : isEnrolledStudent ? currentStudentId : 'guest_local';

  const [selectedGrade, setSelectedGrade] = useState(null);
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const contentFocus = 'all';
  const [activeView, setActiveView] = useState('roadmap'); // roadmap | emergency | mini_exam | leaderboard | admin
  const [questions, setQuestions] = useState([]);
  const [curatedTopicQuestions, setCuratedTopicQuestions] = useState([]);
  const [profile, setProfile] = useState(null);
  const [masteryMap, setMasteryMap] = useState({});
  const [attempts, setAttempts] = useState([]);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Active Focus Mode session
  const [activeSession, setActiveSession] = useState(null);
  const deepLinkAppliedRef = useRef(false);

  const loadAllData = useCallback(async () => {
    const [qList, prof, mMap, attList] = await Promise.all([
      selectedGrade
        ? getArenaQuestions({ grade: selectedGrade, includeDrafts: isTeacher })
        : Promise.resolve([]),
      getUserArenaProfile(effectiveUserId, isActualGuest),
      getUserTopicMasteryMap(effectiveUserId, isActualGuest),
      getUserAttempts(effectiveUserId, isActualGuest),
    ]);
    setQuestions(qList);
    setProfile(prof);
    setMasteryMap(mMap);
    setAttempts(attList);
  }, [selectedGrade, effectiveUserId, isActualGuest, isTeacher]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Nạp bộ câu hỏi biên soạn chuẩn Duolingo (v2) theo đúng bài học đang chọn (0 byte Egress Supabase)
  useEffect(() => {
    if (!selectedTopicId) {
      setCuratedTopicQuestions([]);
      return;
    }
    let active = true;
    fetchCuratedTopicBank(selectedTopicId).then((list) => {
      if (active) setCuratedTopicQuestions(list);
    });
    return () => {
      active = false;
    };
  }, [selectedTopicId]);

  // Ưu tiên câu hỏi v2 của bài hiện tại thay cho câu hỏi đề thi cũ cứng nhắc
  const effectiveQuestions = React.useMemo(() => {
    if (!curatedTopicQuestions.length) return questions;
    const curatedTopicIds = new Set(curatedTopicQuestions.map((q) => q.topic_id));
    const filteredLegacy = questions.filter((q) => !curatedTopicIds.has(q.topic_id));
    return [...curatedTopicQuestions, ...filteredLegacy];
  }, [questions, curatedTopicQuestions]);

  const DEFAULT_LESSON_SIZE = 7;

  // Hỗ trợ query params (?grade=11&focus=ly_thuyet hoặc ?assign=g12-b1&stage=2&focus=all)
  const buildQuestionsForTopicStage = useCallback(
    (topic, stage, focusFilter = contentFocus) => {
      // Nếu có bộ v2 biên soạn chuẩn cho bài này thì ưu tiên đủ 7 câu đúng thứ tự sư phạm
      const isMainStageQuestion = (q) => !q.metadata?.node_role || q.metadata.node_role === 'stage';
      const curatedPool = curatedTopicQuestions.filter(
        (q) =>
          q.status === 'published' &&
          q.topic_id === topic.topicId &&
          Number(q.stage) === Number(stage) &&
          isMainStageQuestion(q) &&
          (focusFilter === 'all' || q.metadata?.content_focus === focusFilter)
      );
      if (curatedPool.length > 0) return curatedPool.slice(0, DEFAULT_LESSON_SIZE);

      const pool = effectiveQuestions.filter(
        (q) =>
          q.status === 'published' &&
          q.topic_id === topic.topicId &&
          Number(q.stage) === Number(stage) &&
          isMainStageQuestion(q) &&
          (focusFilter === 'all' || q.metadata?.content_focus === focusFilter)
      );
      if (pool.length >= DEFAULT_LESSON_SIZE) return pool.slice(0, DEFAULT_LESSON_SIZE);

      const need = Math.max(0, DEFAULT_LESSON_SIZE - pool.length);
      const generated = need > 0
        ? generateDrillQuestions({
            generatorIds: topic.generatorIds?.length ? topic.generatorIds : null,
            grade: topic.grade,
            stage: Math.min(3, stage),
            count: need,
            allowGradeFallback: false,
          })
        : [];
      return [...pool, ...generated].slice(0, DEFAULT_LESSON_SIZE);
    },
    [effectiveQuestions, curatedTopicQuestions, contentFocus]
  );

  useEffect(() => {
    if (deepLinkAppliedRef.current) return;
    const params = new URLSearchParams(location.search);
    const gradeParam = Number(params.get('grade'));
    const focusParam = params.get('focus');
    const assignTopicRaw = params.get('assign');

    if (!assignTopicRaw) {
      if ([10, 11, 12].includes(gradeParam)) {
        deepLinkAppliedRef.current = true;
        setSelectedGrade(gradeParam);
      }
      return;
    }

    const canonical = resolveCanonicalTopicId(assignTopicRaw);
    const topicMeta = findTopicMeta(canonical);
    if (!topicMeta) return;

    if (!selectedGrade || Number(selectedGrade) !== Number(topicMeta.grade)) {
      setSelectedGrade(topicMeta.grade);
      return;
    }

    if (questions.length === 0) return;

    deepLinkAppliedRef.current = true;
    const stage = Math.min(4, Math.max(1, Number(params.get('stage')) || 1));
    setSelectedChapterId(topicMeta.chapterId);
    setSelectedTopicId(topicMeta.topicId);
    const sessionQs = buildQuestionsForTopicStage(topicMeta, stage, focusParam || 'all');
    setActiveSession({
      sessionKey: `assign_${topicMeta.topicId}_s${stage}`,
      title: topicMeta.name,
      stageLabel: getStageMeta(stage).label,
      questions: sessionQs,
      mode: 'learn',
      topicId: topicMeta.topicId,
      stage,
    });
  }, [location.search, questions, selectedGrade, buildQuestionsForTopicStage]);

  const handleTogglePinChapter = async (chapterId) => {
    if (!profile) return;
    const prev = profile.pinned_topics || [];
    const next = prev.includes(chapterId)
      ? prev.filter((id) => id !== chapterId)
      : [chapterId, ...prev];
    const updated = await saveUserArenaProfile({ ...profile, pinned_topics: next }, isActualGuest);
    setProfile(updated);
  };

  const handleStartTopicStage = (topic, stage, customLabel = '') => {
    const sessionQs = buildQuestionsForTopicStage(topic, stage);
    const stageMeta = getStageMeta(stage);
    const { totalNodes, hasExtendedPack } = getTopicNodeMeta(topic.topicId, effectiveQuestions);
    setActiveSession({
      sessionKey: `topic_${topic.topicId}_s${stage}`,
      title: topic.name,
      stageLabel: customLabel || stageMeta.label,
      questions: sessionQs,
      mode: 'learn',
      topicId: topic.topicId,
      stage,
      nodeId: `stage-${stage}`,
      totalNodes,
      isExtendedPack: hasExtendedPack,
    });
  };

  const handleStartFormulaDrill = (topic, stage, customLabel = '') => {
    const safeStage = Math.min(3, stage || 1);
    const { totalNodes, hasExtendedPack } = getTopicNodeMeta(topic.topicId, effectiveQuestions);

    // 1. Ưu tiên bộ câu hỏi phản xạ biên soạn riêng cho node này (không trùng Tân binh / Tinh anh).
    const dedicatedDrillQs = effectiveQuestions.filter(
      (q) =>
        q.status === 'published' &&
        q.topic_id === topic.topicId &&
        q.metadata?.node_role === 'drill'
    );
    if (dedicatedDrillQs.length > 0) {
      setActiveSession({
        sessionKey: `drill_v2_${topic.topicId}_${Date.now()}`,
        title: topic.name,
        stageLabel: customLabel || '2. Ôn phản xạ nhanh',
        questions: dedicatedDrillQs,
        mode: 'learn',
        topicId: topic.topicId,
        stage: safeStage,
        nodeId: 'formula-drill',
        totalNodes,
        isExtendedPack: hasExtendedPack,
        isFormulaDrill: true,
      });
      return;
    }

    // 2. Nếu bài có generator công thức riêng (Oxyz, Tích phân, Mặt cầu...) thì sinh đúng bài đó.
    const hasLinkedGenerators = topic.generatorIds?.length > 0;
    const drillQs = hasLinkedGenerators
      ? generateDrillQuestions({
          generatorIds: topic.generatorIds,
          grade: topic.grade,
          stage: safeStage,
          count: DEFAULT_LESSON_SIZE,
          allowGradeFallback: false,
        })
      : [];

    if (drillQs.length > 0) {
      setActiveSession({
        sessionKey: `drill_${topic.topicId}_s${safeStage}_${Date.now()}`,
        title: topic.name,
        stageLabel: customLabel || `Luyện công thức · ${getStageMeta(safeStage).label}`,
        questions: drillQs,
        mode: 'learn',
        topicId: topic.topicId,
        stage: safeStage,
        nodeId: 'formula-drill',
        totalNodes,
        isExtendedPack: hasExtendedPack,
        isFormulaDrill: true,
      });
      return;
    }

    // 3. Fallback chỉ lấy câu đúng chủ đề bài học (ưu tiên không trùng bậc hiện tại).
    const topicPool = effectiveQuestions.filter(
      (q) =>
        q.status === 'published' &&
        q.topic_id === topic.topicId &&
        (!q.metadata?.node_role || q.metadata.node_role === 'stage')
    );
    const otherStagePool = topicPool.filter((q) => Number(q.stage) !== 1);
    const finalPool = (otherStagePool.length >= 3 ? otherStagePool : topicPool).slice(0, DEFAULT_LESSON_SIZE);

    setActiveSession({
      sessionKey: `reflex_${topic.topicId}_s${safeStage}_${Date.now()}`,
      title: topic.name,
      stageLabel: customLabel || 'Ôn phản xạ nhanh',
      questions: finalPool,
      mode: 'learn',
      topicId: topic.topicId,
      stage: safeStage,
      nodeId: 'formula-drill',
      totalNodes,
      isExtendedPack: hasExtendedPack,
      isFormulaDrill: true,
    });
  };

  const handleStartLeapfrog = (topic, customLabel = '') => {
    const { totalNodes, hasExtendedPack } = getTopicNodeMeta(topic.topicId, effectiveQuestions);
    const dedicatedLeapQs = effectiveQuestions.filter(
      (q) =>
        q.status === 'published' &&
        q.topic_id === topic.topicId &&
        q.metadata?.node_role === 'leapfrog'
    );
    const leapQs =
      dedicatedLeapQs.length > 0
        ? dedicatedLeapQs.slice(0, DEFAULT_LESSON_SIZE)
        : buildQuestionsForTopicStage(topic, 3, 'all').slice(0, DEFAULT_LESSON_SIZE);
    setActiveSession({
      sessionKey: `leap_${topic.topicId}_${Date.now()}`,
      title: topic.name,
      stageLabel:
        customLabel || (hasExtendedPack ? 'Tổng hợp vận dụng' : 'Nhảy cóc Tinh anh'),
      questions: leapQs,
      mode: hasExtendedPack ? 'learn' : 'leapfrog',
      initialHearts: hasExtendedPack ? 3 : 1,
      topicId: topic.topicId,
      stage: 3,
      nodeId: 'chest-leap',
      totalNodes,
      isExtendedPack: hasExtendedPack,
    });
  };

  const handleStartPracticeModule = (topic, role, moduleTitle, stage = 2) => {
    const { totalNodes, hasExtendedPack } = getTopicNodeMeta(topic.topicId, effectiveQuestions);
    const moduleQs = effectiveQuestions.filter(
      (q) =>
        q.status === 'published' &&
        q.topic_id === topic.topicId &&
        q.metadata?.node_role === role
    );
    setActiveSession({
      sessionKey: `practice_${topic.topicId}_${role}_${Date.now()}`,
      title: topic.name,
      stageLabel: moduleTitle,
      questions: moduleQs,
      mode: 'learn',
      topicId: topic.topicId,
      stage,
      nodeId: role,
      totalNodes,
      isExtendedPack: hasExtendedPack,
    });
  };

  const handleStartEmergency = (unresolvedQuestions) => {
    if (!unresolvedQuestions?.length) return;
    setActiveSession({
      sessionKey: `emergency_${Date.now()}`,
      title: 'Phòng cấp cứu lỗi sai',
      stageLabel: 'Chữa lỗi',
      questions: unresolvedQuestions,
      mode: 'emergency',
    });
  };

  const handleStartMiniExam = ({ chapterId, count }) => {
    const targetGrade = selectedGrade || 12;
    const chapters = getArenaChapters(targetGrade);
    const targetTopics =
      chapterId === 'all'
        ? chapters.flatMap((c) => c.topics)
        : chapters.find((c) => c.chapterId === chapterId)?.topics || [];
    const topicIds = new Set(targetTopics.map((t) => t.topicId));

    const bankPool = questions.filter(
      (q) =>
        q.status === 'published' &&
        Number(q.metadata?.grade) === Number(targetGrade) &&
        (chapterId === 'all' || topicIds.has(q.topic_id))
    );

    const needed = Math.max(0, count - bankPool.length);
    const chapterGeneratorIds = Array.from(
      new Set(targetTopics.flatMap((t) => t.generatorIds || []))
    );
    const genPool =
      needed > 0
        ? generateDrillQuestions({
            generatorIds: chapterGeneratorIds.length ? chapterGeneratorIds : null,
            grade: targetGrade,
            stage: 3,
            count: needed,
            allowGradeFallback: chapterId === 'all',
          })
        : [];
    const examQuestions = [...bankPool, ...genPool].slice(0, count);

    setActiveSession({
      sessionKey: `miniexam_${targetGrade}_${chapterId}_${Date.now()}`,
      title: `Thi thử mini Lớp ${targetGrade}`,
      stageLabel: `${count} câu`,
      questions: examQuestions,
      mode: 'exam',
      initialHearts: profile?.hearts ?? 3,
    });
  };

  const handleQuestionAttempt = async ({ question, isCorrect, hintsUsed }) => {
    await recordQuestionAttempt({
      userId: effectiveUserId,
      isGuest: isActualGuest,
      question,
      isCorrect,
      hintsUsed,
      isEmergencyResolve: activeSession?.mode === 'emergency',
    });
  };

  const handleCompleteSession = async ({
    firstTryCorrect,
    baseXp,
    resilienceBonus,
    hintPenalty,
    isPassed,
    heartsRemaining,
    mode,
  }) => {
    let masteryPercent = 0;
    let unlockedCrown = false;

    if (activeSession?.topicId && activeSession?.stage && isPassed) {
      if (mode === 'leapfrog' || mode === 'learn') {
        const res = await updateTopicMasteryStage({
          userId: effectiveUserId,
          isGuest: isActualGuest,
          topicId: activeSession.topicId,
          completedStage: activeSession.stage,
          nodeId: activeSession.nodeId || `stage-${activeSession.stage}`,
          totalNodes: activeSession.totalNodes || 0,
          isExtendedPack: Boolean(activeSession.isExtendedPack),
          isLeapfrog: mode === 'leapfrog',
        });
        masteryPercent = res.record.mastery_percent;
        unlockedCrown = res.record.has_master_crown && activeSession.nodeId === 'stage-4';
        setMasteryMap(res.fullMap);
      }
    }

    const isEmergency = mode === 'emergency';
    const isStageSession = Boolean(
      activeSession?.topicId && activeSession?.nodeId && !isEmergency && mode !== 'exam'
    );
    const effectiveBaseXp = isStageSession
      ? isPassed
        ? STAGE_COMPLETION_XP
        : 0
      : isPassed
        ? baseXp
        : Math.round(baseXp * 0.4);
    const effectiveResilienceBonus = isStageSession ? 0 : resilienceBonus;
    const effectiveHintPenalty = isStageSession ? 0 : hintPenalty;
    const recoveredHearts = isEmergency ? Math.floor(firstTryCorrect / 2) : 0;
    const stageKey =
      activeSession?.topicId && (activeSession?.nodeId || activeSession?.stage)
        ? `${activeSession.topicId}_${activeSession.nodeId || `s${activeSession.stage}`}`
        : null;

    const syncRes = await completeArenaSessionAndSync({
      userId: effectiveUserId,
      isGuest: isActualGuest,
      isTeacher,
      stageKey,
      baseXp: effectiveBaseXp,
      resilienceBonus: effectiveResilienceBonus,
      hintPenalty: effectiveHintPenalty,
      isEmergencyRoom: isEmergency,
      resolvedErrorCount: isEmergency ? firstTryCorrect : 0,
      recoveredHearts: mode === 'exam' ? heartsRemaining - (profile?.hearts ?? 3) : recoveredHearts,
    });

    setProfile(syncRes.profile);
    // Attempts are already written to localStorage in recordQuestionAttempt; avoid pulling 200+ rows per stage
    const nextAttempts = await getUserAttempts(effectiveUserId, isActualGuest, { localOnly: true });
    setAttempts(nextAttempts);

    return {
      xpEarned: syncRes.awardedXp,
      xpMultiplier: syncRes.xpMultiplier,
      resilienceBonus: effectiveResilienceBonus,
      streakCount: syncRes.streakCount,
      masteryPercent,
      unlockedCrown,
    };
  };

  const handleChangeLeagueTier = async (tierId) => {
    if (!profile) return;
    const updated = await saveUserArenaProfile({ ...profile, league_tier: tierId }, isActualGuest);
    setProfile(updated);
  };

  const handleSelectGrade = (g) => {
    const nextGrade = Number(g);
    if (selectedGrade === nextGrade) return;
    setSelectedGrade(nextGrade);
    setSelectedChapterId('');
    setSelectedTopicId('');
  };

  const handleSelectTopicFromPath = (topicId) => {
    setSelectedTopicId(topicId);
    const meta = findTopicMeta(topicId);
    if (meta?.chapterId) setSelectedChapterId(meta.chapterId);
    setActiveView('roadmap');
  };

  const chaptersForGrade = selectedGrade ? getArenaChapters(selectedGrade) : [];
  const currentTopicMeta = selectedTopicId
    ? chaptersForGrade.flatMap((c) => c.topics).find((t) => t.topicId === selectedTopicId) || null
    : null;
  const currentChapter = currentTopicMeta
    ? chaptersForGrade.find((c) => c.chapterId === currentTopicMeta.chapterId) || null
    : null;
  const activeToolGrade = selectedGrade || 12;
  const currentTopicIndex = currentChapter
    ? currentChapter.topics.findIndex((t) => t.topicId === currentTopicMeta?.topicId)
    : -1;
  const prevTopic = currentTopicIndex > 0 ? currentChapter.topics[currentTopicIndex - 1] : null;
  const nextTopic =
    currentChapter && currentTopicIndex >= 0 && currentTopicIndex < currentChapter.topics.length - 1
      ? currentChapter.topics[currentTopicIndex + 1]
      : null;

  const unresolvedErrorCount = new Set(
    attempts.filter((a) => !a.is_resolved && !a.is_correct).map((a) => a.question_id)
  ).size;

  return (
    <div className="arena-page">
      <div className="page-header arena-page-header">
        <div>
          <h1 className="page-title arena-page-title">
            <Swords className="text-primary" size={28} />
            MATH ARENA
          </h1>
        </div>
      </div>

      <div className="arena-shell">
      <ArenaPathSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        selectedGrade={selectedGrade}
        onSelectGrade={handleSelectGrade}
        selectedChapterId={selectedChapterId}
        onSelectChapter={setSelectedChapterId}
        selectedTopicId={currentTopicMeta?.topicId || ''}
        onSelectTopic={handleSelectTopicFromPath}
        questions={effectiveQuestions}
        masteryMap={masteryMap}
        pinnedChapterIds={profile?.pinned_topics || []}
        onTogglePinChapter={handleTogglePinChapter}
      />

      <main className="arena-main-stage">
        <ArenaTopBar
          profile={profile}
          activeView={activeView}
          onChangeView={setActiveView}
          isTeacher={isTeacher}
          unresolvedErrorCount={unresolvedErrorCount}
          onOpenProfileModal={() => setShowProfileModal(true)}
          onOpenSidebar={() => setIsSidebarOpen(true)}
        />

        {isActualGuest && (
          <div className="arena-guest-banner">
            Chế độ Khách: Tiến độ lưu cục bộ. Đăng nhập tài khoản học sinh để cộng XP vào Rank Cú &amp; Bảng xếp hạng lớp.
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          {activeView === 'roadmap' ? (
            <motion.div
              key="view-roadmap"
              className="arena-view-motion-shell"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <ArenaLessonPath
                grade={selectedGrade}
                chapter={currentChapter}
                topic={currentTopicMeta}
                prevTopic={prevTopic}
                nextTopic={nextTopic}
                contentFocus={contentFocus}
                questions={effectiveQuestions}
                masteryMap={masteryMap}
                dailyStageClaims={profile?.daily_stage_claims || {}}
                streakCount={profile?.current_streak || 0}
                onOpenSidebar={() => setIsSidebarOpen(true)}
                onSelectTopic={handleSelectTopicFromPath}
                onStartTopicStage={handleStartTopicStage}
                onStartFormulaDrill={handleStartFormulaDrill}
                onStartLeapfrog={handleStartLeapfrog}
                onStartPracticeModule={handleStartPracticeModule}
              />
            </motion.div>
          ) : (
            <motion.div
              key={`view-${activeView}`}
              className="arena-view-scroll"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeView === 'emergency' && (
                <EmergencyRoom
                  attempts={attempts}
                  questions={questions}
                  hearts={profile?.hearts ?? 3}
                  onStartEmergencyPractice={handleStartEmergency}
                />
              )}

              {activeView === 'mini_exam' && (
                <MiniExamPanel
                  grade={activeToolGrade}
                  hearts={profile?.hearts ?? 3}
                  onStartMiniExam={handleStartMiniExam}
                  onGoEmergency={() => setActiveView('emergency')}
                />
              )}

              {activeView === 'leaderboard' && (
                <ArenaLeaderboard
                  currentUserId={isEnrolledStudent ? currentStudentId : ''}
                  currentProfile={profile}
                  onChangeLeagueTier={handleChangeLeagueTier}
                />
              )}

              {activeView === 'admin' && isTeacher && (
                <ArenaAdminPanel
                  questions={effectiveQuestions}
                  teacherEmail={currentUserEmail}
                  onReloadQuestions={loadAllData}
                  onLivePreviewQuestion={(q) =>
                    setActiveSession({
                      sessionKey: `preview_${q.id}`,
                      title: `Live Preview: ${q.id}`,
                      stageLabel: getStageMeta(q.stage).label,
                      questions: [q],
                      mode: 'learn',
                      isPreview: true,
                    })
                  }
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <ArenaProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        grade={activeToolGrade}
        profile={profile}
        masteryMap={masteryMap}
        attempts={attempts}
      />

      {activeSession && (
        <LessonPlayer
          key={activeSession.sessionKey}
          sessionKey={activeSession.sessionKey}
          title={activeSession.title}
          stageLabel={activeSession.stageLabel}
          questions={activeSession.questions}
          mode={activeSession.mode}
          initialHearts={activeSession.initialHearts ?? 3}
          streakCount={profile?.current_streak || 0}
          isTeacher={isTeacher}
          isPreview={Boolean(activeSession.isPreview)}
          isGuest={isActualGuest}
          onQuestionAttempt={handleQuestionAttempt}
          onCompleteSession={handleCompleteSession}
          onClose={() => setActiveSession(null)}
        />
      )}
      </div>
    </div>
  );
}
