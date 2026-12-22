import React, { useMemo, useState } from 'react';
import { Eye, CheckCircle2, Edit3, Trash2, CheckCheck } from 'lucide-react';
import { QUESTION_TYPE_LABELS, getStageMeta } from '../../constants/arenaConfig';
import { findTopicMeta, getArenaChapters } from '../../constants/arenaCurriculum';
import ArenaMathText from '../common/ArenaMathText';

export default function DraftReviewList({
  questions = [],
  onPreviewQuestion,
  onEditQuestion,
  onTogglePublish,
  onPublishAllDrafts,
  onDeleteQuestion,
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [search, setSearch] = useState('');

  const availableChapters = useMemo(() => {
    const grades = gradeFilter === 'all' ? [10, 11, 12] : [Number(gradeFilter)];
    return grades.flatMap((g) => getArenaChapters(g));
  }, [gradeFilter]);

  const availableTopics = useMemo(() => {
    if (chapterFilter !== 'all') {
      const ch = availableChapters.find((c) => c.chapterId === chapterFilter);
      return ch?.topics || [];
    }
    return availableChapters.flatMap((c) => c.topics || []);
  }, [availableChapters, chapterFilter]);

  const handleGradeChange = (nextGrade) => {
    setGradeFilter(nextGrade);
    setChapterFilter('all');
    setTopicFilter('all');
  };

  const handleChapterChange = (nextChapter) => {
    setChapterFilter(nextChapter);
    setTopicFilter('all');
  };

  const draftsCount = questions.filter((q) => q.status === 'draft').length;

  const filtered = questions.filter((q) => {
    if (statusFilter !== 'all' && q.status !== statusFilter) return false;
    if (gradeFilter !== 'all' && Number(q.metadata?.grade) !== Number(gradeFilter)) return false;
    if (chapterFilter !== 'all' || topicFilter !== 'all') {
      const topicMeta = findTopicMeta(q.topic_id);
      if (chapterFilter !== 'all' && topicMeta?.chapterId !== chapterFilter) return false;
      if (topicFilter !== 'all' && topicMeta?.topicId !== topicFilter && q.topic_id !== topicFilter) {
        return false;
      }
    }
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      const hay = `${q.id} ${q.metadata?.id6 || ''} ${q.prompt?.text || ''} ${q.prompt?.shared_context || ''}`.toLowerCase();
      if (!hay.includes(s)) return false;
    }
    return true;
  });

  return (
    <div className="arena-draft-list-wrap">
      <div className="arena-draft-filters">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">Tất cả ({questions.length})</option>
          <option value="draft">Chờ duyệt / Draft ({draftsCount})</option>
          <option value="published">Đã xuất bản ({questions.length - draftsCount})</option>
        </select>

        <select value={gradeFilter} onChange={(e) => handleGradeChange(e.target.value)}>
          <option value="all">Tất cả khối</option>
          <option value="10">Lớp 10</option>
          <option value="11">Lớp 11</option>
          <option value="12">Lớp 12</option>
        </select>

        <select
          value={chapterFilter}
          onChange={(e) => handleChapterChange(e.target.value)}
          aria-label="Lọc theo chương"
        >
          <option value="all">Tất cả chương</option>
          {availableChapters.map((ch) => (
            <option key={ch.chapterId} value={ch.chapterId}>
              {gradeFilter === 'all' ? `L${ch.grade} · ` : ''}Ch.{ch.chapterNumber}: {ch.chapterName}
            </option>
          ))}
        </select>

        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          aria-label="Lọc theo bài"
        >
          <option value="all">Tất cả bài</option>
          {availableTopics.map((t) => (
            <option key={t.topicId} value={t.topicId}>
              {t.name}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Tìm theo ID6, nội dung... (${filtered.length} kết quả)`}
        />

        {draftsCount > 0 && (
          <button type="button" className="arena-btn-primary" onClick={onPublishAllDrafts}>
            <CheckCheck size={16} />
            <span>Duyệt tất cả Nháp ({draftsCount})</span>
          </button>
        )}
      </div>

      <div className="arena-draft-cards">
        {filtered.slice(0, 100).map((q) => {
          const topic = findTopicMeta(q.topic_id);
          const stageMeta = getStageMeta(q.stage);
          return (
            <div key={q.id} className="arena-draft-card">
              <div className="arena-draft-card-top">
                <div className="arena-draft-tags">
                  <span className={`arena-status-pill ${q.status === 'published' ? 'is-pub' : 'is-draft'}`}>
                    {q.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                  <span className="arena-q-type-tag">{QUESTION_TYPE_LABELS[q.type] || q.type}</span>
                  <span className="arena-q-type-tag">
                    Lớp {q.metadata?.grade} · {stageMeta.label}
                  </span>
                  {q.metadata?.id6 && <span className="arena-q-id6-tag tabular-nums">{q.metadata.id6}</span>}
                </div>

                <div className="arena-draft-actions">
                  <button type="button" className="arena-chip-action" onClick={() => onPreviewQuestion(q)}>
                    <Eye size={14} />
                    <span>Live Preview</span>
                  </button>
                  <button type="button" className="arena-chip-action" onClick={() => onEditQuestion(q)}>
                    <Edit3 size={14} />
                    <span>Sửa</span>
                  </button>
                  <button
                    type="button"
                    className={`arena-chip-action ${q.status === 'draft' ? 'is-leap' : ''}`}
                    onClick={() => onTogglePublish(q)}
                  >
                    <CheckCircle2 size={14} />
                    <span>{q.status === 'published' ? 'Ẩn về Nháp' : 'Publish'}</span>
                  </button>
                  <button
                    type="button"
                    className="arena-chip-action is-danger"
                    onClick={() => onDeleteQuestion(q.id)}
                    title="Xóa câu hỏi"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="arena-draft-topic-line">{topic?.name || q.topic_id}</div>
              <div className="arena-draft-preview-text">
                <ArenaMathText text={q.prompt?.shared_context || q.prompt?.text || '(Chưa có nội dung)'} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
