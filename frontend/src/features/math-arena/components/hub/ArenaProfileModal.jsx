import React from 'react';
import {
  X,
  Award,
  Shield,
  CheckCircle2,
  Zap,
  Crown,
  Heart,
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from 'recharts';
import { ARENA_BADGES } from '../../constants/arenaConfig';
import { getAllArenaTopics } from '../../constants/arenaCurriculum';

const BADGE_ICONS = {
  shield: Shield,
  check: CheckCircle2,
  zap: Zap,
  crown: Crown,
  heart: Heart,
};

export default function ArenaProfileModal({
  isOpen,
  onClose,
  grade,
  profile,
  masteryMap = {},
  attempts = [],
}) {
  if (!isOpen) return null;

  const topics = getAllArenaTopics(grade);
  const axisMap = {};
  for (const t of topics) {
    if (!axisMap[t.skillAxis]) {
      axisMap[t.skillAxis] = { sum: 0, count: 0 };
    }
    axisMap[t.skillAxis].sum += masteryMap[t.topicId]?.mastery_percent || 0;
    axisMap[t.skillAxis].count += 1;
  }

  const radarData = Object.entries(axisMap).map(([axis, stat]) => ({
    axis,
    score: stat.count > 0 ? Math.round(stat.sum / stat.count) : 0,
  }));

  const earnedBadges = new Set(profile?.arena_badges || []);
  const crownCount = Object.values(masteryMap).filter((m) => m?.has_master_crown).length;
  if (crownCount > 0) earnedBadges.add('crown_collector');
  const resolvedCount = attempts.filter((a) => a.is_resolved && a.is_correct).length;
  if (resolvedCount >= 5) earnedBadges.add('rescue_hero');

  return (
    <div className="arena-modal-backdrop" onClick={onClose}>
      <div className="arena-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="arena-modal-head">
          <div className="arena-panel-title-wrap">
            <Award size={20} />
            <h3>Thẻ Năng lực & Huy hiệu Thực chiến (Lớp {grade})</h3>
          </div>
          <button type="button" className="arena-player-icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="arena-profile-modal-body">
          <div className="arena-radar-card">
            <h4>Biểu đồ Thông thạo theo trục kiến thức</h4>
            {radarData.length >= 3 ? (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="var(--border-strong)" />
                    <PolarAngleAxis dataKey="axis" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar
                      name="Thông thạo (%)"
                      dataKey="score"
                      stroke="var(--primary-color)"
                      fill="var(--primary-color)"
                      fillOpacity={0.28}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="arena-sub-instruction">Chưa đủ dữ liệu trục kỹ năng cho khối này.</p>
            )}
          </div>

          <div className="arena-badges-card">
            <h4>Huy hiệu thực chiến ({earnedBadges.size}/{ARENA_BADGES.length})</h4>
            <div className="arena-badges-grid">
              {ARENA_BADGES.map((b) => {
                const IconComp = BADGE_ICONS[b.iconKey] || Award;
                const unlocked = earnedBadges.has(b.id);
                return (
                  <div key={b.id} className={`arena-badge-item ${unlocked ? 'is-unlocked' : 'is-locked'}`}>
                    <div className="arena-badge-icon">
                      <IconComp size={18} />
                    </div>
                    <div>
                      <strong>{b.name}</strong>
                      <p>{b.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
