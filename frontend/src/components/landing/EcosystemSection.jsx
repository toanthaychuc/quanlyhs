import React, { useState } from 'react';
import {
  Video,
  MessageCircle,
  Users,
  FileText,
  Maximize2,
  ShieldCheck,
  ArrowRight,
  BookOpen,
  Play,
} from 'lucide-react';

const FLOW_STEPS = [
  {
    num: '01',
    title: 'Học trên lớp',
    desc: 'Nắm trọng tâm bài giảng',
    icon: BookOpen,
  },
  {
    num: '02',
    title: 'Sheet & Video',
    desc: 'Video + PDF mỗi buổi',
    icon: Video,
  },
  {
    num: '03',
    title: 'Nhắn Zalo thầy',
    desc: 'Gửi ảnh bài vướng',
    icon: MessageCircle,
  },
  {
    num: '04',
    title: 'Phụ đạo cuối tuần',
    desc: 'Thầy trực tiếp kèm sát',
    icon: Users,
    isFinal: true,
  },
];

const SAMPLE_SHEET_ROWS = [
  { session: 'Buổi 1', topic: 'Tính đơn điệu hàm số' },
  { session: 'Buổi 2', topic: 'Vectơ trong không gian' },
  { session: 'Buổi 3', topic: 'Cực trị & Khảo sát hàm số' },
];

const EcosystemSection = ({ onOpenInfographic }) => {
  const [mobileTab, setMobileTab] = useState('flow'); // 'flow' | 'sheet' | 'support'

  return (
    <div className="lp-slide-inner">
      <div className="lp-sec-head">
        <div className="lp-sec-title-group">
          <h2>Hệ sinh thái hỗ trợ ngoài giờ</h2>
          <p>
            Đầy đủ video ghi hình, hỏi đáp Zalo 1-1 và phụ đạo trực tiếp cuối tuần.
          </p>
        </div>
        <div className="lp-sec-actions">
          <button
            type="button"
            className="lp-btn-outline"
            onClick={() =>
              onOpenInfographic({
                title: 'Hệ Sinh Thái Hỗ Trợ Học Tập — Toán Thầy Công Chức',
                src: `${import.meta.env.BASE_URL}landing/infographic-ecosystem.webp`,
                downloadName: 'Infographic_He_Sinh_Thai_Toan_Thay_Chuc.webp',
              })
            }
          >
            <Maximize2 size={15} strokeWidth={1.6} />
            <span>Xem Infographic gốc</span>
          </button>
        </div>
      </div>

      {/* Bộ chọn tab gọn trên Mobile */}
      <div className="lp-pill-switcher" data-horizontal-scroll="true">
        <button
          type="button"
          className={mobileTab === 'flow' ? 'active' : ''}
          onClick={() => setMobileTab('flow')}
        >
          Sơ đồ 4 bước
        </button>
        <button
          type="button"
          className={mobileTab === 'sheet' ? 'active' : ''}
          onClick={() => setMobileTab('sheet')}
        >
          Sheet &amp; Video
        </button>
        <button
          type="button"
          className={mobileTab === 'support' ? 'active' : ''}
          onClick={() => setMobileTab('support')}
        >
          Zalo &amp; Phụ đạo
        </button>
      </div>

      <div className="lp-eco-layout">
        {/* Sơ đồ quy trình 4 bước */}
        <div className={`lp-card lp-diagram-card ${mobileTab !== 'flow' ? 'lp-mobile-hidden' : ''}`}>
          <div className="lp-diagram-flow">
            {FLOW_STEPS.map((step, idx) => {
              const IconComp = step.icon;
              return (
                <React.Fragment key={step.num}>
                  <div className={`lp-diagram-node ${step.isFinal ? 'is-final' : ''}`}>
                    <div className="lp-diagram-node-top">
                      <span className="lp-diagram-step">{step.num}</span>
                      <span className="lp-diagram-icon">
                        <IconComp size={15} strokeWidth={1.6} />
                      </span>
                    </div>
                    <strong className="lp-diagram-title">{step.title}</strong>
                    <span className="lp-diagram-desc">{step.desc}</span>
                  </div>
                  {idx < FLOW_STEPS.length - 1 && (
                    <ArrowRight size={16} strokeWidth={1.5} className="lp-diagram-arrow" aria-hidden="true" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* 2 khối minh họa cô đọng bên dưới */}
        <div className="lp-eco-dual">
          {/* Trái: Sheet & Video từng buổi */}
          <div className={`lp-card lp-eco-subcard ${mobileTab !== 'sheet' ? 'lp-mobile-hidden' : ''}`}>
            <div className="lp-eco-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="lp-app-icon lp-app-icon-sm">
                  <Video size={16} strokeWidth={1.6} />
                </span>
                <div>
                  <strong style={{ fontSize: '15px', fontWeight: 600, display: 'block' }}>Google Sheet từng lớp</strong>
                  <span style={{ fontSize: '12px', color: 'var(--lp-text-muted)' }}>Cập nhật ngay sau mỗi buổi học</span>
                </div>
              </div>
              <span className="lp-status-badge open">Tự động</span>
            </div>

            <div className="lp-sheet-mini-list">
              {SAMPLE_SHEET_ROWS.map((row) => (
                <div key={row.session} className="lp-sheet-mini-row">
                  <div className="lp-sheet-mini-left">
                    <span className="lp-sheet-session">{row.session}</span>
                    <span className="lp-sheet-topic">{row.topic}</span>
                  </div>
                  <div className="lp-sheet-mini-tags">
                    <span className="lp-tag-red">
                      <Play size={11} strokeWidth={1.8} /> Video
                    </span>
                    <span className="lp-tag-blue">
                      <FileText size={11} strokeWidth={1.6} /> PDF
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="lp-eco-mini-foot">
              <span>HS: Xem lại khi vắng</span>
              <span>·</span>
              <span>PH: Theo dõi BTVN con</span>
            </div>
          </div>

          {/* Phải: Zalo 1-1 & Phụ đạo cuối tuần */}
          <div className={`lp-card lp-eco-subcard ${mobileTab !== 'support' ? 'lp-mobile-hidden' : ''}`}>
            <div className="lp-eco-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="lp-app-icon lp-app-icon-sm">
                  <MessageCircle size={16} strokeWidth={1.6} />
                </span>
                <div>
                  <strong style={{ fontSize: '15px', fontWeight: 600, display: 'block' }}>Hỏi Zalo &amp; Phụ đạo</strong>
                  <span style={{ fontSize: '12px', color: 'var(--lp-text-muted)' }}>Không để bài khó tồn đọng</span>
                </div>
              </div>
              <span className="lp-status-badge upcoming" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <ShieldCheck size={12} strokeWidth={1.6} /> Thầy trực tiếp dạy
              </span>
            </div>

            <div className="lp-zalo-mock">
              <div className="lp-zalo-msg-hs">Thầy ơi, câu 14 trong video em chưa hiểu ạ</div>
              <div className="lp-zalo-msg-gv">Chỗ này em đặt ẩn phụ t = ... nhé</div>
            </div>

            <div className="lp-eco-tutor-pills">
              <span className="lp-tutor-pill">Lấp lỗ hổng kiến thức mỗi tuần</span>
              <span className="lp-tutor-pill">Kèm riêng nhóm lấy gốc &amp; 8–9+</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EcosystemSection;
