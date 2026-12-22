import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { computeTopicProgress } from '../../utils/progressUtils';
import {
  X,
  Pin,
  PinOff,
  Crown,
  ChevronRight,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { getArenaChapters } from '../../constants/arenaCurriculum';

export default function ArenaPathSidebar({
  isOpen,
  onClose,
  selectedGrade,
  onSelectGrade,
  selectedChapterId,
  onSelectChapter,
  selectedTopicId,
  onSelectTopic,
  questions = [],
  masteryMap = {},
  pinnedChapterIds = [],
  onTogglePinChapter,
}) {
  const chapters = useMemo(
    () => (selectedGrade ? getArenaChapters(selectedGrade) : []),
    [selectedGrade]
  );

  const sortedChapters = useMemo(() => {
    return [...chapters].sort((a, b) => {
      const aPinned = pinnedChapterIds.includes(a.chapterId) ? 1 : 0;
      const bPinned = pinnedChapterIds.includes(b.chapterId) ? 1 : 0;
      return bPinned - aPinned;
    });
  }, [chapters, pinnedChapterIds]);

  const countTopicQuestions = (topicId) =>
    questions.filter(
      (q) => q.topic_id === topicId && q.status === 'published'
    ).length;

  const handleChooseTopic = (chapterId, topicId) => {
    onSelectChapter(chapterId);
    onSelectTopic(topicId);
    if (onClose) onClose();
  };

  return (
    <>
      {isOpen && (
        <div
          className="arena-sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`arena-path-sidebar ${isOpen ? 'is-open' : ''}`}
        aria-label="Chọn lớp, chương và bài học"
      >
        <div className="arena-sidebar-head">
          <div className="arena-sidebar-head-title">
            <BookOpen size={17} strokeWidth={1.7} />
            <span>Chọn lộ trình học</span>
          </div>
          <button
            type="button"
            className="arena-sidebar-close-btn"
            onClick={onClose}
            aria-label="Đóng thanh chọn bài"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>

        {/* Chọn Lớp */}
        <div className="arena-sidebar-section">
          <div className="arena-sidebar-grades" role="tablist" aria-label="Chọn khối lớp">
            {[10, 11, 12].map((g) => {
              const isSelected = Number(selectedGrade) === g;
              return (
                <button
                  key={g}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`arena-sidebar-grade-btn ${isSelected ? 'is-active' : ''}`}
                  onClick={() => onSelectGrade(g)}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="arena-grade-pill"
                      className="arena-grade-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    />
                  )}
                  <span className="arena-sidebar-grade-label">Lớp {g}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Danh sách Chương & Bài */}
        <div className="arena-sidebar-tree">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selectedGrade || 'none'}
              className="arena-sidebar-tree-inner"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
          {!selectedGrade ? (
            <div className="arena-sidebar-empty">
              <BookOpen size={22} strokeWidth={1.6} />
              <p>Chọn lớp để xem danh sách chương và bài học.</p>
            </div>
          ) : sortedChapters.map((chapter) => {
            const isPinned = pinnedChapterIds.includes(chapter.chapterId);
            const isExpanded = selectedChapterId === chapter.chapterId;
            const topicMasteries = chapter.topics.map(
              (t) => computeTopicProgress(t.topicId, masteryMap[t.topicId], questions).percent
            );
            const chapterMastery =
              topicMasteries.length > 0
                ? Math.round(topicMasteries.reduce((sum, x) => sum + x, 0) / topicMasteries.length)
                : 0;
            const crownCount = chapter.topics.filter(
              (t) => masteryMap[t.topicId]?.has_master_crown
            ).length;

            return (
              <div
                key={chapter.chapterId}
                className={`arena-sidebar-chapter ${isExpanded ? 'is-expanded' : ''} ${
                  isPinned ? 'is-pinned' : ''
                }`}
              >
                <div className="arena-sidebar-chapter-row">
                  <button
                    type="button"
                    className="arena-sidebar-chapter-trigger"
                    onClick={() => onSelectChapter(isExpanded ? '' : chapter.chapterId)}
                    aria-expanded={isExpanded}
                  >
                    <motion.span
                      className="arena-sidebar-chevron"
                      animate={{ rotate: isExpanded ? 90 : 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <ChevronRight size={15} />
                    </motion.span>
                    <div className="arena-sidebar-chapter-info">
                      <div className="arena-sidebar-chapter-meta">
                        <span className="arena-sidebar-chapter-num">
                          Chương {chapter.chapterNumber}
                        </span>
                        {isPinned && <span className="arena-sidebar-pin-tag">Ghim</span>}
                        {crownCount > 0 && (
                          <span className="arena-sidebar-crown-tag tabular-nums">
                            <Crown size={11} /> {crownCount}
                          </span>
                        )}
                      </div>
                      <span className="arena-sidebar-chapter-name">{chapter.chapterName}</span>
                      <div className="arena-sidebar-chapter-progress">
                        <div className="arena-mastery-bar-track is-xs">
                          <div
                            className="arena-mastery-bar-fill"
                            style={{ width: `${chapterMastery}%` }}
                          />
                        </div>
                        <span className="arena-sidebar-pct tabular-nums">{chapterMastery}%</span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`arena-sidebar-pin-btn ${isPinned ? 'is-active' : ''}`}
                    onClick={() => onTogglePinChapter(chapter.chapterId)}
                    title={isPinned ? 'Bỏ ghim chương' : 'Ghim chương lên đầu'}
                    aria-label={isPinned ? 'Bỏ ghim chương' : 'Ghim chương lên đầu'}
                  >
                    {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                  </button>
                </div>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      key="lessons"
                      className="arena-sidebar-lessons-collapse"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="arena-sidebar-lessons">
                        {chapter.topics.map((topic, idx) => {
                          const tMastery = masteryMap[topic.topicId] || {};
                          const progress = computeTopicProgress(topic.topicId, tMastery, questions);
                          const pct = progress.percent;
                          const isActive = selectedTopicId === topic.topicId;
                          const hasCrown = Boolean(tMastery.has_master_crown);
                          const isStarted = pct > 0 || progress.doneCount > 0;
                          const bankCount = countTopicQuestions(topic.topicId);

                          return (
                            <button
                              key={topic.topicId}
                              type="button"
                              className={`arena-sidebar-lesson-btn ${isActive ? 'is-active' : ''} ${
                                hasCrown ? 'is-mastered' : ''
                              }`}
                              onClick={() => handleChooseTopic(chapter.chapterId, topic.topicId)}
                            >
                              {isActive && (
                                <motion.span
                                  layoutId="arena-lesson-active-bg"
                                  className="arena-lesson-active-bg"
                                  transition={{ type: 'spring', stiffness: 460, damping: 38 }}
                                />
                              )}
                              <span className="arena-sidebar-lesson-index tabular-nums">
                                {hasCrown ? (
                                  <Crown size={13} />
                                ) : isStarted && pct >= 100 ? (
                                  <CheckCircle2 size={13} />
                                ) : (
                                  idx + 1
                                )}
                              </span>
                              <span className="arena-sidebar-lesson-text">
                                <span className="arena-sidebar-lesson-name">{topic.name}</span>
                                <span className="arena-sidebar-lesson-sub tabular-nums">
                                  {pct}% · {bankCount > 0 ? `${bankCount} câu` : 'Tự động'}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
            </motion.div>
          </AnimatePresence>
        </div>
      </aside>
    </>
  );
}
