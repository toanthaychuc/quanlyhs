import React from 'react';
import { Trophy, Flame, Target, RotateCcw, ArrowLeft, Crown, Zap } from 'lucide-react';

export default function LessonSummary({
  title,
  stageLabel,
  totalQuestions,
  firstTryCorrect,
  xpEarned,
  xpMultiplier = 1,
  resilienceBonus = 0,
  elapsedSeconds = 0,
  streakCount = 0,
  masteryPercent = 0,
  unlockedCrown = false,
  isPreview = false,
  isGuest = false,
  onRestart,
  onExit,
}) {
  const accuracy = totalQuestions > 0 ? Math.round((firstTryCorrect / totalQuestions) * 100) : 100;
  const mins = Math.floor(elapsedSeconds / 60);
  const secs = elapsedSeconds % 60;
  const timeText = `${mins}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="arena-summary-wrap">
      <div className="arena-summary-card">
        <div className="arena-summary-badge">
          {unlockedCrown ? <Crown size={34} strokeWidth={1.8} /> : <Trophy size={34} strokeWidth={1.8} />}
        </div>

        <h2 className="arena-summary-title">
          {isPreview
            ? 'Hoàn thành Xem trước (Live Preview)'
            : unlockedCrown
            ? 'Mở khóa Vương miện Bậc thầy!'
            : 'Hoàn thành chặng luyện tập!'}
        </h2>
        <p className="arena-summary-subtitle">
          {title} {stageLabel ? `· Bậc ${stageLabel}` : ''}
        </p>

        <div className="arena-summary-stats">
          <div className="arena-stat-box">
            <span className="arena-stat-label">
              <Zap size={14} /> XP nhận được
            </span>
            <strong className="arena-stat-value tabular-nums">
              +{xpEarned} XP
            </strong>
            {xpMultiplier < 1 && !isPreview && (
              <span className="arena-stat-note">
                {xpMultiplier === 0.2 ? 'Ôn lại trong ngày (20%)' : 'Đã nhận đủ XP chặng hôm nay'}
              </span>
            )}
            {resilienceBonus > 0 && (
              <span className="arena-stat-note">Gồm +{resilienceBonus} XP Bền bỉ</span>
            )}
          </div>

          <div className="arena-stat-box">
            <span className="arena-stat-label">
              <Target size={14} /> Chính xác lượt 1
            </span>
            <strong className="arena-stat-value tabular-nums">{accuracy}%</strong>
            <span className="arena-stat-note">
              {firstTryCorrect}/{totalQuestions} câu · {timeText}
            </span>
          </div>

          <div className="arena-stat-box">
            <span className="arena-stat-label">
              <Flame size={14} /> Streak hiện tại
            </span>
            <strong className="arena-stat-value tabular-nums">{streakCount} ngày</strong>
            <span className="arena-stat-note">Thông thạo: {masteryPercent}%</span>
          </div>
        </div>

        {isGuest && !isPreview && (
          <div className="arena-summary-guest-note">
            Bạn đang chơi ở chế độ Khách (lưu tạm trên thiết bị này). Đăng nhập tài khoản học sinh để cộng XP vào Rank Cú & Bảng Xếp hạng lớp nhé!
          </div>
        )}

        <div className="arena-summary-actions">
          <button type="button" className="arena-btn-secondary" onClick={onRestart}>
            <RotateCcw size={16} />
            <span>Luyện lại</span>
          </button>
          <button type="button" className="arena-btn-primary" onClick={onExit}>
            <ArrowLeft size={16} />
            <span>Về Sảnh Math Arena</span>
          </button>
        </div>
      </div>
    </div>
  );
}
