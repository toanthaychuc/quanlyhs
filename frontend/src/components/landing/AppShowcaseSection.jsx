import React, { useState } from 'react';
import {
  Box,
  ClipboardCheck,
  Sigma,
  FolderOpen,
  Maximize2,
  ArrowRight,
  CheckCircle2,
  Flame,
} from 'lucide-react';

const APP_FEATURES = [
  {
    id: 'interactive',
    shortTitle: 'Học liệu 2D/3D',
    title: 'Học liệu tương tác 2D/3D',
    sub: '14 mô hình trực quan Toán 10–12',
    icon: Box,
    color: '#60a5fa',
    bg: 'var(--lp-blue-soft)',
    badge: 'Hết "mơ hồ" hình không gian & tích phân',
    bullets: [
      'Xoay 360° tìm góc, thiết diện hình không gian cực dễ nhìn',
      'Kéo thanh trượt thấy ngay hình & đồ thị hàm số thay đổi',
    ],
  },
  {
    id: 'exams',
    shortTitle: 'Thi thử 2025+',
    title: 'Thi thử & Chấm điểm ngay',
    sub: 'Đủ 4 dạng chuẩn đề mới 2025+',
    icon: ClipboardCheck,
    color: 'var(--lp-emerald)',
    bg: 'var(--lp-emerald-soft)',
    badge: 'Nhận diện câu yếu — sửa sai tức thì',
    bullets: [
      'Đề bám sát từng bài + Giữa/Cuối kì + THPTQG',
      'Nộp xong chấm liền, tự lưu bài để xem lại trên điện thoại',
    ],
  },
  {
    id: 'formulas',
    shortTitle: 'Tra công thức',
    title: 'Tra công thức nhanh',
    sub: 'Tìm chính xác trong 3 giây',
    icon: Sigma,
    color: 'var(--lp-amber)',
    bg: 'var(--lp-amber-soft)',
    badge: 'Quên công thức là tra ra ngay',
    bullets: [
      'Đủ công thức Toán 10–11–12 rõ ràng, kèm hình vẽ minh họa',
      'Sắp xếp theo từng chương giúp tra cứu siêu nhanh',
    ],
  },
  {
    id: 'docs',
    shortTitle: 'Kho PDF & BTVN',
    title: 'Kho Tài liệu PDF & BTVN',
    sub: 'Đồng bộ đầy đủ theo từng lớp',
    icon: FolderOpen,
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    badge: 'Ngăn nắp — Gọn gàng — Dễ ôn tập',
    bullets: [
      'Tài liệu phân theo từng chương & chuyên đề lớp thầy',
      'Không sợ mất đề giấy, xem & tải mọi lúc mọi nơi',
    ],
  },
];

const AppShowcaseSection = ({ onOpenInfographic, onTryGuest }) => {
  const [mobileIdx, setMobileIdx] = useState(0);
  const base = import.meta.env.BASE_URL;

  return (
    <div className="lp-slide-inner">
      <div className="lp-sec-head">
        <div className="lp-sec-title-group">
          <h2>Ứng Dụng Học Toán Thông Minh &amp; Trực Quan</h2>
          <p>
            Tích hợp 4 công cụ cốt lõi giúp học sinh hiểu bản chất, luyện đề hiệu quả — miễn phí 100% cho học sinh lớp thầy.
          </p>
        </div>
        <div className="lp-sec-actions">
          <button
            type="button"
            className="lp-btn-outline"
            onClick={() =>
              onOpenInfographic({
                title: 'Giới Thiệu App Toán Thầy Công Chức',
                src: `${base}landing/infographic-app.webp`,
                downloadName: 'Infographic_App_Toan_Thay_Chuc.webp',
              })
            }
          >
            <Maximize2 size={15} />
            <span>Xem Infographic gốc</span>
          </button>
          <button type="button" className="lp-btn-emerald" onClick={onTryGuest}>
            <span>Học thử App ngay</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      {/* Bộ chọn tính năng gọn trên Mobile */}
      <div className="lp-pill-switcher" data-horizontal-scroll="true">
        {APP_FEATURES.map((feat, idx) => (
          <button
            key={feat.id}
            type="button"
            className={mobileIdx === idx ? 'active' : ''}
            onClick={() => setMobileIdx(idx)}
          >
            {feat.shortTitle}
          </button>
        ))}
      </div>

      <div className="lp-app-grid">
        {APP_FEATURES.map((feat, idx) => {
          const IconComp = feat.icon;
          return (
            <article
              key={feat.id}
              className={`lp-card lp-app-card ${mobileIdx !== idx ? 'lp-mobile-hidden' : ''}`}
            >
              <div className="lp-app-card-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span className="lp-app-icon" style={{ background: feat.bg, color: feat.color }}>
                    <IconComp size={19} />
                  </span>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700 }}>{feat.title}</h3>
                    <span style={{ fontSize: '0.76rem', color: 'var(--lp-text-muted)' }}>{feat.sub}</span>
                  </div>
                </div>
              </div>

              <ul className="lp-strengths-list" style={{ gap: '0.32rem' }}>
                {feat.bullets.map((b, bIdx) => (
                  <li key={bIdx}>
                    <CheckCircle2 size={14} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              <div
                style={{
                  marginTop: 'auto',
                  padding: '0.42rem 0.7rem',
                  borderRadius: '10px',
                  background: feat.bg,
                  color: feat.color,
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                {feat.badge}
              </div>
            </article>
          );
        })}
      </div>

      {/* Động lực tự học: Rank Cú, Streak & Hỏi đáp */}
      <div className="lp-card lp-app-rank-bar">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.22rem', flex: '1 1 280px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', fontWeight: 700, color: 'var(--lp-amber)' }}>
            <Flame size={15} />
            <span>ĐỘNG LỰC TỰ HỌC — HỆ THỐNG RANK CÚ &amp; CHUỖI STREAK</span>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--lp-text-muted)' }}>
            Cày XP lên Rank từ Trứng Cú Nhỏ đến Cú Thủ Khoa • Tích điểm thi đua cùng lớp • Hỏi đáp trực tiếp trên App.
          </span>
        </div>

        <div className="lp-rank-owls">
          <div className="lp-rank-owl-item">
            <img src={`${base}ranks/rank_1_egg.jpg`} alt="Trứng Cú" loading="lazy" />
            <span>Trứng Cú</span>
          </div>
          <span style={{ color: 'var(--lp-text-subtle)' }}>→</span>
          <div className="lp-rank-owl-item">
            <img src={`${base}ranks/rank_6_wise.jpg`} alt="Cú Thông Thái" loading="lazy" />
            <span>Thông Thái</span>
          </div>
          <span style={{ color: 'var(--lp-text-subtle)' }}>→</span>
          <div className="lp-rank-owl-item">
            <img src={`${base}ranks/rank_9_king.jpg`} alt="Cú Thủ Khoa" loading="lazy" />
            <span>Thủ Khoa</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppShowcaseSection;
