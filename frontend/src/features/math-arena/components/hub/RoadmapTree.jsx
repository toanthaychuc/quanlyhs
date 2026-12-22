import React, { useState } from 'react';
import {
  Pin,
  PinOff,
  Crown,
  Lock,
  Play,
  Zap,
  FastForward,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ARENA_STAGES } from '../../constants/arenaConfig';
import { getArenaChapters } from '../../constants/arenaCurriculum';
import { getGeneratorsForTopic } from '../../generators';

export default function RoadmapTree({
  grade,
  contentFocus,
  questions = [],
  masteryMap = {},
  pinnedChapterIds = [],
  onTogglePinChapter,
  onStartTopicStage,
  onStartFormulaDrill,
  onStartLeapfrog,
}) {
  const chapters = getArenaChapters(grade);
  const [expandedChapterId, setExpandedChapterId] = useState(() => chapters[0]?.chapterId || '');

  // Đưa các chương đã ghim lên đầu
  const sortedChapters = [...chapters].sort((a, b) => {
    const aPinned = pinnedChapterIds.includes(a.chapterId) ? 1 : 0;
    const bPinned = pinnedChapterIds.includes(b.chapterId) ? 1 : 0;
    return bPinned - aPinned;
  });

  const countQuestionsForTopicStage = (topicId, stage) =>
    questions.filter(
      (q) =>
        q.topic_id === topicId &&
        Number(q.stage) === Number(stage) &&
        (contentFocus === 'all' || q.metadata?.content_focus === contentFocus)
    ).length;

  return (
    <div className="arena-roadmap-wrap">
      {sortedChapters.map((chapter) => {
        const isPinned = pinnedChapterIds.includes(chapter.chapterId);
        const isExpanded = expandedChapterId === chapter.chapterId || isPinned;

        const topicMasteries = chapter.topics.map((t) => masteryMap[t.topicId]?.mastery_percent || 0);
        const chapterMastery =
          topicMasteries.length > 0
            ? Math.round(topicMasteries.reduce((sum, x) => sum + x, 0) / topicMasteries.length)
            : 0;
        const crownCount = chapter.topics.filter((t) => masteryMap[t.topicId]?.has_master_crown).length;

        return (
          <div key={chapter.chapterId} className={`arena-chapter-card ${isPinned ? 'is-pinned' : ''}`}>
            <div
              className="arena-chapter-header"
              onClick={() =>
                setExpandedChapterId((prev) => (prev === chapter.chapterId ? '' : chapter.chapterId))
              }
            >
              <div className="arena-chapter-title-block">
                <div className="arena-chapter-badges">
                  <span className="arena-chapter-num-tag">Chương {chapter.chapterNumber}</span>
                  {isPinned && <span className="arena-pinned-tag">Đã ghim ôn thi</span>}
                  {crownCount > 0 && (
                    <span className="arena-crown-count-tag tabular-nums">
                      <Crown size={13} /> {crownCount}
                    </span>
                  )}
                </div>
                <h3 className="arena-chapter-name">{chapter.chapterName}</h3>
              </div>

              <div className="arena-chapter-right">
                <div className="arena-mastery-inline">
                  <div className="arena-mastery-bar-track">
                    <div
                      className="arena-mastery-bar-fill"
                      style={{ width: `${chapterMastery}%` }}
                    />
                  </div>
                  <span className="arena-mastery-pct tabular-nums">{chapterMastery}%</span>
                </div>

                <button
                  type="button"
                  className={`arena-pin-btn ${isPinned ? 'is-active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePinChapter(chapter.chapterId);
                  }}
                  title={isPinned ? 'Bỏ ghim chương' : 'Ghim chương sắp kiểm tra lên đầu'}
                >
                  {isPinned ? <PinOff size={15} /> : <Pin size={15} />}
                </button>

                <span className="arena-expand-chevron">
                  {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </span>
              </div>
            </div>

            {isExpanded && (
              <div className="arena-topics-list">
                {chapter.topics.map((topic) => {
                  const tMastery = masteryMap[topic.topicId] || {
                    unlocked_stage: 1,
                    mastery_percent: 0,
                    has_master_crown: false,
                    completed_stages: [],
                  };
                  const unlocked = tMastery.unlocked_stage || 1;
                  const completedSet = new Set(tMastery.completed_stages || []);
                  const topicGenerators = getGeneratorsForTopic(topic.topicId, grade);

                  return (
                    <div key={topic.topicId} className="arena-topic-card">
                      <div className="arena-topic-head">
                        <div>
                          <div className="arena-topic-title-row">
                            <h4 className="arena-topic-name">{topic.name}</h4>
                            {tMastery.has_master_crown && (
                              <span className="arena-crown-badge" title="Đã vượt Ải Bonus Bậc thầy">
                                <Crown size={14} /> Vương miện Vàng
                              </span>
                            )}
                          </div>
                          <div className="arena-topic-progress-row">
                            <div className="arena-mastery-bar-track is-sm">
                              <div
                                className="arena-mastery-bar-fill"
                                style={{ width: `${tMastery.mastery_percent || 0}%` }}
                              />
                            </div>
                            <span className="arena-topic-pct tabular-nums">
                              Thông thạo {tMastery.mastery_percent || 0}%
                            </span>
                          </div>
                        </div>

                        <div className="arena-topic-quick-actions">
                          {topicGenerators.length > 0 && (
                            <button
                              type="button"
                              className="arena-chip-action"
                              onClick={() => onStartFormulaDrill(topic, Math.min(3, unlocked))}
                              title="Sinh ngay bài luyện công thức vi mô (không cần chờ nạp đề)"
                            >
                              <Zap size={14} />
                              <span>Luyện công thức</span>
                            </button>
                          )}

                          {unlocked < 3 && (
                            <button
                              type="button"
                              className="arena-chip-action is-leap"
                              onClick={() => onStartLeapfrog(topic)}
                              title="Vượt 3/3 câu để mở thẳng bậc Tinh anh"
                            >
                              <FastForward size={14} />
                              <span>Nhảy cóc (3 câu)</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="arena-stages-grid">
                        {ARENA_STAGES.map((st) => {
                          // Chặng 1 luôn mở tự do ở mọi chương; chặng 4 mở khi qua Tinh anh (stage 3) hoặc đã nhảy cóc
                          const isUnlocked = st.stage === 1 || st.stage <= unlocked;
                          const isDone = completedSet.has(st.stage);
                          const bankCount = countQuestionsForTopicStage(topic.topicId, st.stage);

                          return (
                            <button
                              key={st.stage}
                              type="button"
                              disabled={!isUnlocked}
                              onClick={() => onStartTopicStage(topic, st.stage)}
                              className={`arena-stage-node ${isDone ? 'is-done' : ''} ${
                                isUnlocked ? 'is-unlocked' : 'is-locked'
                              } ${st.isBonus ? 'is-bonus' : ''}`}
                            >
                              <div className="arena-stage-node-top">
                                <span className="arena-stage-rank-name">
                                  {st.stage}. {st.label}
                                </span>
                                <span className="arena-stage-state-icon">
                                  {!isUnlocked ? (
                                    <Lock size={14} />
                                  ) : isDone ? (
                                    <CheckCircle2 size={15} />
                                  ) : st.isBonus ? (
                                    <Crown size={15} />
                                  ) : (
                                    <Play size={14} />
                                  )}
                                </span>
                              </div>
                              <span className="arena-stage-node-desc">
                                {bankCount > 0 ? `${bankCount} câu ngân hàng` : 'Sinh công thức tự động'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
