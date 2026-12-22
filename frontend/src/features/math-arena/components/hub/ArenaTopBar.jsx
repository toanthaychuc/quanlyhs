import React from 'react';
import { motion } from 'framer-motion';
import {
  Menu,
  Map as MapIcon,
  ShieldAlert,
  Timer,
  Trophy,
  Wrench,
} from 'lucide-react';

export default function ArenaTopBar({
  activeView,
  onChangeView,
  isTeacher,
  unresolvedErrorCount = 0,
  onOpenSidebar,
}) {
  const views = [
    { id: 'roadmap', label: 'Lộ trình', icon: MapIcon },
    {
      id: 'emergency',
      label: 'Cấp cứu',
      badge: unresolvedErrorCount > 0 ? unresolvedErrorCount : 0,
      icon: ShieldAlert,
    },
    { id: 'mini_exam', label: 'Thi mini', icon: Timer },
    { id: 'leaderboard', label: 'Xếp hạng', icon: Trophy },
    ...(isTeacher ? [{ id: 'admin', label: 'Quản lý', icon: Wrench }] : []),
  ];

  return (
    <header className="arena-hud-header">
      <div className="arena-hud-row">
        <div className="arena-hud-left">
          <button
            type="button"
            className="arena-hud-menu-btn"
            onClick={onOpenSidebar}
            aria-label="Mở danh sách lớp, chương, bài"
          >
            <Menu size={19} strokeWidth={2} />
          </button>
          <span className="arena-hud-brand">Math Arena</span>
        </div>
      </div>

      <nav className="arena-mode-strip" role="tablist" aria-label="Chế độ Math Arena">
        {views.map((v) => {
          const Icon = v.icon;
          const isActive = activeView === v.id;
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`arena-mode-tab ${isActive ? 'is-active' : ''}`}
              onClick={() => onChangeView(v.id)}
            >
              {isActive && (
                <motion.span
                  layoutId="arena-mode-tab-pill"
                  className="arena-mode-tab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                />
              )}
              <span className="arena-mode-tab-content">
                <Icon size={15} strokeWidth={isActive ? 2.1 : 1.7} />
                <span>{v.label}</span>
                {v.badge > 0 && (
                  <span className="arena-mode-badge tabular-nums">{v.badge}</span>
                )}
              </span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
