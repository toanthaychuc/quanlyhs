import React, { useState } from 'react';
import { Plus, Trash2, Save, X, CalendarDays, Edit2 } from 'lucide-react';
import { saveTeachingSchedule } from '../../services/landingService';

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

const ScheduleEditorInner = ({ onClose, scheduleList, onSaveSuccess }) => {
  const [items, setItems] = useState(() => (Array.isArray(scheduleList) ? scheduleList : []));
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const handleStartEdit = (item) => {
    setEditingId(item.id);
    setForm({ ...item });
  };

  const handleUpsertLocal = (e) => {
    e.preventDefault();
    if (!form.className.trim() || !form.days.trim() || !form.time.trim()) return;

    if (editingId) {
      setItems((prev) =>
        prev.map((it) => (it.id === editingId ? { ...form, id: editingId } : it))
      );
      setEditingId(null);
    } else {
      const newId = `tkb-${Date.now()}`;
      setItems((prev) => [...prev, { ...form, id: newId }]);
    }
    setForm(EMPTY_FORM);
  };

  const handleDelete = (id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setForm(EMPTY_FORM);
    }
  };

  const handlePersistAll = async () => {
    setIsSaving(true);
    await saveTeachingSchedule(items);
    onSaveSuccess(items);
    setIsSaving(false);
    onClose();
  };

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

        <div className="step-body" style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Form thêm / sửa */}
          <form
            onSubmit={handleUpsertLocal}
            style={{
              padding: '0.9rem',
              borderRadius: '14px',
              background: 'var(--lp-surface-soft)',
              border: '1px solid var(--lp-border)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.65rem',
            }}
          >
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Khối / Chương trình</label>
              <select
                className="input"
                value={form.grade}
                onChange={(e) => setForm({ ...form, grade: e.target.value })}
              >
                <option value="10">Lớp 10</option>
                <option value="11">Lớp 11</option>
                <option value="12">Lớp 12</option>
                <option value="VACT">THPTQG &amp; VACT</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Trạng thái nhận lớp</label>
              <select
                className="input"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="open">Đang nhận HS</option>
                <option value="upcoming">Sắp khai giảng</option>
                <option value="full">Đã đủ sĩ số</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0, gridColumn: '1 / -1' }}>
              <label>Tên lớp học *</label>
              <input
                type="text"
                className="input"
                placeholder="VD: Toán 12 — Chinh phục THPTQG"
                value={form.className}
                onChange={(e) => setForm({ ...form, className: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Ngày học *</label>
              <input
                type="text"
                className="input"
                placeholder="VD: Thứ 3 & Thứ 5"
                value={form.days}
                onChange={(e) => setForm({ ...form, days: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Giờ học *</label>
              <input
                type="text"
                className="input"
                placeholder="VD: 18:00 – 19:45"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Địa điểm</label>
              <input
                type="text"
                className="input"
                placeholder="Trung tâm Tri thức NP"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Hình thức</label>
              <input
                type="text"
                className="input"
                placeholder="Trực tiếp + Video ghi hình"
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0, gridColumn: '1 / -1' }}>
              <label>Ghi chú thêm</label>
              <input
                type="text"
                className="input"
                placeholder="VD: Tặng trọn bộ sách & tài khoản App"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>

            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                  }}
                >
                  Hủy sửa
                </button>
              )}
              <button type="submit" className="btn btn-primary">
                <Plus size={15} />
                <span>{editingId ? 'Cập nhật dòng này' : 'Thêm vào lịch'}</span>
              </button>
            </div>
          </form>

          {/* Danh sách hiện có */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <strong style={{ fontSize: '0.84rem' }}>Danh sách lớp hiện tại ({items.length})</strong>
            {items.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  padding: '0.65rem 0.8rem',
                  borderRadius: '12px',
                  background: 'var(--lp-surface-soft)',
                  border: '1px solid var(--lp-border)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                    [Khối {item.grade}] {item.className}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--lp-text-muted)' }}>
                    {item.days} · {item.time} · {item.location}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.25rem', flexShrink: 0 }}>
                  <button
                    type="button"
                    className="lp-icon-btn"
                    onClick={() => handleStartEdit(item)}
                    title="Sửa lớp này"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    type="button"
                    className="lp-icon-btn"
                    onClick={() => handleDelete(item.id)}
                    title="Xóa lớp này"
                    style={{ color: '#f87171' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', paddingTop: '0.4rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Đóng
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={handlePersistAll}
              disabled={isSaving}
            >
              <Save size={16} />
              <span>{isSaving ? 'Đang đồng bộ...' : 'Lưu Thời Khóa Biểu Lên Cloud'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ScheduleEditorModal({ isOpen, onClose, scheduleList, onSaveSuccess }) {
  if (!isOpen) return null;
  return <ScheduleEditorInner onClose={onClose} scheduleList={scheduleList} onSaveSuccess={onSaveSuccess} />;
}
