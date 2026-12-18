import React, { useState } from 'react';
import {
  Video,
  MessageCircle,
  Users,
  FileText,
  Maximize2,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';

const SAMPLE_SHEET_ROWS = [
  {
    session: 'Buổi 1',
    topic: 'Tính đơn điệu của hàm số',
    homework: 'Lý thuyết + Đề cơ bản 1',
    video: 'Video: Bài 1 — Toán Thầy Chức',
    pdf: 'Đáp án & Lời giải.pdf',
  },
  {
    session: 'Buổi 2',
    topic: 'Vectơ trong không gian',
    homework: 'Hoàn thành cơ bản & nâng cao',
    video: 'Video: Bài 6 — Vectơ không gian',
    pdf: 'Đề ôn tập + LG.pdf',
  },
  {
    session: 'Buổi 3',
    topic: 'Cực trị & Khảo sát hàm số',
    homework: 'Xem lại các câu chưa làm được',
    video: 'Video: Khảo sát đồ thị hàm số',
    pdf: 'Lời giải chi tiết.pdf',
  },
];

const EcosystemSection = ({ onOpenInfographic }) => {
  const [mobileTab, setMobileTab] = useState('sheet'); // 'sheet' | 'support' | 'steps'

  return (
    <div className="lp-slide-inner">
      <div className="lp-sec-head">
        <div className="lp-sec-title-group">
          <h2>Hệ Sinh Thái Hỗ Trợ Ngoài Giờ — Không Lo Mất Bài</h2>
          <p>
            100% buổi học có Video ghi hình + Sheet theo dõi, hỗ trợ Zalo nhanh và chính thầy phụ đạo cuối tuần.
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
            <Maximize2 size={15} />
            <span>Xem Infographic gốc</span>
          </button>
        </div>
      </div>

      {/* Bộ chọn tab nhỏ trên Mobile giúp gói trọn trong 100dvh */}
      <div className="lp-pill-switcher" data-horizontal-scroll="true">
        <button
          type="button"
          className={mobileTab === 'sheet' ? 'active' : ''}
          onClick={() => setMobileTab('sheet')}
        >
          Bảng Sheet &amp; Video
        </button>
        <button
          type="button"
          className={mobileTab === 'support' ? 'active' : ''}
          onClick={() => setMobileTab('support')}
        >
          Zalo &amp; Phụ đạo
        </button>
        <button
          type="button"
          className={mobileTab === 'steps' ? 'active' : ''}
          onClick={() => setMobileTab('steps')}
        >
          Quy trình 4 bước
        </button>
      </div>

      <div className="lp-eco-layout">
        {/* Khối 1: Bảng Theo Dõi & Video Ghi Hình Từng Buổi */}
        <div className={`lp-card lp-eco-top-card ${mobileTab !== 'sheet' ? 'lp-mobile-hidden' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <span className="lp-app-icon" style={{ background: 'var(--lp-blue-soft)', color: '#60a5fa', width: '32px', height: '32px' }}>
                <Video size={17} />
              </span>
              <div>
                <strong style={{ fontSize: '0.94rem', display: 'block' }}>Bảng Theo Dõi &amp; Video Ghi Hình Từng Buổi</strong>
                <span style={{ fontSize: '0.76rem', color: 'var(--lp-text-muted)' }}>
                  Cập nhật đầy đủ lên Google Sheet riêng của từng lớp ngay sau giờ học
                </span>
              </div>
            </div>
            <span className="lp-status-badge open">Cập nhật mỗi buổi</span>
          </div>

          <div className="lp-sheet-table-wrap" data-horizontal-scroll="true">
            <table className="lp-sheet-table">
              <thead>
                <tr>
                  <th>Buổi</th>
                  <th>Nội dung bài học</th>
                  <th>Bài tập về nhà</th>
                  <th>Link ghi hình bài giảng</th>
                  <th>File PDF đề &amp; LG</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_SHEET_ROWS.map((row) => (
                  <tr key={row.session}>
                    <td style={{ fontWeight: 700, color: 'var(--lp-text)' }}>{row.session}</td>
                    <td style={{ fontWeight: 600, color: 'var(--lp-text)' }}>{row.topic}</td>
                    <td>{row.homework}</td>
                    <td>
                      <span className="lp-tag-red">▶ {row.video}</span>
                    </td>
                    <td>
                      <span className="lp-tag-blue">
                        <FileText size={12} /> {row.pdf}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.6rem', fontSize: '0.78rem' }}>
            <div style={{ padding: '0.5rem 0.75rem', borderRadius: '10px', background: 'var(--lp-emerald-soft)' }}>
              <strong style={{ color: 'var(--lp-emerald)' }}>Lợi ích cho Học sinh: </strong>
              <span style={{ color: 'var(--lp-text-muted)' }}>
                Vắng học hoặc chưa kịp hiểu trên lớp → mở video + PDF tự học lại trọn vẹn mọi lúc.
              </span>
            </div>
            <div style={{ padding: '0.5rem 0.75rem', borderRadius: '10px', background: 'var(--lp-blue-soft)' }}>
              <strong style={{ color: '#60a5fa' }}>An tâm cho Phụ huynh: </strong>
              <span style={{ color: 'var(--lp-text-muted)' }}>
                Dễ dàng kiểm tra lịch học, nội dung từng buổi và BTVN của con qua link Sheet lớp.
              </span>
            </div>
          </div>
        </div>

        {/* Khối 2: Hỗ trợ Zalo + Phụ đạo cuối tuần */}
        <div className={`lp-eco-dual ${mobileTab !== 'support' ? 'lp-mobile-hidden' : ''}`}>
          <div className="lp-card lp-eco-subcard">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <span className="lp-app-icon" style={{ background: 'var(--lp-blue-soft)', color: '#60a5fa', width: '32px', height: '32px' }}>
                <MessageCircle size={17} />
              </span>
              <div>
                <strong style={{ fontSize: '0.92rem', display: 'block' }}>Hỗ Trợ Nhanh Qua Zalo</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--lp-text-muted)' }}>Xem video vẫn vướng? Nhắn ngay cho thầy!</span>
              </div>
            </div>

            <div className="lp-zalo-mock">
              <div className="lp-zalo-msg-hs">Thầy ơi, câu 14 trong video em chưa hiểu ạ!</div>
              <div className="lp-zalo-msg-gv">Thầy xem rồi nhé! Chỗ này em đặt ẩn phụ t = ...</div>
            </div>

            <ul className="lp-strengths-list" style={{ gap: '0.28rem' }}>
              <li><CheckCircle2 size={14} /><span>Gửi ảnh bài tập vướng qua tin nhắn Zalo</span></li>
              <li><CheckCircle2 size={14} /><span>Thầy phản hồi &amp; gợi ý hướng giải nhanh nhất</span></li>
              <li><CheckCircle2 size={14} /><span>Không để bài khó tồn đọng qua buổi sau</span></li>
            </ul>
          </div>

          <div className="lp-card lp-eco-subcard">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <span className="lp-app-icon" style={{ background: 'var(--lp-amber-soft)', color: 'var(--lp-amber)', width: '32px', height: '32px' }}>
                  <Users size={17} />
                </span>
                <div>
                  <strong style={{ fontSize: '0.92rem', display: 'block' }}>Phụ Đạo Cuối Tuần</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--lp-text-muted)' }}>Chính thầy trực tiếp giảng &amp; kèm sát</span>
                </div>
              </div>
              <span className="lp-status-badge upcoming" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <ShieldCheck size={12} /> Thầy trực tiếp dạy
              </span>
            </div>

            <ul className="lp-strengths-list" style={{ gap: '0.4rem', marginTop: '0.25rem' }}>
              <li><CheckCircle2 size={14} /><span>Trực tiếp chính giáo viên đứng lớp giảng lại phần yếu</span></li>
              <li><CheckCircle2 size={14} /><span>Lấp lỗ hổng kiến thức kịp thời mỗi tuần, sửa bài tận tay</span></li>
              <li><CheckCircle2 size={14} /><span>Kèm sát học sinh mất gốc hoặc nhóm cần bứt tốc 8–9+</span></li>
            </ul>
          </div>
        </div>

        {/* Khối 3: Quy trình học tập khép kín 4 bước (Đồng bộ Infographic 2) */}
        <div className={`lp-card lp-process-box ${mobileTab !== 'steps' ? 'lp-mobile-hidden' : ''}`}>
          <div className="lp-process-title">
            <span className="lp-process-icon">
              <RefreshCw size={13} />
            </span>
            <span>QUY TRÌNH HỌC TẬP KHÉP KÍN — KHÔNG AI BỊ BỎ LẠI PHÍA SAU</span>
          </div>

          <div className="lp-process-flow">
            <div className="lp-step-pill">
              <strong>1. Học trên lớp</strong>
              <span>Nắm vững kiến thức trọng tâm</span>
            </div>
            <ArrowRight size={17} className="lp-process-arrow" />
            <div className="lp-step-pill">
              <strong>2. Video &amp; PDF</strong>
              <span>Tự xem lại trên Sheet nếu vắng / chưa rõ</span>
            </div>
            <ArrowRight size={17} className="lp-process-arrow" />
            <div className="lp-step-pill">
              <strong>3. Nhắn Zalo thầy</strong>
              <span>Vướng đâu hỏi ngay, giải đáp nhanh</span>
            </div>
            <ArrowRight size={17} className="lp-process-arrow" />
            <div className="lp-step-pill is-final">
              <strong>4. Phụ đạo cuối tuần</strong>
              <span>Thầy trực tiếp kèm sát từng bạn</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EcosystemSection;
