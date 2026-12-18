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
  activeSelectionSlot = 0,
  selections = [],
  pickedPoints = [],
  selectedObject = null,
  onDeleteSelected,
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
            : selectedObject.kind === 'plane'
              ? `Mặt phẳng ${selectedObject.slotIndex + 1} (${(selectedObject.labels || []).join('')})`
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
            <span className="inst-text">
              <strong style={{ color: '#d97706' }}>{objName}</strong>
              {isReadonlyBase ? (
                <> — Thuộc mô hình gốc (chỉ xóa được đối tượng dựng thêm).</>
              ) : (
                <>
                  {' '}— Nhấn <strong>Delete</strong> hoặc <strong>Backspace</strong> để xóa.
                </>
              )}
            </span>
          </div>
          {!isReadonlyBase && onDeleteSelected && (
            <button
              type="button"
              className="slot-pill clear"
              style={{ background: 'rgba(239, 68, 68, 0.14)', color: 'var(--danger-color, #dc2626)', borderColor: 'rgba(239, 68, 68, 0.35)', fontWeight: 700 }}
              onClick={onDeleteSelected}
            >
              Xóa
            </button>
          )}
        </div>
      </div>
    );
  }

  const renderTextBar = (textNode, actionNode = null) => (
    <div className="canvas-instruction-bar cf-aware-bar">
      <div className="instruction-content">
        <div className="instruction-lead">
          <span className="inst-text">{textNode}</span>
        </div>
        {actionNode}
      </div>
    </div>
  );

  if (activeTool === 'plane-select') {
    const currLen = selections[activeSelectionSlot]?.length || 0;
    if (currLen === 0) {
      return renderTextBar(<>Chọn <strong>điểm</strong> thứ nhất của mặt phẳng (1/3).</>);
    }
    if (currLen === 1) {
      return renderTextBar(<>Chọn <strong>điểm</strong> thứ hai của mặt phẳng (2/3).</>);
    }
    if (currLen === 2) {
      return renderTextBar(<>Chọn <strong>điểm</strong> thứ ba để tạo mặt phẳng (3/3).</>);
    }
    return renderTextBar(
      <>Chọn thêm <strong>điểm</strong> đồng phẳng hoặc điểm khác để chọn mặt phẳng mới.</>
    );
  }

  if (activeTool === 'polygon-free') {
    const step = pickedPoints.length;
    return renderTextBar(
      step === 0 ? (
        <>Chọn <strong>điểm</strong> thứ nhất của đa giác (tối thiểu 3 <strong>điểm</strong>).</>
      ) : step < 3 ? (
        <>Chọn <strong>điểm</strong> tiếp theo của đa giác ({step + 1}/3).</>
      ) : (
        <>Chọn thêm <strong>điểm</strong> hoặc bấm Hoàn tất để khép kín.</>
      ),
      pickedPoints.length >= 3 ? (
        <button type="button" className="slot-pill active" onClick={onCompletePolygon}>
          Hoàn tất
        </button>
      ) : null
    );
  }

  if (activeTool === 'point' || activeTool === 'point-on-object' || activeTool === 'point-on-line') {
    return renderTextBar(
      <>Rê và bấm lên <strong>cạnh</strong> hoặc đường thẳng để đặt <strong>điểm</strong>.</>
    );
  }

  if (activeTool === 'midpoint') {
    return renderTextBar(
      pickedPoints.length === 0 ? (
        <>Chọn <strong>cạnh</strong> hoặc <strong>điểm</strong> thứ nhất (1/2).</>
      ) : (
        <>Chọn <strong>điểm</strong> thứ hai để tạo trung điểm (2/2).</>
      )
    );
  }

  if (
    activeTool === 'segment-2pt' ||
    activeTool === 'line-2pt' ||
    activeTool === 'ray-2pt' ||
    activeTool === 'vector-2pt'
  ) {
    return renderTextBar(
      pickedPoints.length === 0 ? (
        <>Chọn <strong>điểm</strong> thứ nhất (1/2).</>
      ) : (
        <>Chọn <strong>điểm</strong> thứ hai (2/2).</>
      )
    );
  }

  if (activeTool === 'parallelogram-4th') {
    const step = pickedPoints.length;
    if (step === 0) return renderTextBar(<>Chọn <strong>điểm</strong> thứ nhất của hình bình hành (1/3).</>);
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> thứ hai của hình bình hành (2/3).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> thứ ba để dựng đỉnh còn lại (3/3).</>);
  }

  if (activeTool === 'parallel-line') {
    const step = pickedPoints.length;
    if (step === 0) return renderTextBar(<>Chọn <strong>điểm</strong> cần kẻ song song (1/3).</>);
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> của đường thẳng đích (2/3).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> còn lại của đường thẳng đích (3/3).</>);
  }

  if (activeTool === 'perp-plane') {
    const step = pickedPoints.length;
    if (step === 0) return renderTextBar(<>Chọn <strong>điểm</strong> đầu cần hạ vuông góc xuống mặt phẳng (1/4).</>);
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> thứ nhất của mặt phẳng đích (2/4).</>);
    if (step === 2) return renderTextBar(<>Chọn <strong>điểm</strong> thứ hai của mặt phẳng đích (3/4).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> thứ ba của mặt phẳng đích (4/4).</>);
  }

  if (activeTool === 'perp-line' || activeTool === 'perp-segment' || activeTool === 'projection') {
    const step = pickedPoints.length;
    if (step === 0) {
      return renderTextBar(
        activeTool === 'projection' ? (
          <>Chọn <strong>điểm</strong> cần chiếu vuông góc (1/3).</>
        ) : (
          <>Chọn <strong>điểm</strong> cần kẻ vuông góc (1/3).</>
        )
      );
    }
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> của đường thẳng đích (2/3).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> còn lại của đường thẳng đích (3/3).</>);
  }

  if (activeTool === 'intersection') {
    const step = pickedPoints.length;
    if (step === 0) return renderTextBar(<>Chọn <strong>điểm</strong> thứ nhất của đường 1 (1/4).</>);
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> thứ hai của đường 1 (2/4).</>);
    if (step === 2) return renderTextBar(<>Chọn <strong>điểm</strong> thứ nhất của đường 2 (3/4).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> thứ hai của đường 2 (4/4).</>);
  }

  if (
    activeTool === 'angle-bisector' ||
    activeTool === 'angle-bisector-segment' ||
    activeTool === 'right-angle-mark' ||
    activeTool === 'angle-mark' ||
    activeTool === 'angle-double' ||
    activeTool === 'equal-angle-mark' ||
    activeTool === 'angle-double-tick'
  ) {
    const step = pickedPoints.length;
    if (step === 0) return renderTextBar(<>Chọn <strong>điểm</strong> trên cạnh thứ nhất (1/3).</>);
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> làm đỉnh góc (2/3).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> trên cạnh thứ hai (3/3).</>);
  }

  if (activeTool === 'fixed-angle') {
    return renderTextBar(
      pickedPoints.length === 0 ? (
        <>Chọn <strong>điểm</strong> trên cạnh gốc (1/2).</>
      ) : (
        <>Chọn <strong>điểm</strong> làm đỉnh góc để nhập số đo (2/2).</>
      )
    );
  }

  if (activeTool === 'circumcircle') {
    const step = pickedPoints.length;
    if (step === 0) return renderTextBar(<>Chọn <strong>điểm</strong> thứ nhất của đường tròn (1/3).</>);
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> thứ hai của đường tròn (2/3).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> thứ ba của đường tròn (3/3).</>);
  }

  if (activeTool === 'circle-center-pt') {
    const step = pickedPoints.length;
    if (step === 0) return renderTextBar(<>Chọn <strong>điểm</strong> làm tâm đường tròn (1/3).</>);
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> nằm trên đường tròn (2/3).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> định hướng mặt phẳng (3/3).</>);
  }

  if (activeTool === 'reflect-axis') {
    const step = pickedPoints.length;
    if (step === 0) return renderTextBar(<>Chọn <strong>điểm</strong> cần lấy đối xứng (1/3).</>);
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> của trục đối xứng (2/3).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> còn lại của trục đối xứng (3/3).</>);
  }

  if (activeTool === 'reflect-center') {
    return renderTextBar(
      pickedPoints.length === 0 ? (
        <>Chọn <strong>điểm</strong> cần lấy đối xứng (1/2).</>
      ) : (
        <>Chọn <strong>điểm</strong> làm tâm đối xứng (2/2).</>
      )
    );
  }

  if (activeTool === 'reflect-circle') {
    const step = pickedPoints.length;
    if (step === 0) return renderTextBar(<>Chọn <strong>điểm</strong> cần lấy đối xứng (1/3).</>);
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> làm tâm đường tròn (2/3).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> nằm trên đường tròn (3/3).</>);
  }

  if (activeTool === 'rotate-pt') {
    return renderTextBar(
      pickedPoints.length === 0 ? (
        <>Chọn <strong>điểm</strong> cần quay (1/2).</>
      ) : (
        <>Chọn <strong>điểm</strong> làm tâm quay để nhập góc (2/2).</>
      )
    );
  }

  if (activeTool === 'translate-vec') {
    const step = pickedPoints.length;
    if (step === 0) return renderTextBar(<>Chọn <strong>điểm</strong> cần tịnh tiến (1/3).</>);
    if (step === 1) return renderTextBar(<>Chọn <strong>điểm</strong> đầu của véc tơ tịnh tiến (2/3).</>);
    return renderTextBar(<>Chọn <strong>điểm</strong> cuối của véc tơ tịnh tiến (3/3).</>);
  }

  if (activeTool === 'homothety-pt') {
    return renderTextBar(
      pickedPoints.length === 0 ? (
        <>Chọn <strong>điểm</strong> cần vị tự (1/2).</>
      ) : (
        <>Chọn <strong>điểm</strong> làm tâm vị tự để nhập tỉ số (2/2).</>
      )
    );
  }

  if (activeTool === 'text-with-number') {
    return renderTextBar(
      <>Bấm vào <strong>điểm</strong> hoặc <strong>cạnh</strong> để gắn nhãn ghi chú.</>
    );
  }

  return null;
};

export default CanvasInstructionBar;
