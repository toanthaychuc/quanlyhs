import React, { useState } from 'react';
import { FileJson, FileCode2, Plus, BarChart3, ListChecks } from 'lucide-react';
import { deleteArenaQuestion, upsertArenaQuestions } from '../../services/arenaService';
import JsonImportModal from './JsonImportModal';
import LatexImportModal from './LatexImportModal';
import QuestionEditorModal from './QuestionEditorModal';
import DraftReviewList from './DraftReviewList';
import ClassErrorAnalytics from './ClassErrorAnalytics';

export default function ArenaAdminPanel({
  questions = [],
  teacherEmail,
  onReloadQuestions,
  onLivePreviewQuestion,
}) {
  const [subTab, setSubTab] = useState('review'); // 'review' | 'analytics'
  const [showJsonModal, setShowJsonModal] = useState(false);
  const [showLatexModal, setShowLatexModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [showEditorModal, setShowEditorModal] = useState(false);

  const handleTogglePublish = async (q) => {
    const nextStatus = q.status === 'published' ? 'draft' : 'published';
    await upsertArenaQuestions([{ ...q, status: nextStatus }], teacherEmail);
    onReloadQuestions();
  };

  const handlePublishAllDrafts = async () => {
    const drafts = questions.filter((q) => q.status === 'draft').map((q) => ({ ...q, status: 'published' }));
    if (drafts.length === 0) return;
    await upsertArenaQuestions(drafts, teacherEmail);
    onReloadQuestions();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Xóa câu hỏi này khỏi kho Math Arena?')) return;
    await deleteArenaQuestion(id);
    onReloadQuestions();
  };

  return (
    <div className="arena-admin-wrap">
      <div className="arena-admin-toolbar">
        <div className="arena-pill-group">
          <button
            type="button"
            className={`arena-focus-pill ${subTab === 'review' ? 'is-active' : ''}`}
            onClick={() => setSubTab('review')}
          >
            <ListChecks size={14} /> Kho đề & Duyệt Draft
          </button>
          <button
            type="button"
            className={`arena-focus-pill ${subTab === 'analytics' ? 'is-active' : ''}`}
            onClick={() => setSubTab('analytics')}
          >
            <BarChart3 size={14} /> Thống kê lỗi & Giao bài
          </button>
        </div>

        <div className="arena-admin-import-btns">
          <button type="button" className="arena-btn-secondary" onClick={() => setShowJsonModal(true)}>
            <FileJson size={16} />
            <span>Import JSON + SVG</span>
          </button>
          <button type="button" className="arena-btn-secondary" onClick={() => setShowLatexModal(true)}>
            <FileCode2 size={16} />
            <span>Dán LaTeX (ex_test)</span>
          </button>
          <button
            type="button"
            className="arena-btn-primary"
            onClick={() => {
              setEditingQuestion(null);
              setShowEditorModal(true);
            }}
          >
            <Plus size={16} />
            <span>Tạo câu mới</span>
          </button>
        </div>
      </div>

      {subTab === 'review' ? (
        <DraftReviewList
          questions={questions}
          onPreviewQuestion={onLivePreviewQuestion}
          onEditQuestion={(q) => {
            setEditingQuestion(q);
            setShowEditorModal(true);
          }}
          onTogglePublish={handleTogglePublish}
          onPublishAllDrafts={handlePublishAllDrafts}
          onDeleteQuestion={handleDelete}
        />
      ) : (
        <ClassErrorAnalytics />
      )}

      <JsonImportModal
        isOpen={showJsonModal}
        onClose={() => setShowJsonModal(false)}
        onImported={onReloadQuestions}
        teacherEmail={teacherEmail}
      />

      <LatexImportModal
        isOpen={showLatexModal}
        onClose={() => setShowLatexModal(false)}
        onImported={onReloadQuestions}
        teacherEmail={teacherEmail}
      />

      <QuestionEditorModal
        isOpen={showEditorModal}
        initialQuestion={editingQuestion}
        onClose={() => setShowEditorModal(false)}
        onSaved={onReloadQuestions}
        teacherEmail={teacherEmail}
      />
    </div>
  );
}
