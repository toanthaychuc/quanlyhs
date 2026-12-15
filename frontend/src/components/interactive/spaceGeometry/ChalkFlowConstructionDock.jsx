import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, Magnet, SlidersHorizontal, Wrench, X } from 'lucide-react';
import { ConstructionMiniIcon } from './ChalkFlowIcons';
import { CHALKFLOW_3D_GROUPS, CONSTRUCTION_3D_TOOL_META } from './chalkFlowToolsMeta';
import './ChalkFlowConstructionDock.css';

export const ChalkFlowConstructionDock = ({
  activeTool,
  onSelectTool,
  snapEnabled,
  onToggleSnap,
  options,
  onToggleOption,
  badgeCounts = {},
}) => {
  const [dockOpen, setDockOpen] = useState(true);
  const [openGroupId, setOpenGroupId] = useState(null);
  const [flyoutTop, setFlyoutTop] = useState(0);
  const [rememberedTools, setRememberedTools] = useState({});

  const dockRef = useRef(null);
  const flyoutPanelRef = useRef(null);

  useLayoutEffect(() => {
    if (!openGroupId || !dockRef.current || !flyoutPanelRef.current) return;
    const maxTop = Math.max(
      0,
      dockRef.current.offsetHeight - flyoutPanelRef.current.offsetHeight
    );
    setFlyoutTop((prev) => Math.min(prev, maxTop));
  }, [openGroupId]);

  const activeGroupId = useMemo(() => {
    const found = CHALKFLOW_3D_GROUPS.find((g) => g.tools.includes(activeTool));
    return found?.id ?? 'grp_select';
  }, [activeTool]);

  useEffect(() => {
    if (!openGroupId) return;
    const onGlobalDown = (e) => {
      if (e.target instanceof Element && e.target.closest('[data-cf-dock]')) {
        return;
      }
      setOpenGroupId(null);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpenGroupId(null);
    };
    window.addEventListener('pointerdown', onGlobalDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onGlobalDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [openGroupId]);

  if (!dockOpen) {
    return (
      <button
        type="button"
        className="cf-reopen-btn"
        onClick={() => setDockOpen(true)}
        title="Mở thanh công cụ dựng hình"
      >
        <Wrench size={14} />
        <span>Thanh dựng hình</span>
      </button>
    );
  }

  const openFlyoutFor = (groupId, btnEl) => {
    if (dockRef.current && btnEl) {
      const dockRect = dockRef.current.getBoundingClientRect();
      const btnRect = btnEl.getBoundingClientRect();
      setFlyoutTop(Math.max(0, btnRect.top - dockRect.top));
    }
    setOpenGroupId((prev) => (prev === groupId ? null : groupId));
  };

  const handleGroupClick = (group, e) => {
    const targetTool =
      activeGroupId === group.id ? activeTool : (rememberedTools[group.id] ?? group.tools[0]);
    onSelectTool(targetTool);
    if (group.tools.length <= 1) {
      setOpenGroupId(null);
      return;
    }
    openFlyoutFor(group.id, e.currentTarget);
  };

  const flyGroup =
    openGroupId && openGroupId !== 'options'
      ? CHALKFLOW_3D_GROUPS.find((g) => g.id === openGroupId)
      : null;

  return (
    <div
      data-cf-dock="true"
      ref={dockRef}
      className="cf-dock-anchor"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="cf-dock-pill">
        {CHALKFLOW_3D_GROUPS.map((group) => {
          const isGroupActive = activeGroupId === group.id;
          const displayTool = isGroupActive
            ? activeTool
            : (rememberedTools[group.id] ?? group.tools[0]);
          const meta = CONSTRUCTION_3D_TOOL_META[displayTool] || { label: group.label };
          const isFlyoutOpen = openGroupId === group.id;

          return (
            <button
              key={group.id}
              type="button"
              onClick={(e) => handleGroupClick(group, e)}
              title={`${group.label}: ${meta.label}${group.tools.length > 1 ? ' (Bấm để xem thêm công cụ con)' : ''}`}
              className={`cf-dock-btn ${isGroupActive ? 'active' : ''} ${
                isFlyoutOpen && !isGroupActive ? 'flyout-open' : ''
              }`}
            >
              <ConstructionMiniIcon id={displayTool} />
              {group.tools.length > 1 && <span className="cf-dock-corner-tri" />}
            </button>
          );
        })}

        <div className="cf-dock-divider" />

        <button
          type="button"
          onClick={onToggleSnap}
          title={
            snapEnabled
              ? 'Bắt dính thông minh ĐANG BẬT (Gợi ý Trung điểm, 1/3, 2/3 — có Trung điểm sẽ mở thêm 1/4, 3/4)'
              : 'Bật bắt dính thông minh (Trung điểm, 1/3, 2/3, 1/4, 3/4)'
          }
          className={`cf-dock-util-btn ${snapEnabled ? 'magnet-on' : ''}`}
        >
          <Magnet size={16} />
        </button>

        <button
          type="button"
          onClick={(e) => openFlyoutFor('options', e.currentTarget)}
          title="Tùy chọn dựng hình (Nét khuất, Chấm tròn đỉnh, Tên điểm, Gợi ý)"
          className={`cf-dock-util-btn ${openGroupId === 'options' ? 'options-open' : ''}`}
        >
          <SlidersHorizontal size={16} />
        </button>

        <button
          type="button"
          onClick={() => {
            setOpenGroupId(null);
            setDockOpen(false);
          }}
          title="Thu gọn thanh dựng hình"
          className="cf-dock-util-btn close-btn"
        >
          <X size={16} />
        </button>
      </div>

      {openGroupId && (
        <div className="cf-flyout-layer">
          {openGroupId === 'options' ? (
            <div ref={flyoutPanelRef} className="cf-flyout-panel" style={{ top: `${flyoutTop}px` }}>
              <div className="cf-flyout-header">
                <span className="cf-flyout-title">Tùy chọn dựng hình</span>
              </div>
              <div className="cf-flyout-list">
                {[
                  { key: 'autoDashed', label: 'Nét khuất tự động (hình 3D)' },
                  { key: 'showVertexDots', label: 'Hiện chấm tròn ở các điểm' },
                  { key: 'showPointLabels', label: 'Hiển thị tên các điểm' },
                  { key: 'promptPointLabel', label: 'Hỏi đặt tên khi tạo điểm mới' },
                ].map((opt) => {
                  const checked = Boolean(options?.[opt.key]);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => onToggleOption(opt.key)}
                      className={`cf-flyout-opt-item ${checked ? 'checked' : ''}`}
                    >
                      <Check size={14} style={{ flexShrink: 0, opacity: checked ? 1 : 0.25 }} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : flyGroup ? (
            <div ref={flyoutPanelRef} className="cf-flyout-panel" style={{ top: `${flyoutTop}px` }}>
              <div className="cf-flyout-header">
                <span className="cf-flyout-title">{flyGroup.label}</span>
                <span className="cf-flyout-count">{flyGroup.tools.length} công cụ</span>
              </div>
              <div className="cf-flyout-list">
                {flyGroup.tools.map((toolId) => {
                  const meta = CONSTRUCTION_3D_TOOL_META[toolId];
                  const selected = activeTool === toolId;
                  return (
                    <button
                      key={toolId}
                      type="button"
                      onClick={() => {
                        setRememberedTools((prev) => ({ ...prev, [flyGroup.id]: toolId }));
                        onSelectTool(toolId);
                        setOpenGroupId(null);
                      }}
                      className={`cf-flyout-item ${selected ? 'selected' : ''}`}
                    >
                      <span className="cf-flyout-item-left">
                        <ConstructionMiniIcon id={toolId} />
                        <span>{meta?.label || toolId}</span>
                      </span>
                      {badgeCounts[toolId] > 0 && (
                        <span className="cf-flyout-count">{badgeCounts[toolId]}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
