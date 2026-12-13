import React from 'react';

export const SELECTION_SLOT_COLORS = [
  {
    name: 'Xanh dương',
    primary: '#2563eb',
    fill: '#3b82f6',
    border: '#1d4ed8',
    bg: '#eff6ff',
    badge: '#dbeafe',
    text: '#1e40af',
    opacity: 0.35,
  },
  {
    name: 'Cam hổ phách',
    primary: '#ea580c',
    fill: '#f97316',
    border: '#c2410c',
    bg: '#fff7ed',
    badge: '#ffedd5',
    text: '#9a3412',
    opacity: 0.35,
  },
  {
    name: 'Xanh lá ngọc',
    primary: '#059669',
    fill: '#10b981',
    border: '#047857',
    bg: '#ecfdf5',
    badge: '#d1fae5',
    text: '#065f46',
    opacity: 0.35,
  },
  {
    name: 'Tím hoa cà',
    primary: '#9333ea',
    fill: '#a855f7',
    border: '#7e22ce',
    bg: '#faf5ff',
    badge: '#f3e8ff',
    text: '#6b21a8',
    opacity: 0.35,
  },
];

export const CanvasInstructionBar = ({
  activeTool,
  snapEnabled = true,
  activeSelectionSlot,
  setActiveSelectionSlot,
  selections = [],
  pickedPoints = [],
  selectedObject = null,
  onDeleteSelected,
  onClearSelectedObject,
  onResetSelection,
  onCompletePolygon,
}) => {
  if (activeTool === 'pointer') return null;
  if (activeTool === 'move-point') {
    if (!selectedObject) return null;
    const isReadonlyBase = selectedObject.kind === 'base_point' || selectedObject.kind === 'base_edge';
    const objName =
      selectedObject.kind === 'point'
        ? `Điểm ${selectedObject.label}`
        : selectedObject.kind === 'base_point'
          ? `Đỉnh gốc ${selectedObject.label}`
          : selectedObject.kind === 'base_edge'
            ? `Cạnh gốc ${selectedObject.edge.join('')}`
            : selectedObject.kind === 'parallel'
              ? `Đường thẳng song song ${selectedObject.label}`
              : selectedObject.mode === 'line'
                ? `Đường thẳng ${selectedObject.from}${selectedObject.to}`
                : selectedObject.mode === 'ray'
                  ? `Tia ${selectedObject.from}${selectedObject.to}`
                  : selectedObject.mode === 'vector'
                    ? `Véc tơ ${selectedObject.from}${selectedObject.to}`
                    : `Đoạn ${selectedObject.from}${selectedObject.to}`;
    return (
      <div className="canvas-instruction-bar cf-aware-bar">
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge amber">Đang chọn</span>
            <span className="inst-text">
              <strong style={{ color: '#b45309' }}>{objName}</strong>
              {isReadonlyBase ? (
                <> — Thuộc mô hình gốc (chỉ xóa được đối tượng dựng thêm).</>
              ) : (
                <>
                  {' '}— Nhấn phím <strong>Delete</strong> hoặc <strong>Backspace</strong> để xóa.
                </>
              )}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {!isReadonlyBase && onDeleteSelected && (
              <button
                type="button"
                className="slot-pill clear"
                style={{ background: '#fee2e2', color: '#b91c1c', borderColor: '#fca5a5', fontWeight: 700 }}
                onClick={onDeleteSelected}
              >
                Xóa (Delete)
              </button>
            )}
            {onClearSelectedObject && (
              <button type="button" className="slot-pill" onClick={onClearSelectedObject}>
                Bỏ chọn
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const snapChip = snapEnabled ? (
    <span
      style={{
        fontSize: '11px',
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: '999px',
        background: '#ecfdf5',
        color: '#047857',
        border: '1px solid #a7f3d0',
        whiteSpace: 'nowrap',
      }}
      title="Đang bật bắt dính gợi ý: Trung điểm, 1/3, 2/3 (mở thêm 1/4, 3/4 khi cạnh đã có Trung điểm)"
    >
      🧲 Gợi ý 1/2 · 1/3 · 2/3 (+1/4, 3/4)
    </span>
  ) : null;

  return (
    <div className="canvas-instruction-bar cf-aware-bar">
      {activeTool === 'plane-select' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge">Mặt phẳng / Đường</span>
            <span className="inst-text">
              Bấm chọn các đỉnh: <strong>2 điểm</strong> = Đường thẳng,{' '}
              <strong>3 điểm</strong> = Mặt phẳng.
            </span>
          </div>

          <div className="instruction-slot-pills">
            {selections.map((sel, idx) => {
              const colorInfo = SELECTION_SLOT_COLORS[idx % SELECTION_SLOT_COLORS.length];
              const isActive = activeSelectionSlot === idx;
              const hasSelection = sel.length > 0;
              return (
                <button
                  key={`slot-${idx}`}
                  type="button"
                  className={`slot-pill ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveSelectionSlot(idx)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    borderColor: isActive ? colorInfo.border : hasSelection ? colorInfo.fill : undefined,
                    backgroundColor: isActive ? colorInfo.primary : hasSelection ? colorInfo.bg : undefined,
                    color: isActive ? '#ffffff' : hasSelection ? colorInfo.text : undefined,
                    boxShadow: isActive ? `0 2px 6px ${colorInfo.fill}40` : undefined,
                    fontWeight: isActive || hasSelection ? 600 : 500,
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      backgroundColor: isActive ? '#ffffff' : colorInfo.primary,
                    }}
                  />
                  Mặt/Đường {idx + 1}
                  {hasSelection && (
                    <span
                      className="slot-pill-count"
                      style={{
                        backgroundColor: isActive ? 'rgba(255, 255, 255, 0.25)' : colorInfo.badge,
                        color: isActive ? '#ffffff' : colorInfo.text,
                        marginLeft: '2px',
                        padding: '1px 5px',
                        borderRadius: '999px',
                        fontSize: '11px',
                      }}
                    >
                      ({sel.join('')})
                    </span>
                  )}
                </button>
              );
            })}

            {selections[activeSelectionSlot]?.length > 0 && (
              <button
                type="button"
                className="slot-pill clear"
                onClick={() => onResetSelection('plane_slot')}
                title="Xóa lựa chọn mặt hiện tại"
              >
                Xóa
              </button>
            )}
          </div>
        </div>
      )}

      {activeTool === 'polygon-free' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge amber">Đa giác / Tam giác</span>
            <span className="inst-text">
              {pickedPoints.length === 0 ? (
                <>Chọn các đỉnh của đa giác theo thứ tự (tối thiểu 3 điểm).</>
              ) : (
                <>
                  Đang chọn: <strong style={{ color: '#2563eb' }}>{pickedPoints.join(' → ')}</strong>.{' '}
                  {pickedPoints.length >= 3
                    ? 'Chạm lại đỉnh đầu hoặc bấm Hoàn tất để khép kín.'
                    : `Cần thêm ít nhất ${3 - pickedPoints.length} đỉnh nữa.`}
                </>
              )}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {pickedPoints.length >= 3 && (
              <button type="button" className="slot-pill active" onClick={onCompletePolygon}>
                Khép kín đa giác
              </button>
            )}
            {pickedPoints.length > 0 && (
              <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
                Hủy
              </button>
            )}
          </div>
        </div>
      )}

      {activeTool === 'point' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge green">Chấm điểm trên đường</span>
            <span className="inst-text">
              Rê và bấm trực tiếp lên <strong>cạnh hoặc đường thẳng</strong> để đặt điểm (bắt dính Giao điểm, Trung điểm, 1/3, 2/3, 1/4, 3/4).
            </span>
          </div>
          {snapChip}
        </div>
      )}

      {(activeTool === 'point-on-object' || activeTool === 'point-on-line') && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge green">
              {activeTool === 'point-on-object' ? 'Điểm thuộc đối tượng' : 'Điểm thuộc đường'}
            </span>
            <span className="inst-text">
              Rê chuột dọc <strong>cạnh / đường thẳng</strong> để bắt dính <strong>Giao điểm, Trung điểm, 1/3, 2/3</strong> (có Trung điểm sẽ mở thêm{' '}
              <strong>1/4, 3/4</strong>)
              {activeTool === 'point-on-object' ? ' hoặc bấm trực tiếp lên đường.' : ', hoặc bấm cạnh nhập tỉ lệ tùy ý.'}
            </span>
          </div>
          {snapChip}
        </div>
      )}

      {activeTool === 'midpoint' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge green">Trung điểm hoặc tâm</span>
            <span className="inst-text">
              {pickedPoints.length === 0 ? (
                <>
                  Bấm trực tiếp <strong>1 cạnh</strong> hoặc chọn <strong>2 điểm</strong> để dựng Trung điểm (tự mở khóa gợi ý <strong>1/4, 3/4</strong> trên cạnh đó).
                </>
              ) : (
                <>
                  Đã chọn <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>. Bấm điểm thứ hai để tạo trung điểm.
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {(activeTool === 'segment-2pt' ||
        activeTool === 'line-2pt' ||
        activeTool === 'ray-2pt' ||
        activeTool === 'vector-2pt') && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge purple">
              {activeTool === 'line-2pt'
                ? 'Đường thẳng'
                : activeTool === 'ray-2pt'
                  ? 'Tia'
                  : activeTool === 'vector-2pt'
                    ? 'Véc tơ qua 2 điểm'
                    : 'Đoạn thẳng'}
            </span>
            <span className="inst-text">
              {pickedPoints.length === 0 ? (
                <>Bấm chọn <strong>điểm thứ nhất</strong> (hoặc chấm gợi ý trên cạnh).</>
              ) : (
                <>
                  Đã chọn <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>. Chọn <strong>điểm thứ hai</strong> để dựng hình.
                </>
              )}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {snapChip}
            {pickedPoints.length > 0 && (
              <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
                Hủy chọn
              </button>
            )}
          </div>
        </div>
      )}

      {activeTool === 'parallelogram-4th' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge amber">Điểm t4 của hbh</span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Chọn đỉnh <strong>A (1/3)</strong> của hình bình hành ABCD.</>}
              {pickedPoints.length === 1 && (
                <>
                  Đã chọn <strong>{pickedPoints[0]}</strong>. Chọn đỉnh <strong>B (2/3)</strong>.
                </>
              )}
              {pickedPoints.length === 2 && (
                <>
                  Đã chọn <strong>{pickedPoints.join(' → ')}</strong>. Chọn đỉnh <strong>C (3/3)</strong> để dựng đỉnh D.
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {activeTool === 'parallel-line' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge cyan">Đường song song</span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Chọn <strong>điểm P đi qua (1/3)</strong>.</>}
              {pickedPoints.length === 1 && (
                <>
                  Qua điểm <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>. Chọn <strong>điểm A (2/3)</strong> của đường thẳng gốc.
                </>
              )}
              {pickedPoints.length === 2 && (
                <>
                  Qua <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong> // qua <strong style={{ color: '#f59e0b' }}>{pickedPoints[1]}...</strong> Chọn <strong>điểm B (3/3)</strong>.
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {(activeTool === 'perp-line' || activeTool === 'perp-segment' || activeTool === 'projection') && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge">
              {activeTool === 'projection'
                ? 'Hình chiếu vuông góc'
                : activeTool === 'perp-segment'
                  ? 'Đoạn vuông góc'
                  : 'Đường vuông góc'}
            </span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Chọn <strong>điểm P (1/3)</strong> cần kẻ vuông góc.</>}
              {pickedPoints.length === 1 && (
                <>
                  Điểm <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>. Chọn <strong>điểm A (2/3)</strong> của đường thẳng đích.
                </>
              )}
              {pickedPoints.length === 2 && (
                <>
                  Từ <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong> ⊥ đường qua <strong style={{ color: '#f59e0b' }}>{pickedPoints[1]}...</strong> Chọn <strong>điểm B (3/3)</strong>.
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {activeTool === 'intersection' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge amber">Giao điểm của 2 đối tượng</span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Đường 1: chọn <strong>điểm A (1/4)</strong>.</>}
              {pickedPoints.length === 1 && (
                <>
                  Đường 1 qua <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>. Chọn <strong>điểm B (2/4)</strong>.
                </>
              )}
              {pickedPoints.length === 2 && (
                <>
                  Đường 1: <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}{pickedPoints[1]}</strong>. Đường 2: chọn <strong>điểm C (3/4)</strong>.
                </>
              )}
              {pickedPoints.length === 3 && (
                <>
                  Đường 1: <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}{pickedPoints[1]}</strong>; Đường 2 qua <strong style={{ color: '#f59e0b' }}>{pickedPoints[2]}</strong>. Chọn <strong>điểm D (4/4)</strong>.
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {(activeTool === 'angle-bisector' ||
        activeTool === 'angle-bisector-segment' ||
        activeTool === 'right-angle-mark' ||
        activeTool === 'angle-mark' ||
        activeTool === 'angle-double' ||
        activeTool === 'equal-angle-mark' ||
        activeTool === 'angle-double-tick') && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge red">
              {activeTool === 'angle-bisector'
                ? 'Đường phân giác'
                : activeTool === 'angle-bisector-segment'
                  ? 'Đoạn phân giác'
                  : activeTool === 'right-angle-mark'
                    ? 'Góc vuông'
                    : 'Ký hiệu góc'}
            </span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Chọn điểm cạnh 1 <strong>A (1/3)</strong>.</>}
              {pickedPoints.length === 1 && (
                <>
                  Đã chọn <strong>{pickedPoints[0]}</strong>. Chọn <strong>đỉnh góc B (2/3)</strong>.
                </>
              )}
              {pickedPoints.length === 2 && (
                <>
                  Đã chọn <strong>{pickedPoints.join(' → ')}</strong>. Chọn điểm cạnh 2 <strong>C (3/3)</strong>.
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {activeTool === 'fixed-angle' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge red">Góc với độ lớn cho trước</span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Chọn điểm cạnh gốc <strong>A (1/2)</strong>.</>}
              {pickedPoints.length === 1 && (
                <>
                  Đã chọn <strong>{pickedPoints[0]}</strong>. Chọn <strong>đỉnh góc B (2/2)</strong> để nhập số đo góc.
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {(activeTool === 'circle-center-pt' || activeTool === 'circumcircle') && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge cyan">
              {activeTool === 'circumcircle' ? 'Đường tròn qua 3 điểm' : 'Đường tròn'}
            </span>
            <span className="inst-text">
              {activeTool === 'circumcircle' ? (
                <>
                  {pickedPoints.length === 0 && <>Chọn đỉnh <strong>A (1/3)</strong>.</>}
                  {pickedPoints.length === 1 && <>Đã chọn <strong>{pickedPoints[0]}</strong>. Chọn đỉnh <strong>B (2/3)</strong>.</>}
                  {pickedPoints.length === 2 && <>Đã chọn <strong>{pickedPoints.join(', ')}</strong>. Chọn đỉnh <strong>C (3/3)</strong>.</>}
                </>
              ) : (
                <>
                  {pickedPoints.length === 0 && <>Chọn <strong>tâm O (1/3)</strong>.</>}
                  {pickedPoints.length === 1 && <>Tâm <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>. Chọn <strong>điểm A trên đường tròn (2/3)</strong>.</>}
                  {pickedPoints.length === 2 && <>Đã chọn <strong>{pickedPoints.join(', ')}</strong>. Chọn <strong>điểm B (3/3)</strong> định hướng mặt phẳng.</>}
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {/* Phép biến hình (6 công cụ) */}
      {activeTool === 'reflect-axis' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge red">Đối xứng qua đường thẳng</span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Chọn <strong>điểm P (1/3)</strong> cần lấy đối xứng.</>}
              {pickedPoints.length === 1 && (
                <>
                  Điểm gốc <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>. Trục đối xứng: chọn <strong>điểm A (2/3)</strong>.
                </>
              )}
              {pickedPoints.length === 2 && (
                <>
                  Điểm <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>, trục qua <strong style={{ color: '#f59e0b' }}>{pickedPoints[1]}...</strong> Chọn <strong>điểm B (3/3)</strong>.
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {activeTool === 'reflect-center' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge red">Đối xứng qua điểm</span>
            <span className="inst-text">
              {pickedPoints.length === 0 ? (
                <>Chọn <strong>điểm P cần lấy đối xứng (1/2)</strong>.</>
              ) : (
                <>
                  Điểm <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>. Chọn <strong>tâm đối xứng O (2/2)</strong>.
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {activeTool === 'reflect-circle' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge red">Đối xứng điểm qua đường tròn</span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Chọn <strong>điểm P (1/3)</strong> cần lấy đối xứng.</>}
              {pickedPoints.length === 1 && <>Điểm <strong>{pickedPoints[0]}</strong>. Chọn <strong>tâm đường tròn O (2/3)</strong>.</>}
              {pickedPoints.length === 2 && <>Đã chọn <strong>{pickedPoints.join(' → ')}</strong>. Chọn <strong>điểm R trên đường tròn (3/3)</strong>.</>}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {activeTool === 'rotate-pt' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge red">Phép quay</span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Chọn <strong>điểm P cần quay (1/2)</strong>.</>}
              {pickedPoints.length === 1 && <>Điểm <strong>{pickedPoints[0]}</strong>. Chọn <strong>tâm quay O (2/2)</strong> để nhập góc quay.</>}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {activeTool === 'translate-vec' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge red">Phép tịnh tiến</span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Chọn <strong>điểm gốc P (1/3)</strong>.</>}
              {pickedPoints.length === 1 && (
                <>
                  Điểm <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>. Véc tơ tịnh tiến: chọn <strong>điểm đầu A (2/3)</strong>.
                </>
              )}
              {pickedPoints.length === 2 && (
                <>
                  Điểm <strong style={{ color: '#2563eb' }}>{pickedPoints[0]}</strong>, đầu véc tơ <strong style={{ color: '#f59e0b' }}>{pickedPoints[1]}</strong>. Chọn <strong>điểm cuối B (3/3)</strong>.
                </>
              )}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {activeTool === 'homothety-pt' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge red">Phép vị tự</span>
            <span className="inst-text">
              {pickedPoints.length === 0 && <>Chọn <strong>điểm P (1/2)</strong> cần vị tự.</>}
              {pickedPoints.length === 1 && <>Điểm <strong>{pickedPoints[0]}</strong>. Chọn <strong>tâm vị tự O (2/2)</strong> để nhập tỉ số k.</>}
            </span>
          </div>
          {pickedPoints.length > 0 && (
            <button type="button" className="slot-pill clear" onClick={() => onResetSelection('clear')}>
              Hủy chọn
            </button>
          )}
        </div>
      )}

      {activeTool === 'text-with-number' && (
        <div className="instruction-content">
          <div className="instruction-lead">
            <span className="inst-badge">Chèn chữ</span>
            <span className="inst-text">
              Bấm vào một <strong>đỉnh/điểm</strong> hoặc <strong>cạnh</strong> (hoặc chấm gợi ý) để gắn nhãn ghi chú.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CanvasInstructionBar;
