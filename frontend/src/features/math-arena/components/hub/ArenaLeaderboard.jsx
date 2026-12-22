import React, { useEffect, useState } from 'react';
import { Trophy, Flame, Zap } from 'lucide-react';
import { LEAGUE_TIERS } from '../../constants/arenaConfig';
import { getAllArenaProfiles } from '../../services/arenaService';
import { getClasses } from '../../../../services/classService';
import { getProfileAppearance, getFrameStyle } from '../../../../utils/avatarUtils';

export default function ArenaLeaderboard({
  currentUserId,
  currentProfile,
  onChangeLeagueTier,
}) {
  const [activeTier, setActiveTier] = useState(currentProfile?.league_tier || '8_plus');
  const [profiles, setProfiles] = useState([]);
  const [studentNameMap, setStudentNameMap] = useState({});

  useEffect(() => {
    getAllArenaProfiles().then(setProfiles).catch(() => {});
    getClasses(false)
      .then((classes) => {
        const map = {};
        for (const cls of Array.isArray(classes) ? classes : []) {
          for (const st of cls.students || []) {
            if (st?.id) map[st.id] = { name: st.name, className: cls.name };
          }
        }
        setStudentNameMap(map);
      })
      .catch(() => {});
  }, []);

  const filtered = profiles
    .filter((p) => (p.league_tier || '8_plus') === activeTier)
    .sort((a, b) => (b.weekly_xp || 0) - (a.weekly_xp || 0) || (b.total_xp || 0) - (a.total_xp || 0));

  return (
    <div className="arena-panel-card">
      <div className="arena-panel-header">
        <div className="arena-panel-title-wrap">
          <Trophy size={20} />
          <div>
            <h3>Bảng xếp hạng Mục tiêu</h3>
            <p>Phân phòng theo mục tiêu điểm số · Vinh danh XP tuần & tinh thần bền bỉ</p>
          </div>
        </div>

        <div className="arena-tier-switcher">
          {LEAGUE_TIERS.map((tier) => (
            <button
              key={tier.id}
              type="button"
              className={`arena-focus-pill ${activeTier === tier.id ? 'is-active' : ''}`}
              onClick={() => setActiveTier(tier.id)}
              title={tier.desc}
            >
              {tier.label}
            </button>
          ))}
        </div>
      </div>

      {currentUserId && currentProfile?.league_tier !== activeTier && (
        <div className="arena-tier-join-banner">
          <span>
            Bạn đang ở <strong>{LEAGUE_TIERS.find((t) => t.id === (currentProfile?.league_tier || '8_plus'))?.label}</strong>. Muốn chuyển mục tiêu sang <strong>{LEAGUE_TIERS.find((t) => t.id === activeTier)?.label}</strong>?
          </span>
          <button
            type="button"
            className="arena-btn-secondary"
            onClick={() => onChangeLeagueTier(activeTier)}
          >
            Chọn phòng này
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="arena-empty-state">
          <Trophy size={30} />
          <h4>Phòng {LEAGUE_TIERS.find((t) => t.id === activeTier)?.label} chưa có bảng xếp hạng tuần này</h4>
          <p>Hoàn thành 1 bài luyện 3 phút để ghi danh đầu tiên nhé!</p>
        </div>
      ) : (
        <div className="arena-lb-list">
          {filtered.map((p, idx) => {
            const info = studentNameMap[p.user_id];
            const appearance = getProfileAppearance({ isTeacher: false, studentId: p.user_id });
            const isMe = p.user_id === currentUserId;
            return (
              <div key={p.user_id} className={`arena-lb-row ${isMe ? 'is-me' : ''}`}>
                <span className="arena-lb-rank tabular-nums">#{idx + 1}</span>
                <img
                  src={appearance.avatar}
                  alt={info?.name || p.user_id}
                  className="arena-lb-avatar"
                  style={getFrameStyle(appearance.frame)}
                />
                <div className="arena-lb-info">
                  <strong>{info?.name || p.user_id}</strong>
                  <span>{info?.className || 'Học sinh'}</span>
                </div>
                <div className="arena-lb-stats tabular-nums">
                  <span className="arena-lb-streak">
                    <Flame size={14} /> {p.current_streak || 0}d
                  </span>
                  <span className="arena-lb-xp">
                    <Zap size={14} /> {p.weekly_xp || 0} XP
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
