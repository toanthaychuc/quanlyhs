import React, { useState } from 'react';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { Inbox, X } from 'lucide-react';
import ArenaMathText from '../../common/ArenaMathText';

function DraggableChip({ item, isSelected, disabled, onSelect }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
    disabled,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <button
      ref={setNodeRef}
      type="button"
      style={style}
      disabled={disabled}
      onClick={() => onSelect(item.id)}
      className={`arena-bucket-item ${isSelected ? 'is-selected' : ''} ${isDragging ? 'is-dragging' : ''}`}
      {...listeners}
      {...attributes}
    >
      <ArenaMathText text={item.content} inline />
    </button>
  );
}

function DroppableBucket({ bucket, assignedItems, disabled, onDropByTap, onRemoveItem }) {
  const { isOver, setNodeRef } = useDroppable({ id: bucket.id });

  return (
    <div
      ref={setNodeRef}
      onClick={() => !disabled && onDropByTap(bucket.id)}
      className={`arena-bucket-zone ${isOver ? 'is-over' : ''}`}
    >
      <div className="arena-bucket-head">
        <Inbox size={16} />
        <ArenaMathText text={bucket.label} inline />
      </div>
      <div className="arena-bucket-items">
        {assignedItems.length === 0 ? (
          <span className="arena-bucket-empty">Kéo hoặc chạm để bỏ vào đây</span>
        ) : (
          assignedItems.map((item) => (
            <div key={item.id} className="arena-bucket-placed-chip">
              <ArenaMathText text={item.content} inline />
              {!disabled && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveItem(item.id);
                  }}
                  aria-label="Bỏ ra"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function BucketSortingRenderer({ question, value, onChange, disabled }) {
  const data = question?.interaction_data || {};
  const buckets = data.buckets || [];
  const items = data.items || [];
  const assignments = value?.assignments || {};
  const [selectedItemId, setSelectedItemId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 5 } })
  );

  const unassignedItems = items.filter((item) => !assignments[item.id]);

  const assignToBucket = (itemId, bucketId) => {
    if (disabled || !itemId || !bucketId) return;
    onChange({
      assignments: {
        ...assignments,
        [itemId]: bucketId,
      },
    });
    setSelectedItemId(null);
  };

  const removeFromBucket = (itemId) => {
    if (disabled) return;
    const next = { ...assignments };
    delete next[itemId];
    onChange({ assignments: next });
  };

  return (
    <DndContext
      sensors={sensors}
      onDragEnd={({ active, over }) => {
        if (over?.id && buckets.some((b) => b.id === over.id)) {
          assignToBucket(active.id, over.id);
        }
      }}
    >
      <div className="arena-bucket-wrap">
        <div className="arena-bucket-pool">
          {unassignedItems.length === 0 ? (
            <span className="arena-bucket-empty">Đã phân loại hết thẻ</span>
          ) : (
            unassignedItems.map((item) => (
              <DraggableChip
                key={item.id}
                item={item}
                isSelected={selectedItemId === item.id}
                disabled={disabled}
                onSelect={(id) => setSelectedItemId((prev) => (prev === id ? null : id))}
              />
            ))
          )}
        </div>

        <div className="arena-buckets-grid">
          {buckets.map((bucket) => (
            <DroppableBucket
              key={bucket.id}
              bucket={bucket}
              assignedItems={items.filter((i) => assignments[i.id] === bucket.id)}
              disabled={disabled}
              onDropByTap={(bucketId) => {
                if (selectedItemId) assignToBucket(selectedItemId, bucketId);
              }}
              onRemoveItem={removeFromBucket}
            />
          ))}
        </div>
      </div>
    </DndContext>
  );
}
