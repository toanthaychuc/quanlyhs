import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Volume2,
  VolumeX,
  CheckCircle2,
  Edit3,
  Save,
  X,
  CalendarDays,
  PhoneCall,
} from 'lucide-react';
import { saveTeacherProfile } from '../../services/landingService';

const TeacherVideoSection = ({
  profile,
  onProfileChange,
  isTeacher,
  isActive,
  onJumpSchedule,
  onJumpContact,
  onModalStateChange,
}) => {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [mobileView, setMobileView] = useState('profile'); // 'profile' | 'video'

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    onModalStateChange?.(isEditing);
    return () => onModalStateChange?.(false);
  }, [isEditing, onModalStateChange]);

  // Tự động tạm dừng video khi chuyển sang tab khác
  useEffect(() => {
    const vid = videoRef.current;
    if (!isActive && vid && !vid.paused) {
      vid.pause();
      setIsPlaying(false);
    }
  }, [isActive]);

  const handlePlayToggle = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = (e) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    const cleaned = {
      ...draft,
      fullName: draft.fullName.trim() || profile.fullName,
      title: draft.title.trim() || profile.title,
      bio: draft.bio.trim() || profile.bio,
      strengths: (draft.strengths || []).map((s) => s.trim()).filter(Boolean),
    };
    await saveTeacherProfile(cleaned);
    onProfileChange(cleaned);
    setIsSaving(false);
    setIsEditing(false);
  };

  return (
    <div className="lp-slide-inner">
      <div className="lp-pill-switcher" data-horizontal-scroll="true">
        <button
          type="button"
          className={mobileView === 'profile' ? 'active' : ''}
          onClick={() => setMobileView('profile')}
        >
          Hồ sơ Giáo viên
        </button>
        <button
          type="button"
          className={mobileView === 'video' ? 'active' : ''}
          onClick={() => setMobileView('video')}
        >
          Video Quảng cáo (9:16)
        </button>
      </div>

      <div className="lp-teacher-grid">
        {/* Cột Hồ sơ Giáo viên */}
        <div
          className={`lp-card lp-teacher-card ${mobileView === 'video' ? 'lp-mobile-hidden' : ''}`}
        >
          <div className="lp-teacher-top">
            <div className="lp-workplace-badges">
              <span className="lp-workplace-pill">
                <img src={`${import.meta.env.BASE_URL}logos/logo_thth.jpg`} alt="Logo THTH" />
                THTH — ĐH Sư phạm TP.HCM
              </span>
              <span className="lp-workplace-pill">
                <img src={`${import.meta.env.BASE_URL}logos/logo_np_v2.jpg`} alt="Logo Trung tâm NP" />
                Trung tâm Tri thức NP
              </span>
            </div>

            {isTeacher && (
              <button
                type="button"
                className="lp-btn-outline"
                onClick={() => {
                  setDraft(profile);
                  setIsEditing(true);
                }}
              >
                <Edit3 size={14} />
                <span>Chỉnh sửa giới thiệu</span>
              </button>
            )}
          </div>

          <div>
            <h2 className="lp-teacher-name">{profile.fullName}</h2>
            <p className="lp-teacher-role">{profile.title}</p>
          </div>

          <p className="lp-teacher-bio">{profile.bio}</p>

          <div className="lp-metrics-grid">
            {(profile.highlights || []).map((item, idx) => (
              <div key={idx} className="lp-metric-box">
                <div className="lp-metric-val">{item.value}</div>
                <div className="lp-metric-lbl">{item.label}</div>
              </div>
            ))}
          </div>

          <ul className="lp-strengths-list">
            {(profile.strengths || []).map((txt, idx) => (
              <li key={idx}>
                <CheckCircle2 size={16} />
                <span>{txt}</span>
              </li>
            ))}
          </ul>

          <div className="lp-sec-actions" style={{ marginTop: '0.25rem' }}>
            <button type="button" className="lp-btn-emerald" onClick={onJumpSchedule}>
              <CalendarDays size={15} />
              <span>Xem Thời khóa biểu</span>
            </button>
            <button type="button" className="lp-btn-outline" onClick={onJumpContact}>
              <PhoneCall size={15} />
              <span>Liên hệ tư vấn</span>
            </button>
          </div>
        </div>

        {/* Cột Video Quảng Cáo 9:16 */}
        <div className={`lp-phone-wrap ${mobileView === 'profile' ? 'lp-mobile-hidden' : ''}`}>
          <div className="lp-phone-bezel">
            <div className="lp-phone-screen">
              <video
                ref={videoRef}
                className="lp-phone-video"
                src={`${import.meta.env.BASE_URL}media/video-quang-cao.mp4`}
                poster={`${import.meta.env.BASE_URL}media/video-quang-cao-poster.jpg`}
                controls={isPlaying}
                playsInline
                preload="metadata"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
              />

              {!isPlaying && (
                <button
                  type="button"
                  className="lp-video-play-overlay"
                  onClick={handlePlayToggle}
                  aria-label="Phát video giới thiệu Toán thầy Công Chức"
                >
                  <span className="lp-video-play-circle">
                    <Play size={26} fill="currentColor" style={{ marginLeft: '3px' }} />
                  </span>
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, textShadow: '0 2px 8px rgba(0,0,0,0.6)' }}>
                    Xem Video Giới Thiệu (1:18)
                  </span>
                </button>
              )}

              {isPlaying && (
                <button
                  type="button"
                  onClick={handleToggleMute}
                  title={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                  style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.2)',
                    background: 'rgba(11, 13, 20, 0.85)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
              )}
            </div>
          </div>
          <div className="lp-video-caption">
            Video giới thiệu lộ trình Toán 10 · 11 · 12 &amp; Hệ sinh thái học tập
          </div>
        </div>
      </div>

      {/* Modal Sửa thông tin dành riêng cho Giáo viên */}
      {isEditing && (
        <div className="lp-modal-backdrop" onClick={() => setIsEditing(false)}>
          <div
            className="welcome-step-card"
            style={{ maxWidth: '520px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="step-header">
              <h3>Chỉnh Sửa Giới Thiệu Giáo Viên</h3>
              <button type="button" className="btn-icon" onClick={() => setIsEditing(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="step-body">
              <div className="form-group">
                <label>Họ và tên hiển thị</label>
                <input
                  type="text"
                  className="input"
                  value={draft.fullName || ''}
                  onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Chức danh / Chuyên môn</label>
                <input
                  type="text"
                  className="input"
                  value={draft.title || ''}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Đoạn giới thiệu ngắn</label>
                <textarea
                  className="input"
                  rows={3}
                  value={draft.bio || ''}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Điểm nổi bật (mỗi dòng 1 ý)</label>
                <textarea
                  className="input"
                  rows={3}
                  value={(draft.strengths || []).join('\n')}
                  onChange={(e) =>
                    setDraft({ ...draft, strengths: e.target.value.split('\n') })
                  }
                />
              </div>
              <div style={{ display: 'flex', gap: '0.65rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsEditing(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={isSaving}
                >
                  <Save size={16} />
                  <span>{isSaving ? 'Đang lưu...' : 'Lưu lên hệ thống'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherVideoSection;
