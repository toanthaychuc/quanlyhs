import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Save,
  X,
  CalendarDays,
  Edit2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  CheckCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  DEFAULT_TEACHING_SCHEDULE,
  getTeachingSchedule,
  saveTeachingSchedule,
} from '../../services/landingService';

const EMPTY_FORM = {
  grade: '12',
  className: '',
  days: '',
  time: '',
  location: 'Trung tâm Tri thức NP',
  mode: 'Trực tiếp + Video ghi hình',
  status: 'open',
  note: '',
};

const GRADE_OPTIONS = [
  { value: '10', label: 'Lớp 10' },
  { value: '11', label: 'Lớp 11' },
  { value: '12', label: 'Lớp 12' },
  { value: 'THPTQG', label: 'THPTQG' },
  { value: 'VACT', label: 'VACT' },
];

const formatGradePrefix = (grade) =>
  grade === 'THPTQG' || grade === 'VACT' ? `[${grade}]` : `[Khối ${grade}]`;

const STATUS_BADGE_MAP = {
  open: { label: 'Đang nhận HS', color: '#15803d', bg: 'rgba(21, 128, 61, 0.12)' },
  upcoming: { label: 'Sắp khai giảng', color: '#d97706', bg: 'rgba(217, 119, 6, 0.12)' },
  full: { label: 'Đã đủ sĩ số', color: '#64748b', bg: 'rgba(100, 116, 139, 0.14)' },
};

const ScheduleFormFields = ({
  form,
  onChange,
  onSubmit,
  onCancel,
  submitLabel,
  submitIcon,
  textPrimary,
  surfaceSoft,
  borderClr,
}) => (
  <form
    onSubmit={onSubmit}
    style={{
      padding: '0.85rem',
      borderRadius: '12px',
      background: surfaceSoft,
      border: `1px solid ${borderClr}`,
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
      gap: '0.6rem',
    }}
  >
    <div className="form-group" style={{ marginBottom: 0 }}>
      <label style={{ color: textPrimary }}>Khối / Chương trình</label>
      <select
        className="input"
        style={{ width: '100%' }}
        value={form.grade}
        onChange={(e) => onChange({ ...form, grade: e.target.value })}
      >
        {GRADE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>

    <div className="form-group" style={{ marginBottom: 0 }}>
      <label style={{ color: textPrimary }}>Trạng thái nhận lớp</label>
      <select
        className="input"
        style={{ width: '100%' }}
        value={form.status}
        onChange={(e) => onChange({ ...form, status: e.target.value })}
      >
        <option value="open">Đang nhận HS</option>
        <option value="upcoming">Sắp khai giảng</option>
        <option value="full">Đã đủ sĩ số</option>
      </select>
    </div>

    <div className="form-group" style={{ marginBottom: 0, gridColumn: '1 / -1' }}>
      <label style={{ color: textPrimary }}>Tên lớp học *</label>
      <input
        type="text"
        className="input"
        style={{ width: '100%' }}
        placeholder="VD: Toán 12 — Chinh phục THPTQG"
        value={form.className}
        onChange={(e) => onChange({ ...form, className: e.target.value })}
        required
      />
    </div>

    <div className="form-group" style={{ marginBottom: 0 }}>
      <label style={{ color: textPrimary }}>Ngày học *</label>
      <input
        type="text"
        className="input"
        style={{ width: '100%' }}
        placeholder="VD: Thứ 3 & Thứ 5"
        value={form.days}
        onChange={(e) => onChange({ ...form, days: e.target.value })}
        required
      />
    </div>

    <div className="form-group" style={{ marginBottom: 0 }}>
      <label style={{ color: textPrimary }}>Giờ học *</label>
      <input
        type="text"
        className="input"
        style={{ width: '100%' }}
        placeholder="VD: 18:00 – 19:45"
        value={form.time}
        onChange={(e) => onChange({ ...form, time: e.target.value })}
        required
      />
    </div>

    <div className="form-group" style={{ marginBottom: 0 }}>
      <label style={{ color: textPrimary }}>Địa điểm</label>
      <input
        type="text"
        className="input"
        style={{ width: '100%' }}
        placeholder="Trung tâm Tri thức NP"
        value={form.location}
        onChange={(e) => onChange({ ...form, location: e.target.value })}
      />
    </div>

    <div className="form-group" style={{ marginBottom: 0, gridColumn: '1 / -1' }}>
      <label style={{ color: textPrimary }}>Hình thức</label>
      <input
        type="text"
        className="input"
        style={{ width: '100%' }}
        placeholder="Trực tiếp + Video ghi hình"
        value={form.mode}
        onChange={(e) => onChange({ ...form, mode: e.target.value })}
      />
    </div>

    <div className="form-group" style={{ marginBottom: 0, gridColumn: '1 / -1' }}>
      <label style={{ color: textPrimary }}>Ghi chú thêm</label>
      <input
        type="text"
        className="input"
        style={{ width: '100%' }}
        placeholder="VD: Tặng trọn bộ sách & tài khoản App"
        value={form.note}
        onChange={(e) => onChange({ ...form, note: e.target.value })}
      />
    </div>

    <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
      {onCancel && (
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Hủy
        </button>
      )}
      <button type="submit" className="btn btn-primary">
        {submitIcon}
        <span>{submitLabel}</span>
      </button>
    </div>
  </form>
);

/**
 * Reusable schedule management form & list shared between Teacher Settings and Landing Schedule Modal.
 */
export const TeachingSchedulePanel = ({
  scheduleList,
  onSaveSuccess,
  onClose,
  onOpenLandingSchedule,
  compact = false,
}) => {
  const [items, setItems] = useState(() =>
    Array.isArray(scheduleList) ? scheduleList : DEFAULT_TEACHING_SCHEDULE
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(!Array.isArray(scheduleList));
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    if (Array.isArray(scheduleList)) {
      setItems(scheduleList);
      setIsLoading(false);
      return undefined;
    }
    let active = true;
    setIsLoading(true);
    getTeachingSchedule(true)
      .then((list) => {
        if (active && Array.isArray(list)) setItems(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scheduleList]);

  const persistList = async (nextItems, closeModal = false) => {
    setItems(nextItems);
    setIsSaving(true);
    setSaveMsg('');
    const res = await saveTeachingSchedule(nextItems);
    onSaveSuccess?.(nextItems);
    setIsSaving(false);
    setSaveMsg(
      res?.success === false
        ? 'Đã lưu cục bộ (chưa đồng bộ Cloud).'
        : 'Đã lưu & cập nhật trực tiếp lên Landing Page!'
    );
    if (closeModal && onClose && !compact) {
      onClose();
    }
  };

  const handleToggleEdit = (item) => {
    if (editingId === item.id) {
      setEditingId(null);
      return;
    }
    setEditingId(item.id);
    setEditForm({ ...EMPTY_FORM, ...item });
  };

  const handleSaveInlineEdit = async (e) => {
    e.preventDefault();
    if (!editForm.className.trim() || !editForm.days.trim() || !editForm.time.trim()) return;
    const nextItems = items.map((it) =>
      it.id === editingId ? { ...editForm, id: editingId } : it
    );
    setEditingId(null);
    await persistList(nextItems);
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!addForm.className.trim() || !addForm.days.trim() || !addForm.time.trim()) return;
    const newId = `tkb-${Date.now()}`;
    const nextItems = [...items, { ...addForm, id: newId }];
    setAddForm(EMPTY_FORM);
    setShowAddForm(false);
    await persistList(nextItems);
  };

  const handleDelete = async (id) => {
    const nextItems = items.filter((it) => it.id !== id);
    if (editingId === id) {
      setEditingId(null);
    }
    await persistList(nextItems);
  };

  const handleMove = async (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const nextItems = [...items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(target, 0, moved);
    await persistList(nextItems);
  };

  const surfaceSoft = 'var(--surface-raised, var(--lp-surface-soft, #f8fafc))';
  const surfaceBg = 'var(--surface-color, var(--lp-surface, #ffffff))';
  const borderClr = 'var(--border-color, var(--lp-border, #e2e8f0))';
  const textPrimary = 'var(--text-primary, var(--lp-text, #0f172a))';
  const textMuted = 'var(--text-secondary, var(--lp-text-muted, #64748b))';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {onOpenLandingSchedule && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            flexWrap: 'wrap',
            padding: '0.7rem 0.9rem',
            borderRadius: '10px',
            background: 'var(--sub-heading-bg, rgba(16, 185, 129, 0.1))',
            border: '1px solid var(--border-strong, rgba(16, 185, 129, 0.3))',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: textPrimary, lineHeight: 1.45 }}>
            Bấm biểu tượng bút chì trên từng lớp để sửa trực tiếp. Thay đổi sẽ đồng bộ ngay ra{' '}
            <strong>Landing Page</strong>.
          </div>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onOpenLandingSchedule}
            style={{
              padding: '0.38rem 0.75rem',
              fontSize: '0.78rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              flexShrink: 0,
            }}
          >
            <ExternalLink size={14} />
            <span>Xem trên Landing Page</span>
          </button>
        </div>
      )}

      {/* Nút mở form thêm lớp mới */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <strong style={{ fontSize: '0.88rem', color: textPrimary }}>
          Danh sách lớp hiện tại ({items.length})
        </strong>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowAddForm((prev) => !prev)}
          style={{ padding: '0.4rem 0.85rem', fontSize: '0.82rem' }}
        >
          {showAddForm ? <ChevronUp size={15} /> : <Plus size={15} />}
          <span>{showAddForm ? 'Thu gọn khung thêm' : 'Thêm lớp mới'}</span>
          {!showAddForm && <ChevronDown size={14} />}
        </button>
      </div>

      {showAddForm && (
        <ScheduleFormFields
          form={addForm}
          onChange={setAddForm}
          onSubmit={handleAddItem}
          onCancel={() => {
            setShowAddForm(false);
            setAddForm(EMPTY_FORM);
          }}
          submitLabel="Thêm vào lịch"
          submitIcon={<Plus size={15} />}
          textPrimary={textPrimary}
          surfaceSoft={surfaceSoft}
          borderClr={borderClr}
        />
      )}

      {/* Danh sách hiện có (sửa trực tiếp ngay tại từng dòng) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {isLoading ? (
          <div style={{ fontSize: '0.82rem', color: textMuted, padding: '0.6rem 0' }}>
            Đang tải thời khóa biểu...
          </div>
        ) : items.length === 0 ? (
          <div
            style={{
              fontSize: '0.82rem',
              color: textMuted,
              padding: '0.9rem',
              borderRadius: '10px',
              border: `1px dashed ${borderClr}`,
              textAlign: 'center',
            }}
          >
            Chưa có lịch lớp nào. Bấm &ldquo;Thêm lớp mới&rdquo; để tạo thời khóa biểu.
          </div>
        ) : (
          items.map((item, idx) => {
            const st = STATUS_BADGE_MAP[item.status] || STATUS_BADGE_MAP.open;
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                  padding: '0.7rem 0.85rem',
                  borderRadius: '12px',
                  background: surfaceSoft,
                  border: `1.5px solid ${isEditing ? 'var(--primary-color, #10b981)' : borderClr}`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.6rem',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.86rem', fontWeight: 700, color: textPrimary }}>
                        {formatGradePrefix(item.grade)} {item.className}
                      </span>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          padding: '1px 7px',
                          borderRadius: '999px',
                          color: st.color,
                          background: st.bg,
                        }}
                      >
                        {st.label}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: textMuted, marginTop: '2px' }}>
                      {item.days} · {item.time} · {item.location}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.2rem', flexShrink: 0, alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0 || isSaving}
                      title="Đưa lên"
                      style={{ opacity: idx === 0 ? 0.35 : 1 }}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === items.length - 1 || isSaving}
                      title="Đưa xuống"
                      style={{ opacity: idx === items.length - 1 ? 0.35 : 1 }}
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => handleToggleEdit(item)}
                      title={isEditing ? 'Đóng khung sửa' : 'Sửa lớp này'}
                      style={
                        isEditing
                          ? {
                              background: 'var(--primary-color, #10b981)',
                              color: '#ffffff',
                            }
                          : undefined
                      }
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => handleDelete(item.id)}
                      disabled={isSaving}
                      title="Xóa lớp này"
                      style={{ color: '#ef4444' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <ScheduleFormFields
                    form={editForm}
                    onChange={setEditForm}
                    onSubmit={handleSaveInlineEdit}
                    onCancel={() => setEditingId(null)}
                    submitLabel="Lưu thay đổi"
                    submitIcon={<Save size={15} />}
                    textPrimary={textPrimary}
                    surfaceSoft={surfaceBg}
                    borderClr={borderClr}
                  />
                )}
              </div>
            );
          })
        )}
      </div>

      {saveMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.82rem',
            fontWeight: 600,
            color: 'var(--secondary-color, #15803d)',
          }}
        >
          <CheckCircle size={15} />
          <span>{saveMsg}</span>
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.65rem', paddingTop: '0.25rem' }}>
        {!compact && onClose && (
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Đóng
          </button>
        )}
        <button
          type="button"
          className="btn btn-primary"
          style={{ flex: 1, justifyContent: 'center' }}
          onClick={() => persistList(items, true)}
          disabled={isSaving}
        >
          <Save size={16} />
          <span>{isSaving ? 'Đang đồng bộ...' : 'Đồng Bộ Thời Khóa Biểu Lên Landing Page'}</span>
        </button>
      </div>
    </div>
  );
};

export default function ScheduleEditorModal({ isOpen, onClose, scheduleList, onSaveSuccess }) {
  if (!isOpen) return null;
  return (
    <div className="lp-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="welcome-step-card"
        style={{ maxWidth: '680px', maxHeight: '90dvh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="step-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CalendarDays size={19} style={{ color: 'var(--lp-emerald)' }} />
            <h3>Quản Lý Thời Khóa Biểu Giảng Dạy</h3>
          </div>
          <button type="button" className="btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="step-body" style={{ overflowY: 'auto' }}>
          <TeachingSchedulePanel
            scheduleList={scheduleList}
            onSaveSuccess={onSaveSuccess}
            onClose={onClose}
          />
        </div>
      </div>
    </div>
  );
}
