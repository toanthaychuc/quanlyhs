import React, { useState, useEffect } from 'react';
import {
  Clock,
  Calendar,
  MapPin,
  Laptop,
  Edit3,
  ExternalLink,
} from 'lucide-react';
import ScheduleEditorModal from './ScheduleEditorModal';

const GRADE_FILTERS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: '10', label: 'Lớp 10' },
  { id: '11', label: 'Lớp 11' },
  { id: '12', label: 'Lớp 12' },
  { id: 'THPTQG', label: 'THPTQG' },
  { id: 'VACT', label: 'VACT' },
];

const STATUS_LABELS = {
  open: 'Đang nhận HS',
  upcoming: 'Sắp khai giảng',
  full: 'Đủ sĩ số',
};

const ScheduleSection = ({
  scheduleList,
  onScheduleChange,
  isTeacher,
  zaloUrl,
  onJumpContact,
  onModalStateChange,
}) => {
  const [gradeFilter, setGradeFilter] = useState('ALL');
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  useEffect(() => {
    onModalStateChange?.(isEditorOpen);
    return () => onModalStateChange?.(false);
  }, [isEditorOpen, onModalStateChange]);

  const filteredList =
    gradeFilter === 'ALL'
      ? scheduleList
      : scheduleList.filter((item) => item.grade === gradeFilter);

  return (
    <div className="lp-slide-inner">
      <div className="lp-sec-head">
        <div className="lp-sec-title-group">
          <h2>Thời Khóa Biểu Giảng Dạy</h2>
          <p>
            Lịch học cập nhật trực tiếp từ thầy — chọn khối lớp phù hợp và liên hệ giữ chỗ học thử ngay.
          </p>
        </div>

        <div className="lp-sec-actions">
          {isTeacher && (
            <button
              type="button"
              className="lp-btn-outline"
              onClick={() => setIsEditorOpen(true)}
            >
              <Edit3 size={15} />
              <span>Quản lý Thời khóa biểu</span>
            </button>
          )}
          <button type="button" className="lp-btn-emerald" onClick={onJumpContact}>
            <span>Đăng ký học thử</span>
          </button>
        </div>
      </div>

      <div className="lp-filter-bar" data-horizontal-scroll="true">
        {GRADE_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`lp-filter-pill ${gradeFilter === f.id ? 'active' : ''}`}
            onClick={() => setGradeFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="lp-slide-scroll-area" data-slide-scroll="true">
        {filteredList.length === 0 ? (
          <div className="lp-card" style={{ padding: '32px', textAlign: 'center', color: 'var(--lp-text-muted)' }}>
            Chưa có lịch lớp nào ở nhóm này. Vui lòng chọn khối khác hoặc liên hệ trực tiếp với thầy.
          </div>
        ) : (
          <div className="lp-schedule-grid">
            {filteredList.map((item) => (
              <article key={item.id} className="lp-card lp-tkb-card">
                <div className="lp-tkb-top">
                  <span className="lp-grade-badge">
                    {item.grade === 'THPTQG' || item.grade === 'VACT' ? item.grade : `Toán ${item.grade}`}
                  </span>
                  <span className={`lp-status-badge ${item.status || 'open'}`}>
                    {STATUS_LABELS[item.status] || STATUS_LABELS.open}
                  </span>
                </div>

                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: 'var(--lp-text)' }}>
                  {item.className}
                </h3>

                <div className="lp-tkb-meta">
                  <span className="lp-tkb-meta-item">
                    <Calendar size={15} strokeWidth={1.5} style={{ color: 'var(--lp-text-muted)', flexShrink: 0 }} />
                    <strong>{item.days}</strong>
                  </span>
                  <span className="lp-tkb-meta-item">
                    <Clock size={15} strokeWidth={1.5} style={{ color: 'var(--lp-text-muted)', flexShrink: 0 }} />
                    <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{item.time}</strong>
                  </span>
                  <span className="lp-tkb-meta-item">
                    <MapPin size={15} strokeWidth={1.5} style={{ color: 'var(--lp-text-muted)', flexShrink: 0 }} />
                    <span>{item.location}</span>
                  </span>
                  <span className="lp-tkb-meta-item">
                    <Laptop size={15} strokeWidth={1.5} style={{ color: 'var(--lp-text-muted)', flexShrink: 0 }} />
                    <span>{item.mode}</span>
                  </span>
                </div>

                {item.note && (
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--lp-text-muted)', lineHeight: 1.4 }}>
                    {item.note}
                  </p>
                )}

                <div style={{ marginTop: 'auto', paddingTop: '0.25rem' }}>
                  <a
                    href={zaloUrl || 'https://zalo.me/0859679132'}
                    target="_blank"
                    rel="noreferrer"
                    className="lp-btn-outline"
                    style={{ textDecoration: 'none', width: '100%', justifyContent: 'center' }}
                  >
                    <span>Tư vấn &amp; đăng ký lớp này</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <ScheduleEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        scheduleList={scheduleList}
        onSaveSuccess={onScheduleChange}
      />
    </div>
  );
};

export default ScheduleSection;
