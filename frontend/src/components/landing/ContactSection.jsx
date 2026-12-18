import React, { useState } from 'react';
import {
  MessageSquare,
  Globe,
  MonitorPlay,
  ExternalLink,
  Copy,
  Check,
  MapPin,
  ArrowUp,
  LogIn,
} from 'lucide-react';

const ContactSection = ({
  profile,
  socialLinks,
  onJumpTop,
  onOpenLogin,
  isRevisitMode,
  onReturnToApp,
}) => {
  const [copiedPhone, setCopiedPhone] = useState(false);
  const base = import.meta.env.BASE_URL;

  const phoneMatch = String(socialLinks?.zalo || '').match(/0\d{8,10}/);
  const displayPhone = phoneMatch ? phoneMatch[0] : (profile?.zaloPhoneDisplay || '0859679132');

  const handleCopyPhone = () => {
    if (!navigator?.clipboard) return;
    navigator.clipboard.writeText(displayPhone).then(() => {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 1800);
    }).catch(() => {});
  };

  return (
    <div className="lp-slide-inner">
      <div className="lp-sec-head">
        <div className="lp-sec-title-group">
          <h2>Liên Hệ Giáo Viên &amp; Đăng Ký Học Thử</h2>
          <p>
            Kết nối trực tiếp với Thầy Lê Công Chức để được tư vấn lộ trình, xếp lớp phù hợp và nhận trọn bộ tài liệu.
          </p>
        </div>
        <div className="lp-sec-actions">
          <button type="button" className="lp-btn-outline" onClick={onJumpTop}>
            <ArrowUp size={15} />
            <span>Về đầu trang</span>
          </button>
          {isRevisitMode ? (
            <button type="button" className="lp-btn-emerald" onClick={onReturnToApp}>
              <span>Quay lại lớp học</span>
            </button>
          ) : (
            <button type="button" className="lp-btn-emerald" onClick={onOpenLogin}>
              <LogIn size={15} />
              <span>Đăng nhập ngay</span>
            </button>
          )}
        </div>
      </div>

      <div className="lp-slide-scroll-area" data-slide-scroll="true">
        <div className="lp-contact-grid">
          {/* Các kênh liên hệ đồng bộ với Forum.jsx (Ẩn email quản trị theo quy tắc P0) */}
          <div className="lp-contact-channels">
            <div className="lp-card lp-channel-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <span className="lp-app-icon lp-app-icon-sm">
                    <MessageSquare size={16} strokeWidth={1.6} />
                  </span>
                  <div>
                    <strong style={{ display: 'block', fontSize: '15px', fontWeight: 600 }}>Zalo trực tiếp</strong>
                    <span style={{ fontSize: '13px', color: 'var(--lp-text-muted)', fontVariantNumeric: 'tabular-nums' }}>SĐT: {displayPhone}</span>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--lp-text-muted)', lineHeight: 1.5 }}>
                  Gửi tin nhắn tư vấn xếp lớp, hỏi bài tập vướng hoặc xin lịch học thử nhanh nhất.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <a
                  href={socialLinks?.zalo || 'https://zalo.me/0859679132'}
                  target="_blank"
                  rel="noreferrer"
                  className="lp-btn-emerald"
                  style={{ textDecoration: 'none', flex: 1, justifyContent: 'center' }}
                >
                  <span>Nhắn Zalo thầy</span>
                  <ExternalLink size={14} strokeWidth={1.6} />
                </a>
                <button
                  type="button"
                  className="lp-icon-btn"
                  onClick={handleCopyPhone}
                  title="Sao chép số điện thoại Zalo"
                >
                  {copiedPhone ? <Check size={15} style={{ color: 'var(--lp-emerald)' }} /> : <Copy size={15} strokeWidth={1.6} />}
                </button>
              </div>
            </div>

            <div className="lp-card lp-channel-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <span className="lp-app-icon lp-app-icon-sm">
                    <Globe size={16} strokeWidth={1.6} />
                  </span>
                  <div>
                    <strong style={{ display: 'block', fontSize: '15px', fontWeight: 600 }}>Facebook cá nhân</strong>
                    <span style={{ fontSize: '13px', color: 'var(--lp-text-muted)' }}>Cập nhật thông báo và tài liệu</span>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--lp-text-muted)', lineHeight: 1.5 }}>
                  Theo dõi lịch khai giảng, chia sẻ kinh nghiệm học Toán và kết nối phụ huynh.
                </p>
              </div>
              <a
                href={socialLinks?.facebook || 'https://facebook.com/lchwcs37'}
                target="_blank"
                rel="noreferrer"
                className="lp-btn-outline"
                style={{ textDecoration: 'none', justifyContent: 'center' }}
              >
                <span>Mở Facebook</span>
                <ExternalLink size={14} strokeWidth={1.6} />
              </a>
            </div>

            <div className="lp-card lp-channel-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <span className="lp-app-icon lp-app-icon-sm">
                    <MonitorPlay size={16} strokeWidth={1.6} />
                  </span>
                  <div>
                    <strong style={{ display: 'block', fontSize: '15px', fontWeight: 600 }}>Kênh YouTube bài giảng</strong>
                    <span style={{ fontSize: '13px', color: 'var(--lp-text-muted)' }}>@toanthaychuc</span>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--lp-text-muted)', lineHeight: 1.5 }}>
                  Xem thử phong cách giảng dạy, video ôn tập chuyên đề và hướng dẫn giải đề.
                </p>
              </div>
              <a
                href={socialLinks?.youtube || 'https://youtube.com/@toanthaychuc'}
                target="_blank"
                rel="noreferrer"
                className="lp-btn-outline"
                style={{ textDecoration: 'none', justifyContent: 'center' }}
              >
                <span>Xem kênh YouTube</span>
                <ExternalLink size={14} strokeWidth={1.6} />
              </a>
            </div>

            <div className="lp-card lp-channel-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <span className="lp-app-icon lp-app-icon-sm">
                    <MapPin size={16} strokeWidth={1.6} />
                  </span>
                  <div>
                    <strong style={{ display: 'block', fontSize: '15px', fontWeight: 600 }}>Đơn vị giảng dạy</strong>
                    <span style={{ fontSize: '13px', color: 'var(--lp-text-muted)' }}>TP. Hồ Chí Minh</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13px', color: 'var(--lp-text-muted)' }}>
                  <span>• Trường THTH — ĐH Sư phạm TP.HCM</span>
                  <span>• Trung tâm Tri thức NP</span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <img
                  src={`${base}logos/logo_thth.jpg`}
                  alt="Logo THTH"
                  style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <img
                  src={`${base}logos/logo_np_v2.jpg`}
                  alt="Logo NP"
                  style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover', background: '#fff' }}
                />
                <span style={{ fontSize: '12px', color: 'var(--lp-text-muted)' }}>
                  Học kỹ · Hiểu sâu · Tiến bộ mỗi ngày
                </span>
              </div>
            </div>
          </div>

          {/* Cột QR Beacons */}
          <div className="lp-card lp-qr-card">
            <span className="lp-status-badge open">Quét mã hoặc chạm để mở</span>
            <div className="lp-qr-box">
              <img src={`${base}landing/qr-beacons.svg`} alt="Mã QR Beacons Toán Thầy Công Chức" />
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '1.05rem', marginBottom: '0.25rem' }}>
                Đăng Ký Học Thử &amp; Nhận Lộ Trình
              </strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--lp-text-muted)' }}>
                Tổng hợp đầy đủ kênh liên hệ &amp; form đăng ký tại Beacons
              </span>
            </div>
            <a
              href={profile?.beaconsUrl || 'https://beacons.ai/lchwcs37'}
              target="_blank"
              rel="noreferrer"
              className="lp-btn-emerald"
              style={{ textDecoration: 'none', width: '100%', justifyContent: 'center' }}
            >
              <span>Mở beacons.ai/lchwcs37</span>
              <ExternalLink size={15} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactSection;
