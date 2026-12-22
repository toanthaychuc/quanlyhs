import React, { useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ArrowUp, ArrowDown } from 'lucide-react';
import ArenaMathText from '../../common/ArenaMathText';

function SortableStepRow({ step, index, total, disabled, onMove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: step.id,
    disabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`arena-order-row ${isDragging ? 'is-dragging' : ''}`}
    >
      <span className="arena-order-grip" {...attributes} {...listeners} title="Kéo để sắp xếp">
        <GripVertical size={17} />
      </span>
      <span className="arena-order-num">{index + 1}</span>
      <div className="arena-order-content">
        <ArenaMathText text={step.content} />
      </div>
      {!disabled && (
        <div className="arena-order-arrows">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(index, index - 1)}
            aria-label="Đưa lên"
          >
            <ArrowUp size={15} />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(index, index + 1)}
            aria-label="Đưa xuống"
          >
            <ArrowDown size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

export default function OrderingStepsRenderer({ question, value, onChange, disabled }) {
  const steps = question?.interaction_data?.steps || [];
  const order = Array.isArray(value?.order) && value.order.length === steps.length
    ? value.order
    : steps.map((s) => s.id);

  useEffect(() => {
    if (!value?.order && steps.length > 0) {
      onChange({ order: steps.map((s) => s.id) });
    }
  }, [question?.id, steps, value?.order, onChange]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 5 } })
  );

  const orderedSteps = order
    .map((id) => steps.find((s) => s.id === id))
    .filter(Boolean);

  const moveStep = (fromIdx, toIdx) => {
    if (disabled || toIdx < 0 || toIdx >= order.length) return;
    onChange({ order: arrayMove(order, fromIdx, toIdx) });
  };

  return (
    <div className="arena-ordering-wrap">
      <p className="arena-sub-instruction">Kéo thẻ hoặc bấm mũi tên để xếp thứ tự từ trên xuống dưới:</p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (!over || active.id === over.id) return;
          const oldIndex = order.indexOf(active.id);
          const newIndex = order.indexOf(over.id);
          if (oldIndex !== -1 && newIndex !== -1) {
            onChange({ order: arrayMove(order, oldIndex, newIndex) });
          }
        }}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <div className="arena-order-list">
            {orderedSteps.map((step, idx) => (
              <SortableStepRow
                key={step.id}
                step={step}
                index={idx}
                total={orderedSteps.length}
                disabled={disabled}
                onMove={moveStep}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
