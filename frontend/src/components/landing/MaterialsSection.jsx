import React, { useState } from 'react';
import { Maximize2, CheckCircle2, BookOpen, Award, Layers } from 'lucide-react';

const MATERIAL_GROUPS = [
  {
    id: 'books',
    shortTitle: 'Sách 10–11–12',
    title: 'Tài Liệu Sách Các Khối 10–11–12',
    subtitle: 'Lý thuyết đầy đủ • Phân dạng chi tiết',
    type: 'fan',
    images: [
      { src: 'landing/materials/sach-toan-10.webp', alt: 'Sách Toán 10' },
      { src: 'landing/materials/sach-toan-11.webp', alt: 'Sách Toán 11' },
      { src: 'landing/materials/sach-toan-12.webp', alt: 'Sách Toán 12' },
    ],
    bullets: [
      'Tổng hợp lý thuyết trọng tâm dễ hiểu, khoa học',
      'Phân dạng chi tiết kèm bài tập rèn luyện cuối bài',
      'Bám sát chương trình mới • Mất gốc vẫn theo kịp',
    ],
  },
  {
    id: 'handbook',
    shortTitle: 'Sổ tay THPT',
    title: 'Sổ Tay Toán Học THPT',
    subtitle: 'Cẩm nang kiến thức toàn cấp 10–11–12',
    type: 'duo',
    images: [
      { src: 'landing/materials/sotay-bia.webp', alt: 'Bìa Sổ tay Toán học' },
      { src: 'landing/materials/sotay-trang.webp', alt: 'Trang trong Sổ tay Toán học' },
    ],
    bullets: [
      'Trọn công thức 10–11–12 kèm hình minh họa trực quan',
      'Hệ thống phương pháp giải nhanh, súc tích, dễ nhớ',
      'Nhỏ gọn — Quên công thức là mở ra xem ngay lập tức',
    ],
  },
  {
    id: 'exams',
    shortTitle: 'Bộ đề Ôn thi',
    title: 'Bộ Đề Ôn Tập Giữa Kì & Cuối Kì',
    subtitle: 'Đầy đủ các khối • Có lời giải chi tiết',
    type: 'duo',
    images: [
      { src: 'landing/materials/de-hk1.webp', alt: 'Đề thi thử chuẩn cấu trúc mới' },
      { src: 'landing/materials/de-loigiai.webp', alt: 'Lời giải chi tiết từng câu' },
    ],
    bullets: [
      'Đề chuẩn cấu trúc mới, trình bày rõ đẹp như đề thi thật',
      'Lời giải chi tiết từng bước giúp tự chấm & sửa lỗi sai',
      'Luyện chắc tay trước mọi kì thi giữa kì, cuối kì',
    ],
  },
  {
    id: 'topics',
    shortTitle: 'Chuyên đề 9+',
    title: 'Tài Liệu Chuyên Đề Chuyên Sâu',
    subtitle: 'Đào sâu trọng tâm & bứt phá điểm cao',
    type: 'fan',
    images: [
      { src: 'landing/materials/cd-songsong.webp', alt: 'Chuyên đề Quan hệ song song' },
      { src: 'landing/materials/cd-tichphan.webp', alt: 'Chuyên đề Ứng dụng tích phân' },
      { src: 'landing/materials/cd-duongthang.webp', alt: 'Chuyên đề Đường thẳng nâng cao' },
    ],
    bullets: [
      'Chuyên sâu từng mảng: Không gian, Tích phân, Oxyz...',
      'Hình vẽ sắc nét, phân tầng từ cơ bản đến vận dụng cao',
      'Phù hợp cả học sinh cần chắc nền lẫn mục tiêu 9+',
    ],
  },
];

const MaterialsSection = ({ onOpenInfographic }) => {
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const base = import.meta.env.BASE_URL;

  return (
    <div className="lp-slide-inner">
      <div className="lp-sec-head">
        <div className="lp-sec-title-group">
          <h2>Kho Tài Liệu Học Tập Toàn Diện — Đồ Sộ &amp; Chuẩn Chỉnh</h2>
          <p>
            Biên soạn độc quyền lưu hành nội bộ: phát sách giấy tận tay trên lớp &amp; tải PDF đầy đủ trên App.
          </p>
        </div>
        <div className="lp-sec-actions">
          <button
            type="button"
            className="lp-btn-outline"
            onClick={() =>
              onOpenInfographic({
                title: 'Kho Tài Liệu Học Tập Toàn Diện — Toán Thầy Công Chức',
                src: `${base}landing/infographic-materials.webp`,
                downloadName: 'Infographic_Kho_Tai_Lieu_Toan_Thay_Chuc.webp',
              })
            }
          >
            <Maximize2 size={15} />
            <span>Xem Infographic gốc</span>
          </button>
        </div>
      </div>

      {/* Bộ chọn nhanh 4 nhóm tài liệu trên Mobile */}
      <div className="lp-pill-switcher" data-horizontal-scroll="true">
        {MATERIAL_GROUPS.map((group, idx) => (
          <button
            key={group.id}
            type="button"
            className={activeCardIdx === idx ? 'active' : ''}
            onClick={() => setActiveCardIdx(idx)}
          >
            {group.shortTitle}
          </button>
        ))}
      </div>

      <div className="lp-materials-grid">
        {MATERIAL_GROUPS.map((group, idx) => (
          <article
            key={group.id}
            className={`lp-card lp-mat-card ${activeCardIdx !== idx ? 'lp-mobile-hidden' : ''}`}
          >
            <div className="lp-mat-visual">
              <div className={group.type === 'fan' ? 'lp-mat-fan' : 'lp-mat-duo'}>
                {group.images.map((img) => (
                  <img
                    key={img.src}
                    src={`${base}${img.src}`}
                    alt={img.alt}
                    className="lp-mat-cover"
                    loading="lazy"
                  />
                ))}
              </div>
            </div>

            <div className="lp-mat-body">
              <h3>{group.title}</h3>
              <div className="lp-mat-sub">{group.subtitle}</div>
              <ul className="lp-mat-list">
                {group.bullets.map((b, bIdx) => (
                  <li key={bIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem' }}>
                    <CheckCircle2 size={13} style={{ color: 'var(--lp-emerald)', flexShrink: 0, marginTop: '3px' }} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>

      <div className="lp-mat-footer-bar lp-mobile-hidden">
        <div className="lp-step-pill" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <BookOpen size={17} strokeWidth={1.5} style={{ color: 'var(--lp-text-muted)', flexShrink: 0 }} />
          <div>
            <strong>Rõ ràng và sắc nét</strong>
            <span>Bố cục khoa học, hình vẽ chuẩn xác, dễ theo dõi</span>
          </div>
        </div>
        <div className="lp-step-pill" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Layers size={17} strokeWidth={1.5} style={{ color: 'var(--lp-text-muted)', flexShrink: 0 }} />
          <div>
            <strong>Hệ thống đầy đủ</strong>
            <span>Đủ Sách, Sổ tay, Chuyên đề và Bộ đề theo từng buổi</span>
          </div>
        </div>
        <div className="lp-step-pill" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Award size={17} strokeWidth={1.5} style={{ color: 'var(--lp-text-muted)', flexShrink: 0 }} />
          <div>
            <strong>Phân tầng năng lực</strong>
            <span>Từ nền tảng lấy gốc đến các chuyên đề 9+</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MaterialsSection;
