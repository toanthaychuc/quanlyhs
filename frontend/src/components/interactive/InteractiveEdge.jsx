import React, { useState, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';

/**
 * InteractiveEdge:
 * Renders an invisible hit-cylinder around any 3D line segment for edge-point placement
 * and SmartSnap point detection. Whole-edge hover highlight is only shown when
 * `showHoverHighlight` is enabled (point-on-edge tools).
 */
export const InteractiveEdge = ({
  edge,
  vertices,
  isInteractive,
  isSelected,
  showHoverHighlight = true,
  hasActiveSnap = false,
  captureEdgeClick = true,
  onClick,
  onPointerMoveEdge,
  onPointerLeaveEdge,
}) => {
  const [hovered, setHovered] = useState(false);
  const downPosRef = useRef({ x: 0, y: 0 });
  const [u, v] = edge;
  const p1 = vertices[u];
  const p2 = vertices[v];

  const cylinderData = useMemo(() => {
    if (!p1 || !p2) return null;
    const v1 = new THREE.Vector3(p1.x, p1.y, p1.z);
    const v2 = new THREE.Vector3(p2.x, p2.y, p2.z);
    const length = v1.distanceTo(v2);
    if (length < 1e-4) return null;

    const mid = new THREE.Vector3().addVectors(v1, v2).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(v2, v1).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    // Trim hit-cylinder away from both endpoints so back-face vertices are never shadowed
    const hitLength = Math.max(0.05, length - Math.min(0.44, length * 0.4));
    return { mid, length, hitLength, quat, v1, v2 };
  }, [p1, p2]);

  if (!cylinderData) return null;
  const { mid, hitLength, quat, v1, v2 } = cylinderData;

  const shouldCaptureClick = captureEdgeClick || hasActiveSnap;

  const handlePointerDown = (e) => {
    if (!isInteractive || !shouldCaptureClick) return;
    e.stopPropagation();
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e) => {
    if (!isInteractive || !shouldCaptureClick) return;
    e.stopPropagation();
    const dx = e.clientX - downPosRef.current.x;
    const dy = e.clientY - downPosRef.current.y;
    if (Math.hypot(dx, dy) <= 6 && onClick) {
      onClick(edge, e.point ? e.point.clone() : null);
    }
  };

  const handlePointerMove = (e) => {
    if (!isInteractive) return;
    if (shouldCaptureClick) e.stopPropagation();
    if (onPointerMoveEdge && e.point) {
      onPointerMoveEdge(edge, e.point.clone());
    }
  };

  const handlePointerOver = (e) => {
    if (!isInteractive) return;
    if (shouldCaptureClick) e.stopPropagation();
    setHovered(true);
    if (showHoverHighlight || hasActiveSnap) {
      document.body.style.cursor = 'pointer';
    }
    if (onPointerMoveEdge && e.point) {
      onPointerMoveEdge(edge, e.point.clone());
    }
  };

  const handlePointerOut = (e) => {
    if (!isInteractive) return;
    if (shouldCaptureClick) e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = 'auto';
    if (onPointerLeaveEdge) {
      onPointerLeaveEdge(edge);
    }
  };

  return (
    <group>
      {isInteractive && (
        <mesh
          position={[mid.x, mid.y, mid.z]}
          quaternion={quat}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerMove={handlePointerMove}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <cylinderGeometry args={[0.11, 0.11, hitLength, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {((hovered && showHoverHighlight) || isSelected) && (
        <Line
          points={[[v1.x, v1.y, v1.z], [v2.x, v2.y, v2.z]]}
          color={isSelected ? '#f59e0b' : '#38bdf8'}
          lineWidth={isSelected ? 6 : 4}
          transparent
          opacity={isSelected ? 0.95 : 0.8}
          depthTest={false}
          renderOrder={15}
        />
      )}
    </group>
  );
};
