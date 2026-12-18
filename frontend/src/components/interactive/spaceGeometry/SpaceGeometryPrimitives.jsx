import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { renderFullscreenPortal } from '../GeometryModals';
import { useDarkTheme, getInteractivePalette } from '../../../hooks/useDarkTheme';
import {
  isSegmentOnFace,
  buildShapeTriangles,
  isPointOccludedByShape,
  computeAngleArcPoints,
  computeCirclePoints3D,
} from './spaceGeometryMath';

/**
 * Unified 4-level hierarchical shape picker supporting both Parallel & Perpendicular catalogs.
 */
export const ShapeHierarchySelect = ({ value, onChange, categories = [], shapes = {} }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCatId, setActiveCatId] = useState(null);
  const [activeSubgroupId, setActiveSubgroupId] = useState(null);
  const [activeSubSubgroupId, setActiveSubSubgroupId] = useState(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });

  const updatePosition = useCallback(() => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      let left = rect.left;
      const estimatedMaxWidth = 920;
      if (left + estimatedMaxWidth > window.innerWidth - 10) {
        left = Math.max(10, window.innerWidth - estimatedMaxWidth - 10);
      }
      setPos({
        top: rect.bottom + 4,
        left,
        width: rect.width,
      });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setActiveCatId(null);
      setActiveSubgroupId(null);
      setActiveSubSubgroupId(null);
      return;
    }

    for (const cat of categories) {
      let found = false;
      if (cat.items) {
        for (const item of cat.items) {
          if (item.id === value) {
            setActiveCatId(cat.id);
            setActiveSubgroupId(null);
            setActiveSubSubgroupId(null);
            found = true;
            break;
          }
          if (item.items && item.items.some((sub) => sub.id === value)) {
            setActiveCatId(cat.id);
            setActiveSubgroupId(item.id);
            setActiveSubSubgroupId(null);
            found = true;
            break;
          }
        }
      }
      if (!found && cat.subgroups) {
        for (const sg of cat.subgroups) {
          if (sg.items) {
            for (const item of sg.items) {
              if (item.id === value) {
                setActiveCatId(cat.id);
                setActiveSubgroupId(sg.id);
                setActiveSubSubgroupId(null);
                found = true;
                break;
              }
              if (item.items && item.items.some((sub) => sub.id === value)) {
                setActiveCatId(cat.id);
                setActiveSubgroupId(sg.id);
                setActiveSubSubgroupId(item.id);
                found = true;
                break;
              }
            }
          }
          if (found) break;
        }
      }
      if (found) break;
    }

    updatePosition();
    const handleClickOutside = (e) => {
      if (
        btnRef.current &&
        !btnRef.current.contains(e.target) &&
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleScroll = () => updatePosition();
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleScroll);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleScroll);
    };
  }, [isOpen, updatePosition, value, categories]);

  const currentShape = shapes[value] || Object.values(shapes)[0];
  const activeCat = categories.find((c) => c.id === activeCatId);
  const activeSubgroup =
    activeCat?.items?.find((item) => item.id === activeSubgroupId && Array.isArray(item.items)) ||
    activeCat?.subgroups?.find((s) => s.id === activeSubgroupId);
  const activeSubSubgroup = activeSubgroup?.items?.find(
    (item) => item.id === activeSubSubgroupId && Array.isArray(item.items)
  );

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="shape-select-btn"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.55rem 0.75rem',
          background: 'var(--surface-color, #ffffff)',
          border: `1.5px solid ${isOpen ? 'var(--primary-color, #2563eb)' : 'var(--border-color, #cbd5e1)'}`,
          borderRadius: '8px',
          cursor: 'pointer',
          textAlign: 'left',
          boxShadow: isOpen ? '0 0 0 3px rgba(37, 99, 235, 0.15)' : 'none',
          transition: 'all 0.2s',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary, #64748b)', fontWeight: 600 }}>
            {currentShape?.categoryName || 'Mô hình'}
          </span>
          <span
            style={{
              fontSize: '13.5px',
              fontWeight: 600,
              color: 'var(--text-primary, #1e293b)',
              whiteSpace: 'nowrap',
              textOverflow: 'ellipsis',
              overflow: 'hidden',
            }}
          >
            {currentShape?.subName || currentShape?.name}
          </span>
        </div>
        <span
          style={{
            fontSize: '13px',
            color: 'var(--text-secondary, #64748b)',
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s',
          }}
        >
          ▼
        </span>
      </button>

      {isOpen &&
        renderFullscreenPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              zIndex: 99999,
              display: 'flex',
              gap: '6px',
              alignItems: 'flex-start',
              fontFamily: 'inherit',
            }}
          >
            {/* Level 1: Categories */}
            <div
              className="custom-scrollbar"
              style={{
                width: Math.max(250, pos.width),
                background: 'var(--surface-color, #ffffff)',
                borderRadius: '10px',
                border: '1px solid var(--border-color, #e2e8f0)',
                boxShadow: '0 10px 25px -5px rgba(0,0,0,0.22)',
                padding: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                maxHeight: '420px',
                overflowY: 'auto',
              }}
            >
              {categories.map((category) => {
                const isActive = activeCatId === category.id;
                return (
                  <div
                    key={category.id}
                    onMouseEnter={() => {
                      setActiveCatId(category.id);
                      setActiveSubgroupId(null);
                      setActiveSubSubgroupId(null);
                    }}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: isActive ? 'var(--surface-raised, #f8fafc)' : 'transparent',
                      fontWeight: isActive ? 600 : 500,
                      fontSize: '14px',
                      color: isActive ? 'var(--text-primary, #0f172a)' : 'var(--text-secondary, #334155)',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '16px' }}>{category.icon}</span>
                      <span>{category.name}</span>
                    </div>
                    <span style={{ fontSize: '12px', color: isActive ? 'var(--primary-color, #2563eb)' : 'var(--text-muted, #94a3b8)' }}>▶</span>
                  </div>
                );
              })}
            </div>

            {/* Level 2: Subgroups or Items */}
            {activeCat && (
              <div
                className="custom-scrollbar"
                style={{
                  width: 268,
                  background: 'var(--surface-color, #ffffff)',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color, #e2e8f0)',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.22)',
                  padding: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  maxHeight: '420px',
                  overflowY: 'auto',
                }}
              >
                {activeCat.subgroups &&
                  activeCat.subgroups.map((sg) => {
                    const isActive = activeSubgroupId === sg.id;
                    return (
                      <div
                        key={sg.id}
                        onMouseEnter={() => {
                          setActiveSubgroupId(sg.id);
                          setActiveSubSubgroupId(null);
                        }}
                        style={{
                          padding: '10px 14px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: isActive ? 'var(--surface-raised, #f8fafc)' : 'transparent',
                          fontWeight: isActive ? 600 : 500,
                          fontSize: '13.5px',
                          color: isActive ? 'var(--text-primary, #0f172a)' : 'var(--text-secondary, #334155)',
                          transition: 'all 0.15s',
                        }}
                      >
                        <span>{sg.name}</span>
                        <span style={{ fontSize: '12px', color: isActive ? 'var(--primary-color, #2563eb)' : 'var(--text-muted, #94a3b8)' }}>▶</span>
                      </div>
                    );
                  })}

                {activeCat.items && activeCat.items.length > 0 && activeCat.subgroups && (
                  <div style={{ height: '1px', background: 'var(--border-color, #e2e8f0)', margin: '4px 0' }} />
                )}

                {activeCat.items &&
                  activeCat.items.map((item) => {
                    const hasSub = Array.isArray(item.items) && item.items.length > 0;
                    if (hasSub) {
                      const isActive = activeSubgroupId === item.id;
                      const isCurrentInSub = item.items.some((sub) => sub.id === value);
                      return (
                        <div
                          key={item.id}
                          onMouseEnter={() => {
                            setActiveSubgroupId(item.id);
                            setActiveSubSubgroupId(null);
                          }}
                          style={{
                            padding: '10px 14px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: isActive ? 'var(--surface-raised, #f8fafc)' : isCurrentInSub ? 'var(--accent-soft, #eff6ff)' : 'transparent',
                            fontWeight: isActive || isCurrentInSub ? 600 : 500,
                            fontSize: '13.5px',
                            color: isCurrentInSub ? 'var(--primary-color, #1d4ed8)' : isActive ? 'var(--text-primary, #0f172a)' : 'var(--text-secondary, #334155)',
                            transition: 'all 0.15s',
                          }}
                        >
                          <span>{item.name}</span>
                          <span
                            style={{
                              fontSize: '12px',
                              color: isActive || isCurrentInSub ? 'var(--primary-color, #2563eb)' : 'var(--text-muted, #94a3b8)',
                            }}
                          >
                            ▶
                          </span>
                        </div>
                      );
                    }

                    const isSelected = value === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          onChange(item.id);
                          setIsOpen(false);
                        }}
                        onMouseEnter={() => {
                          setActiveSubgroupId(null);
                          setActiveSubSubgroupId(null);
                        }}
                        style={{
                          padding: '10px 14px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '13.5px',
                          background: isSelected ? 'var(--accent-soft, #dbeafe)' : 'transparent',
                          color: isSelected ? 'var(--primary-color, #1d4ed8)' : 'var(--text-secondary, #334155)',
                          fontWeight: isSelected ? 600 : 500,
                          transition: 'all 0.15s',
                        }}
                      >
                        {item.name}
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Level 3: Subgroup items */}
            {activeSubgroup && (
              <div
                className="custom-scrollbar"
                style={{
                  width: 225,
                  background: 'var(--surface-color, #ffffff)',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color, #e2e8f0)',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.22)',
                  padding: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  maxHeight: '420px',
                  overflowY: 'auto',
                }}
              >
                {activeSubgroup.items.map((item) => {
                  const hasSub = Array.isArray(item.items) && item.items.length > 0;
                  if (hasSub) {
                    const isActive = activeSubSubgroupId === item.id;
                    const isCurrentInSub = item.items.some((sub) => sub.id === value);
                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() => setActiveSubSubgroupId(item.id)}
                        style={{
                          padding: '10px 14px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: isActive ? 'var(--surface-raised, #f8fafc)' : isCurrentInSub ? 'var(--accent-soft, #eff6ff)' : 'transparent',
                          fontWeight: isActive || isCurrentInSub ? 600 : 500,
                          fontSize: '13.5px',
                          color: isCurrentInSub ? 'var(--primary-color, #1d4ed8)' : isActive ? 'var(--text-primary, #0f172a)' : 'var(--text-secondary, #334155)',
                          transition: 'all 0.15s',
                        }}
                      >
                        <span>{item.name}</span>
                        <span
                          style={{
                            fontSize: '12px',
                            color: isActive || isCurrentInSub ? 'var(--primary-color, #2563eb)' : 'var(--text-muted, #94a3b8)',
                          }}
                        >
                          ▶
                        </span>
                      </div>
                    );
                  }

                  const isSelected = value === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        onChange(item.id);
                        setIsOpen(false);
                      }}
                      onMouseEnter={() => setActiveSubSubgroupId(null)}
                      style={{
                        padding: '10px 14px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '13.5px',
                        background: isSelected ? 'var(--accent-soft, #dbeafe)' : 'transparent',
                        color: isSelected ? 'var(--primary-color, #1d4ed8)' : 'var(--text-secondary, #334155)',
                        fontWeight: isSelected ? 600 : 500,
                        transition: 'all 0.15s',
                      }}
                    >
                      {item.name}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Level 4 */}
            {activeSubSubgroup && (
              <div
                className="custom-scrollbar"
                style={{
                  width: 175,
                  background: 'var(--surface-color, #ffffff)',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color, #e2e8f0)',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.22)',
                  padding: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  maxHeight: '420px',
                  overflowY: 'auto',
                }}
              >
                {activeSubSubgroup.items.map((subItem) => {
                  const isSelected = value === subItem.id;
                  return (
                    <div
                      key={subItem.id}
                      onClick={() => {
                        onChange(subItem.id);
                        setIsOpen(false);
                      }}
                      style={{
                        padding: '10px 14px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '13.5px',
                        background: isSelected ? 'var(--accent-soft, #dbeafe)' : 'transparent',
                        color: isSelected ? 'var(--primary-color, #1d4ed8)' : 'var(--text-secondary, #334155)',
                        fontWeight: isSelected ? 600 : 500,
                        transition: 'all 0.15s',
                      }}
                    >
                      {subItem.name}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
    </div>
  );
};

const computeSegmentFacesData = (p1, p2, shape, shapeCenter) => {
  if (!p1 || !p2 || !shape?.faces || !shape?.vertices) return [];
  const matched = [];
  shape.faces.forEach((face) => {
    const faceVerts = face.map((v) => shape.vertices[v]).filter(Boolean);
    const res = isSegmentOnFace(p1, p2, faceVerts, shapeCenter);
    if (res) matched.push(res);
  });
  return matched;
};

const isSegmentVisibleFromCamera = (
  cameraPos,
  facesData,
  occlusionSamples,
  shapeTriangles,
  isExternalLine = false
) => {
  if (facesData.length > 0 && !isExternalLine) {
    for (const fd of facesData) {
      const camDir = new THREE.Vector3().subVectors(cameraPos, fd.center);
      if (fd.n.dot(camDir) > -0.01) return true;
    }
    return false;
  }
  if (occlusionSamples.length > 0 && shapeTriangles.length > 0) {
    let occCount = 0;
    let midOcc = false;
    for (let idx = 0; idx < occlusionSamples.length; idx++) {
      if (isPointOccludedByShape(occlusionSamples[idx], cameraPos, shapeTriangles)) {
        occCount++;
        if (idx === 2) midOcc = true;
      }
    }
    return !(midOcc || occCount >= 2);
  }
  return true;
};

const PlaneEdgeLine = ({
  p1,
  p2,
  shape,
  shapeCenter,
  shapeTriangles,
  useDashed = true,
  color,
  lineWidth = 2.5,
  renderOrder = 9,
}) => {
  const isDark = useDarkTheme();
  const solidRef = useRef();
  const dashedRef = useRef();

  const facesData = useMemo(
    () => computeSegmentFacesData(p1, p2, shape, shapeCenter),
    [p1, p2, shape, shapeCenter]
  );

  const occlusionSamples = useMemo(() => {
    if (!p1 || !p2) return [];
    return [0.15, 0.35, 0.5, 0.65, 0.85].map((t) => new THREE.Vector3().lerpVectors(p1, p2, t));
  }, [p1, p2]);

  const pts = useMemo(
    () => (p1 && p2 ? [[p1.x, p1.y, p1.z], [p2.x, p2.y, p2.z]] : null),
    [p1, p2]
  );

  useEffect(() => {
    if (dashedRef.current) dashedRef.current.computeLineDistances();
  }, [p1, p2]);

  useFrame(({ camera }) => {
    if (!solidRef.current || !dashedRef.current) return;
    if (!useDashed || !shape) {
      solidRef.current.visible = true;
      dashedRef.current.visible = false;
      return;
    }
    const isVisible = isSegmentVisibleFromCamera(
      camera.position,
      facesData,
      occlusionSamples,
      shapeTriangles,
      false
    );
    solidRef.current.visible = isVisible;
    dashedRef.current.visible = !isVisible;
  });

  if (!pts) return null;

  return (
    <group>
      <Line
        ref={solidRef}
        points={pts}
        color={color}
        lineWidth={lineWidth}
        depthTest={false}
        renderOrder={renderOrder}
      />
      <Line
        ref={dashedRef}
        points={pts}
        color={color}
        lineWidth={Math.max(1.8, lineWidth - 0.3)}
        dashed
        dashSize={0.2}
        gapSize={0.18}
        depthTest={false}
        renderOrder={renderOrder}
      />
    </group>
  );
};

export const PlaneMesh = ({
  vertices,
  selected,
  shape = null,
  useDashed = true,
  color = '#3b82f6',
  opacity = 0.35,
  borderColor,
  isInteractive = false,
  isSelectedByCursor = false,
  onSelect,
}) => {
  const isDark = useDarkTheme();
  const [hovered, setHovered] = useState(false);
  const downPosRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    return () => {
      if (isInteractive) document.body.style.cursor = 'auto';
    };
  }, [isInteractive]);

  const { geometry, orderedPts } = useMemo(() => {
    if (selected.length < 3) return { geometry: null, orderedPts: [] };
    const pts = selected.map((v) => vertices[v]).filter(Boolean);
    if (pts.length < 3) return { geometry: null, orderedPts: [] };

    let bestNormal = null;
    let bestAreaSq = 0;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        for (let k = j + 1; k < pts.length; k++) {
          const cross = new THREE.Vector3().crossVectors(
            new THREE.Vector3().subVectors(pts[j], pts[i]),
            new THREE.Vector3().subVectors(pts[k], pts[i])
          );
          if (cross.lengthSq() > bestAreaSq) {
            bestAreaSq = cross.lengthSq();
            bestNormal = cross;
          }
        }
      }
    }
    if (!bestNormal || bestAreaSq < 1e-8) return { geometry: null, orderedPts: [] };

    const n = bestNormal.normalize();
    const center = new THREE.Vector3();
    pts.forEach((p) => center.add(p));
    center.divideScalar(pts.length);
    const refPt = pts.find((p) => p.distanceToSquared(center) > 1e-8);
    if (!refPt) return { geometry: null, orderedPts: [] };
    const u = new THREE.Vector3().subVectors(refPt, center).normalize();
    const w = new THREE.Vector3().crossVectors(n, u).normalize();
    const ordered = [...pts].sort((a, b) => {
      const da = new THREE.Vector3().subVectors(a, center);
      const db = new THREE.Vector3().subVectors(b, center);
      return Math.atan2(da.dot(w), da.dot(u)) - Math.atan2(db.dot(w), db.dot(u));
    });

    const geom = new THREE.BufferGeometry().setFromPoints(ordered);
    const indices = [];
    for (let i = 1; i < ordered.length - 1; i++) indices.push(0, i, i + 1);
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return { geometry: geom, orderedPts: ordered };
  }, [vertices, selected]);

  const shapeCenter = useMemo(() => {
    if (!shape?.vertices) return new THREE.Vector3();
    const vals = Object.values(shape.vertices).filter(Boolean);
    if (vals.length === 0) return new THREE.Vector3();
    const sum = vals.reduce((acc, v) => acc.add(v.clone()), new THREE.Vector3());
    return sum.divideScalar(vals.length);
  }, [shape]);

  const shapeTriangles = useMemo(() => buildShapeTriangles(shape), [shape]);

  if (!geometry) return null;
  const isHover = isInteractive && hovered;
  const activeOpacity = isSelectedByCursor
    ? Math.max(opacity, 0.54)
    : isHover
      ? Math.max(opacity, 0.48)
      : opacity;
  const activeBorder = isSelectedByCursor ? '#f59e0b' : isHover ? '#0284c7' : borderColor || color;
  const borderWidth = isSelectedByCursor || isHover ? 4 : 2.5;
  const borderRenderOrder = isSelectedByCursor ? 14 : 9;

  return (
    <group>
      <mesh
        geometry={geometry}
        onPointerOver={
          isInteractive
            ? (e) => {
                e.stopPropagation();
                setHovered(true);
                document.body.style.cursor = 'pointer';
              }
            : undefined
        }
        onPointerOut={
          isInteractive
            ? (e) => {
                e.stopPropagation();
                setHovered(false);
                document.body.style.cursor = 'auto';
              }
            : undefined
        }
        onPointerDown={
          isInteractive
            ? (e) => {
                downPosRef.current = { x: e.clientX, y: e.clientY };
              }
            : undefined
        }
        onClick={
          isInteractive
            ? (e) => {
                e.stopPropagation();
                if (
                  Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y) <= 6 &&
                  onSelect
                ) {
                  onSelect();
                }
              }
            : undefined
        }
      >
        <meshBasicMaterial
          color={isSelectedByCursor ? '#fbbf24' : color}
          transparent
          opacity={activeOpacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {orderedPts.length >= 3 &&
        orderedPts.map((pt, idx) => (
          <PlaneEdgeLine
            key={`plane-edge-${idx}`}
            p1={pt}
            p2={orderedPts[(idx + 1) % orderedPts.length]}
            shape={shape}
            shapeCenter={shapeCenter}
            shapeTriangles={shapeTriangles}
            useDashed={useDashed}
            color={activeBorder}
            lineWidth={borderWidth}
            renderOrder={borderRenderOrder}
          />
        ))}
    </group>
  );
};

export const IntersectionPoint = ({ point }) => {
  if (!point) return null;
  return (
    <mesh position={point}>
      <sphereGeometry args={[0.08, 16, 16]} />
      <meshBasicMaterial color="#f59e0b" />
    </mesh>
  );
};

export const RightAngleSymbol = ({ p1, p2, p3 }) => {
  if (!p1 || !p2 || !p3) return null;
  const v1 = new THREE.Vector3().subVectors(p1, p2);
  const v2 = new THREE.Vector3().subVectors(p3, p2);
  const d1 = v1.length();
  const d2 = v2.length();
  if (d1 < 1e-4 || d2 < 1e-4) return null;

  const dir1 = v1.clone().divideScalar(d1);
  const dir2 = v2.clone().divideScalar(d2);
  if (Math.abs(Math.abs(dir1.dot(dir2)) - 1) < 1e-4) return null;

  const size = Math.min(0.22, d1 * 0.22, d2 * 0.22);
  const pt1 = new THREE.Vector3().copy(p2).addScaledVector(dir1, size);
  const pt2 = new THREE.Vector3().copy(pt1).addScaledVector(dir2, size);
  const pt3 = new THREE.Vector3().copy(p2).addScaledVector(dir2, size);

  return (
    <group>
      <Line points={[pt1, pt2, pt3]} color="#ef4444" lineWidth={1.8} dashed={false} />
    </group>
  );
};

export const AngleArcSymbol = ({ p1, vertex, p3, doubleArc = false, tickCount = 0, label = 'α', mounted = true }) => {
  const arc1 = useMemo(
    () => computeAngleArcPoints(p1, vertex, p3, 1, 24, tickCount),
    [p1, vertex, p3, tickCount]
  );
  const arc2 = useMemo(
    () => (doubleArc ? computeAngleArcPoints(p1, vertex, p3, 1.28, 24, 0) : null),
    [p1, vertex, p3, doubleArc]
  );

  if (!arc1) return null;

  return (
    <group>
      <Line points={arc1.pts} color="#dc2626" lineWidth={2} />
      {arc2 && <Line points={arc2.pts} color="#dc2626" lineWidth={2} />}
      {arc1.ticks?.map((seg, idx) => (
        <Line key={`tick-${idx}`} points={seg} color="#dc2626" lineWidth={2} />
      ))}
      {mounted && label && (
        <Html position={arc1.labelPos} center distanceFactor={12} style={{ pointerEvents: 'none' }}>
          <span
            style={{
              fontFamily: 'serif',
              fontWeight: 700,
              fontSize: '15px',
              color: '#dc2626',
              textShadow: '1px 1px 0 #fff, -1px -1px 0 #fff',
              userSelect: 'none',
            }}
          >
            {label}
          </span>
        </Html>
      )}
    </group>
  );
};

export const CustomPolygonMesh = ({ vertices, pts = [] }) => {
  const ordered = useMemo(() => {
    const coords = pts.map((lbl) => vertices[lbl]).filter(Boolean);
    if (coords.length < 3) return null;
    const geom = new THREE.BufferGeometry().setFromPoints(coords);
    const indices = [];
    for (let i = 1; i < coords.length - 1; i++) indices.push(0, i, i + 1);
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return { geom, loop: [...coords, coords[0]] };
  }, [vertices, pts]);

  if (!ordered) return null;
  return (
    <group>
      <mesh geometry={ordered.geom}>
        <meshBasicMaterial color="#d97706" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Line points={ordered.loop} color="#9a3412" lineWidth={2.5} />
    </group>
  );
};

export const InteractiveFacesLayer = ({ shape, vertices, active, includeFloor = false, onFaceClick }) => {
  const downPosRef = useRef({ x: 0, y: 0 });
  const faceGeometries = useMemo(() => {
    if (!active || !shape?.faces) return [];
    return shape.faces
      .map((face, idx) => {
        const pts = face.map((lbl) => vertices[lbl]).filter(Boolean);
        if (pts.length < 3) return null;
        const geom = new THREE.BufferGeometry().setFromPoints(pts);
        const indices = [];
        for (let i = 1; i < pts.length - 1; i++) indices.push(0, i, i + 1);
        geom.setIndex(indices);
        geom.computeVertexNormals();
        return { key: `hitface-${idx}-${face.join('')}`, geom, face };
      })
      .filter(Boolean);
  }, [active, shape, vertices]);

  if (!active) return null;

  const handleDown = (e) => {
    e.stopPropagation();
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleUp = (e, face) => {
    e.stopPropagation();
    const dx = e.clientX - downPosRef.current.x;
    const dy = e.clientY - downPosRef.current.y;
    if (Math.hypot(dx, dy) <= 6 && e.point && onFaceClick) {
      onFaceClick(e.point.clone(), face);
    }
  };

  return (
    <group>
      {faceGeometries.map((fg) => (
        <mesh
          key={fg.key}
          geometry={fg.geom}
          onPointerDown={handleDown}
          onPointerUp={(e) => handleUp(e, fg.face)}
        >
          <meshBasicMaterial transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
      {includeFloor && (
        <mesh
          position={[0, -1, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerDown={handleDown}
          onPointerUp={(e) => handleUp(e, null)}
        >
          <planeGeometry args={[28, 28]} />
          <meshBasicMaterial transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

export const Circle3DMesh = ({ center, edgePt, refPt }) => {
  const pts = useMemo(() => computeCirclePoints3D(center, edgePt, refPt, 72), [center, edgePt, refPt]);
  if (!pts) return null;
  return <Line points={pts} color="#0284c7" lineWidth={2.2} />;
};

export const TextNote3D = ({ pos, text, mounted }) => {
  const isDark = useDarkTheme();
  if (!pos || !text || !mounted) return null;
  return (
    <Html position={[pos.x, pos.y + 0.25, pos.z]} center distanceFactor={12} style={{ pointerEvents: 'none' }}>
      <div
        style={{
          background: isDark ? 'rgba(17, 34, 64, 0.94)' : 'rgba(255, 255, 255, 0.94)',
          border: isDark ? '1px solid #334155' : '1px solid #cbd5e1',
          borderRadius: '8px',
          padding: '2px 8px',
          fontSize: '12.5px',
          fontWeight: 700,
          color: isDark ? '#e2e8f0' : '#1e293b',
          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.22)',
          whiteSpace: 'nowrap',
          userSelect: 'none',
        }}
      >
        {text}
      </div>
    </Html>
  );
};

/**
 * Renders glowing SmartSnap marker + Vietnamese tooltip ONLY for the active snapped target
 * when the cursor moves close to it.
 */
export const EdgeSnapMarkers3D = ({ snapState, mounted }) => {
  if (!snapState || !snapState.activeTarget) return null;
  const target = snapState.activeTarget;

  let color = '#2563eb';
  if (target.kind === 'intersection') color = '#ef4444';
  else if (target.kind === 'midpoint') color = '#10b981';
  else if (target.kind === 'quarter') color = '#d97706';

  return (
    <group position={[target.pos.x, target.pos.y, target.pos.z]}>
      <mesh renderOrder={20}>
        <sphereGeometry args={[0.082, 18, 18]} />
        <meshBasicMaterial color={color} transparent opacity={1} depthTest={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} renderOrder={21}>
        <ringGeometry args={[0.105, 0.155, 28]} />
        <meshBasicMaterial color={color} side={THREE.DoubleSide} transparent opacity={0.92} depthTest={false} />
      </mesh>
      {mounted && (
        <Html
          position={[0, 0.24, 0]}
          center
          distanceFactor={12}
          zIndexRange={[120, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              padding: '3px 9px',
              borderRadius: '999px',
              background: '#6b1420',
              color: '#ffffff',
              border: '1px solid #6b1420',
              fontSize: '11.5px',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.2)',
              userSelect: 'none',
            }}
          >
            {target.label}
          </div>
        </Html>
      )}
    </group>
  );
};

export const ShapeEdge = ({
  edge,
  shape,
  useDashed,
  isSelectable = false,
  isSelected = false,
  onSelect,
}) => {
  const isDark = useDarkTheme();
  const solidRef = useRef();
  const dashedRef = useRef();
  const [hovered, setHovered] = useState(false);
  const downPosRef = useRef({ x: 0, y: 0 });

  const p1 = shape.vertices[edge[0]];
  const p2 = shape.vertices[edge[1]];

  const hitData = useMemo(() => {
    if (!p1 || !p2) return null;
    const len = p1.distanceTo(p2);
    if (len < 1e-4) return null;
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(p2, p1).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    // Keep clear of both vertices and custom lines
    const hitLength = Math.max(0.05, len - Math.min(0.48, len * 0.4));
    return { mid, hitLength, quat };
  }, [p1, p2]);

  const edgeFaces = useMemo(
    () => shape.faces.filter((f) => f.includes(edge[0]) && f.includes(edge[1])),
    [shape, edge]
  );

  const shapeCenter = useMemo(() => {
    const vals = Object.values(shape.vertices);
    const sum = vals.reduce((acc, v) => acc.add(v.clone()), new THREE.Vector3());
    return sum.divideScalar(vals.length);
  }, [shape]);

  const faceData = useMemo(() => {
    return edgeFaces.map((f) => {
      const pts = f.map((v) => shape.vertices[v]);
      const v1 = new THREE.Vector3().subVectors(pts[1], pts[0]);
      const v2 = new THREE.Vector3().subVectors(pts[2], pts[0]);
      let n = new THREE.Vector3().crossVectors(v1, v2).normalize();
      const faceCenter = new THREE.Vector3().add(pts[0]).add(pts[1]).add(pts[2]).divideScalar(3);
      const toFace = new THREE.Vector3().subVectors(faceCenter, shapeCenter);
      if (n.dot(toFace) < 0) n.negate();
      return { n, center: faceCenter };
    });
  }, [edgeFaces, shape, shapeCenter]);

  const pts = useMemo(
    () => (p1 && p2 ? [[p1.x, p1.y, p1.z], [p2.x, p2.y, p2.z]] : null),
    [p1, p2]
  );

  useEffect(() => {
    if (dashedRef.current) dashedRef.current.computeLineDistances();
  }, [p1, p2]);

  useFrame(({ camera }) => {
    if (!solidRef.current || !dashedRef.current) return;
    if (!useDashed) {
      solidRef.current.visible = true;
      dashedRef.current.visible = false;
      return;
    }

    let isVisible = false;
    for (const fd of faceData) {
      const camDir = new THREE.Vector3().subVectors(camera.position, fd.center);
      if (fd.n.dot(camDir) > -0.01) {
        isVisible = true;
        break;
      }
    }

    solidRef.current.visible = isVisible;
    dashedRef.current.visible = !isVisible;
  });

  if (!pts) return null;

  const isHover = isSelectable && hovered;
  const isHighlighted = isSelected || isHover;

  return (
    <group>
      {isSelectable && hitData && (
        <mesh
          position={[hitData.mid.x, hitData.mid.y, hitData.mid.z]}
          quaternion={hitData.quat}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            downPosRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            if (Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y) <= 6 && onSelect) {
              onSelect();
            }
          }}
        >
          <cylinderGeometry args={[0.1, 0.1, hitData.hitLength, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {isHighlighted && (
        <Line
          points={pts}
          color={isSelected ? '#f59e0b' : '#38bdf8'}
          lineWidth={isSelected ? 5.5 : 5}
          transparent
          opacity={isSelected ? 0.85 : 0.75}
          depthTest={false}
          renderOrder={13}
        />
      )}
      <Line ref={solidRef} points={pts} color={isSelected ? '#f59e0b' : isHover ? '#0284c7' : isDark ? '#cbd5e1' : '#475569'} lineWidth={isHighlighted ? 3 : 2} />
      <Line
        ref={dashedRef}
        points={pts}
        color={isSelected ? '#f59e0b' : isHover ? '#0284c7' : isDark ? '#94a3b8' : '#64748b'}
        lineWidth={isHighlighted ? 3 : 2}
        dashed
        dashSize={0.2}
        gapSize={0.2}
      />
    </group>
  );
};

export const CustomConnectionLine = ({
  p1,
  p2,
  shape,
  useDashed,
  isExternalLine,
  mode = 'segment',
  dashed = false,
  arrowEnd = false,
  color = '#0ea5e9',
  isSelectable = false,
  isHovered = false,
  isSelected = false,
  onSelect,
  onHoverChange,
}) => {
  const solidRef = useRef();
  const dashedRef = useRef();
  const [hovered, setHovered] = useState(false);
  const downPosRef = useRef({ x: 0, y: 0 });

  const { drawP1, drawP2, arrowQuat, arrowPos } = useMemo(() => {
    if (!p1 || !p2) return { drawP1: p1, drawP2: p2, arrowQuat: null, arrowPos: null };
    let dp1 = p1;
    let dp2 = p2;
    if (mode === 'line') {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      if (dir.lengthSq() > 1e-6) {
        dir.normalize();
        dp1 = new THREE.Vector3().copy(p1).addScaledVector(dir, -3.2);
        dp2 = new THREE.Vector3().copy(p2).addScaledVector(dir, 3.2);
      }
    } else if (mode === 'ray') {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      if (dir.lengthSq() > 1e-6) {
        dir.normalize();
        dp2 = new THREE.Vector3().copy(p2).addScaledVector(dir, 3.2);
      }
    }

    let quat = null;
    let aPos = null;
    if (arrowEnd || mode === 'vector') {
      const dir = new THREE.Vector3().subVectors(dp2, dp1);
      const len = dir.length();
      if (len > 1e-4) {
        dir.normalize();
        quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        aPos = new THREE.Vector3().copy(dp2).addScaledVector(dir, -0.09);
      }
    }

    return { drawP1: dp1, drawP2: dp2, arrowQuat: quat, arrowPos: aPos };
  }, [p1, p2, mode, arrowEnd]);

  const hitData = useMemo(() => {
    if (!drawP1 || !drawP2) return null;
    const len = drawP1.distanceTo(drawP2);
    if (len < 1e-4) return null;
    const mid = new THREE.Vector3().addVectors(drawP1, drawP2).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(drawP2, drawP1).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const hitLength = Math.max(0.05, len - Math.min(0.36, len * 0.3));
    return { mid, hitLength, quat };
  }, [drawP1, drawP2]);

  const shapeCenter = useMemo(() => {
    const vals = Object.values(shape.vertices);
    const sum = vals.reduce((acc, v) => acc.add(v.clone()), new THREE.Vector3());
    return sum.divideScalar(vals.length);
  }, [shape]);

  const facesData = useMemo(
    () => computeSegmentFacesData(p1, p2, shape, shapeCenter),
    [p1, p2, shape, shapeCenter]
  );

  const shapeTriangles = useMemo(() => buildShapeTriangles(shape), [shape]);

  const occlusionSamples = useMemo(() => {
    if (!drawP1 || !drawP2) return [];
    return [0.15, 0.35, 0.5, 0.65, 0.85].map((t) => new THREE.Vector3().lerpVectors(drawP1, drawP2, t));
  }, [drawP1, drawP2]);

  const drawPts = useMemo(
    () => (drawP1 && drawP2 ? [[drawP1.x, drawP1.y, drawP1.z], [drawP2.x, drawP2.y, drawP2.z]] : null),
    [drawP1, drawP2]
  );

  useEffect(() => {
    if (dashedRef.current) dashedRef.current.computeLineDistances();
  }, [drawP1, drawP2]);

  useFrame(({ camera }) => {
    if (!solidRef.current || !dashedRef.current) return;
    if (dashed) {
      solidRef.current.visible = false;
      dashedRef.current.visible = true;
      return;
    }
    if (!useDashed) {
      solidRef.current.visible = true;
      dashedRef.current.visible = false;
      return;
    }

    const isVisible = isSegmentVisibleFromCamera(
      camera.position,
      facesData,
      occlusionSamples,
      shapeTriangles,
      isExternalLine
    );

    solidRef.current.visible = isVisible;
    dashedRef.current.visible = !isVisible;
  });

  if (!drawPts) return null;

  const lineHovered = isSelectable && (hovered || isHovered);
  const isHighlighted = isSelected || lineHovered;
  const effectiveColor = isSelected ? '#f59e0b' : lineHovered ? '#0284c7' : color;
  const effectiveWidth = isHighlighted ? 4.8 : 3;

  return (
    <group>
      {isSelectable && hitData && (
        <mesh
          position={[hitData.mid.x, hitData.mid.y, hitData.mid.z]}
          quaternion={hitData.quat}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            if (onHoverChange) onHoverChange(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setHovered(false);
            if (onHoverChange) onHoverChange(false);
            document.body.style.cursor = 'auto';
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            downPosRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            if (Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y) <= 6 && onSelect) {
              onSelect();
            }
          }}
        >
          <cylinderGeometry args={[0.11, 0.11, hitData.hitLength, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {isHighlighted && (
        <Line
          points={drawPts}
          color={isSelected ? '#fbbf24' : '#38bdf8'}
          lineWidth={isSelected ? 7.5 : 7}
          transparent
          opacity={isSelected ? 0.5 : 0.45}
          depthTest={false}
          renderOrder={14}
        />
      )}
      <Line
        ref={solidRef}
        points={drawPts}
        color={effectiveColor}
        lineWidth={effectiveWidth}
      />
      <Line
        ref={dashedRef}
        points={drawPts}
        color={effectiveColor}
        lineWidth={dashed && !isHighlighted ? 2.2 : effectiveWidth}
        dashed
        dashSize={0.2}
        gapSize={0.12}
      />
      {arrowPos && arrowQuat && (
        <mesh position={arrowPos} quaternion={arrowQuat}>
          <coneGeometry args={[0.07, 0.2, 16]} />
          <meshBasicMaterial color={effectiveColor} />
        </mesh>
      )}
    </group>
  );
};

export const DraggableVertex = ({
  label,
  displayLabel,
  hideDot,
  showVertexDots = true,
  showPointLabels = true,
  snapEnabled = true,
  pos,
  isCustom,
  isEditing,
  edgeConstraint,
  isClickable,
  isSelected,
  selectionRole,
  selectionColor,
  onClick,
  onHoverChange,
  onDragStart,
  onDrag,
  onDragRatio,
  onDragEnd,
  mounted,
}) => {
  const isDark = useDarkTheme();
  const [hovered, setHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);
  const pointerDownPosRef = useRef({ x: 0, y: 0 });
  const lastClickTimeRef = useRef(0);
  const dragPlaneRef = useRef(new THREE.Plane());
  const intersectPointRef = useRef(new THREE.Vector3());
  const windowListenersRef = useRef({ move: null, up: null });
  const { camera, gl } = useThree();

  const isEdgePoint = Boolean(edgeConstraint && edgeConstraint.start && edgeConstraint.end);
  const canDrag = (isEditing && !isCustom) || isEdgePoint;

  const cleanupListeners = () => {
    if (windowListenersRef.current.move) {
      window.removeEventListener('pointermove', windowListenersRef.current.move);
      windowListenersRef.current.move = null;
    }
    if (windowListenersRef.current.up) {
      window.removeEventListener('pointerup', windowListenersRef.current.up);
      windowListenersRef.current.up = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupListeners();
      if (isDraggingRef.current) {
        document.body.style.cursor = 'auto';
      }
    };
  }, []);

  const handlePointerDown = (e) => {
    e.stopPropagation();
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };

    if (!canDrag) return;
    isDraggingRef.current = true;
    setIsDragging(true);
    document.body.style.cursor = 'grabbing';
    if (onDragStart) onDragStart(label);

    cleanupListeners();

    if (isEdgePoint) {
      const handleWindowPointerMove = (evt) => {
        if (!isDraggingRef.current) return;
        const rect = gl.domElement.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const mouseX = ((evt.clientX - rect.left) / rect.width) * 2 - 1;
        const mouseY = -((evt.clientY - rect.top) / rect.height) * 2 + 1;

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);
        const u = raycaster.ray.direction;
        const O = raycaster.ray.origin;
        const A = edgeConstraint.start;
        const B = edgeConstraint.end;
        const v = new THREE.Vector3().subVectors(B, A);
        const c = v.lengthSq();
        if (c < 1e-6) return;

        const b = u.dot(v);
        const w0 = new THREE.Vector3().subVectors(A, O);
        const d = u.dot(w0);
        const eDot = v.dot(w0);
        const denom = c - b * b;
        const t = denom > 1e-6 ? (b * d - eDot) / denom : (d * b - eDot) / c;
        let targetT = Math.max(-5, Math.min(5, t));

        if (snapEnabled) {
          const snapList = [-2, -1, -0.5, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1.5, 2, 3];
          for (const sp of snapList) {
            if (Math.abs(targetT - sp) < 0.04) {
              targetT = sp;
              break;
            }
          }
        }

        targetT = Math.round(targetT * 1000) / 1000;
        if (onDragRatio) onDragRatio(label, targetT);
      };

      const handleWindowPointerUp = () => {
        cleanupListeners();
        isDraggingRef.current = false;
        setIsDragging(false);
        document.body.style.cursor = 'auto';
        if (onDragEnd) onDragEnd(label);
      };

      windowListenersRef.current.move = handleWindowPointerMove;
      windowListenersRef.current.up = handleWindowPointerUp;
      window.addEventListener('pointermove', handleWindowPointerMove);
      window.addEventListener('pointerup', handleWindowPointerUp);
    } else {
      const camDir = camera.getWorldDirection(new THREE.Vector3()).negate();
      dragPlaneRef.current.setFromNormalAndCoplanarPoint(camDir, pos);

      const handleWindowPointerMove = (evt) => {
        if (!isDraggingRef.current) return;
        const rect = gl.domElement.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const mouseX = ((evt.clientX - rect.left) / rect.width) * 2 - 1;
        const mouseY = -((evt.clientY - rect.top) / rect.height) * 2 + 1;

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);
        if (raycaster.ray.intersectPlane(dragPlaneRef.current, intersectPointRef.current)) {
          if (onDrag) onDrag(intersectPointRef.current.clone());
        }
      };

      const handleWindowPointerUp = () => {
        cleanupListeners();
        isDraggingRef.current = false;
        setIsDragging(false);
        document.body.style.cursor = 'auto';
        if (onDragEnd) onDragEnd(label);
      };

      windowListenersRef.current.move = handleWindowPointerMove;
      windowListenersRef.current.up = handleWindowPointerUp;
      window.addEventListener('pointermove', handleWindowPointerMove);
      window.addEventListener('pointerup', handleWindowPointerUp);
    }
  };

  const handlePointerUp = (e) => {
    const dx = e.clientX - pointerDownPosRef.current.x;
    const dy = e.clientY - pointerDownPosRef.current.y;
    const now = Date.now();
    if (Math.hypot(dx, dy) <= 6 && isClickable && onClick) {
      if (now - lastClickTimeRef.current < 250) {
        e.stopPropagation();
        return;
      }
      lastClickTimeRef.current = now;
      e.stopPropagation();
      onClick(label);
    }
  };

  const handlePointerOver = (e) => {
    if (canDrag || isClickable) {
      e.stopPropagation();
      setHovered(true);
      if (onHoverChange) onHoverChange(label);
      document.body.style.cursor = canDrag ? 'grab' : 'pointer';
    }
  };

  const handlePointerOut = (e) => {
    if (canDrag || isClickable) {
      e.stopPropagation();
      setHovered(false);
      if (onHoverChange) onHoverChange(null);
      if (!isDraggingRef.current) document.body.style.cursor = 'auto';
    }
  };

  const canInteract = canDrag || isClickable;
  const isHoverGlow = canInteract && hovered && !isSelected;

  const baseRadius = isEdgePoint
    ? isDragging
      ? 0.085
      : hovered
        ? 0.075
        : 0.06
    : isEditing && !isCustom
      ? 0.12
      : isCustom
        ? 0.055
        : 0.06;
  const radius = isHoverGlow ? Math.max(baseRadius * 1.4, 0.085) : baseRadius;

  const color = isEdgePoint
    ? '#10b981'
    : isEditing && !isCustom
      ? hovered
        ? '#f59e0b'
        : '#2563eb'
      : isCustom
        ? '#10b981'
        : isDark
          ? '#cbd5e1'
          : '#334155';

  const shouldRenderDot = !hideDot && (showVertexDots || isSelected || hovered || isEditing || isCustom);

  return (
    <group position={[pos.x, pos.y, pos.z]}>
      {canInteract && (
        <mesh
          renderOrder={30}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
        >
          <sphereGeometry args={[0.2, 14, 14]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} depthTest={false} />
        </mesh>
      )}

      {isHoverGlow && !hideDot && (
        <mesh renderOrder={28}>
          <sphereGeometry args={[0.145, 20, 20]} />
          <meshBasicMaterial
            color={isEditing ? '#f59e0b' : '#38bdf8'}
            transparent
            opacity={0.36}
            depthWrite={false}
            depthTest={false}
          />
        </mesh>
      )}

      {shouldRenderDot && (
        <mesh>
          <sphereGeometry args={[isSelected ? radius * 1.35 : radius, 24, 24]} />
          <meshStandardMaterial
            color={
              isSelected
                ? selectionRole === 'picked'
                  ? '#f59e0b'
                  : selectionColor || '#2563eb'
                : isHoverGlow
                  ? isEditing
                    ? '#f59e0b'
                    : '#0ea5e9'
                  : color
            }
            emissive={
              isSelected
                ? selectionRole === 'picked'
                  ? '#f59e0b'
                  : selectionColor || '#2563eb'
                : isHoverGlow
                  ? isEditing
                    ? '#f59e0b'
                    : '#38bdf8'
                  : isEdgePoint
                    ? hovered || isDragging
                      ? '#34d399'
                      : '#059669'
                    : '#000000'
            }
            emissiveIntensity={
              isSelected
                ? 0.75
                : isHoverGlow
                  ? 0.85
                  : isEdgePoint
                    ? hovered || isDragging
                      ? 0.8
                      : 0.25
                    : 0
            }
          />
        </mesh>
      )}

      {isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.09, 0.14, 32]} />
          <meshBasicMaterial
            color={selectionRole === 'picked' ? '#f59e0b' : selectionColor || '#2563eb'}
            side={THREE.DoubleSide}
            transparent
            opacity={0.9}
          />
        </mesh>
      )}

      {isEdgePoint && !isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.08, 0.11, 24]} />
          <meshBasicMaterial
            color={isDragging ? '#059669' : hovered ? '#10b981' : '#34d399'}
            side={THREE.DoubleSide}
            transparent
            opacity={hovered || isDragging ? 0.85 : 0.4}
          />
        </mesh>
      )}

      {isEditing && !isCustom && !isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.15, 0.19, 32]} />
          <meshBasicMaterial color={hovered ? '#f59e0b' : '#3b82f6'} side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      )}

      {mounted && showPointLabels && (
        <Html center distanceFactor={12} zIndexRange={[100, 0]} style={{ pointerEvents: 'none' }}>
          <div
            style={{
              color: isSelected
                ? selectionRole === 'picked'
                  ? '#d97706'
                  : selectionColor || '#1d4ed8'
                : isHoverGlow
                  ? isEditing
                    ? '#d97706'
                    : '#0284c7'
                  : isEdgePoint
                    ? '#047857'
                    : isCustom
                      ? '#059669'
                      : isEditing
                        ? isDark ? '#60a5fa' : '#1d4ed8'
                        : isDark ? '#f1f5f9' : '#0f172a',
              fontWeight: 'bold',
              fontSize: isEditing ? '20px' : isCustom ? '16px' : '18px',
              fontFamily: 'serif',
              transform: 'translate(14px, 0px)',
              textShadow: isDark
                ? '1px 1px 0 #0f1f3a, -1px -1px 0 #0f1f3a, 1px -1px 0 #0f1f3a, -1px 1px 0 #0f1f3a'
                : '1px 1px 0 #fff, -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff',
              userSelect: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {displayLabel ?? label}
          </div>
        </Html>
      )}
    </group>
  );
};

export const CrossSectionMesh = ({ vertices, shapeEdges, selectedPts }) => {
  const geomData = useMemo(() => {
    if (selectedPts.length < 3) return null;
    const p1 = vertices[selectedPts[0]];
    const p2 = vertices[selectedPts[1]];
    const p3 = vertices[selectedPts[2]];
    if (!p1 || !p2 || !p3) return null;

    const n = new THREE.Vector3()
      .subVectors(p2, p1)
      .cross(new THREE.Vector3().subVectors(p3, p1))
      .normalize();
    const d = n.dot(p1);

    const pts = [];
    shapeEdges.forEach((edge) => {
      const a = vertices[edge[0]];
      const b = vertices[edge[1]];
      if (!a || !b) return;

      const da = n.dot(a) - d;
      const db = n.dot(b) - d;

      if (Math.abs(da) < 1e-4) pts.push(a.clone());
      if (Math.abs(db) < 1e-4) pts.push(b.clone());
      if (da * db < -1e-6) {
        const t = Math.abs(da) / (Math.abs(da) + Math.abs(db));
        pts.push(new THREE.Vector3().lerpVectors(a, b, t));
      }
    });

    const uniquePts = [];
    pts.forEach((pt) => {
      if (!uniquePts.some((u) => u.distanceTo(pt) < 0.01)) {
        uniquePts.push(pt);
      }
    });

    if (uniquePts.length < 3) return null;

    const center = new THREE.Vector3();
    uniquePts.forEach((p) => center.add(p));
    center.divideScalar(uniquePts.length);

    const u = new THREE.Vector3().subVectors(uniquePts[0], center).normalize();
    const w = new THREE.Vector3().crossVectors(n, u).normalize();

    uniquePts.sort((a, b) => {
      const da = new THREE.Vector3().subVectors(a, center);
      const db = new THREE.Vector3().subVectors(b, center);
      return Math.atan2(da.dot(w), da.dot(u)) - Math.atan2(db.dot(w), db.dot(u));
    });

    const geom = new THREE.BufferGeometry().setFromPoints(uniquePts);
    const indices = [];
    for (let i = 1; i < uniquePts.length - 1; i++) {
      indices.push(0, i, i + 1);
    }
    geom.setIndex(indices);
    geom.computeVertexNormals();

    return { geom, pts: uniquePts };
  }, [vertices, shapeEdges, selectedPts]);

  if (!geomData) return null;
  const linePts = [...geomData.pts, geomData.pts[0]];

  return (
    <group>
      <mesh geometry={geomData.geom}>
        <meshBasicMaterial color="#10b981" transparent opacity={0.38} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Line points={linePts} color="#059669" lineWidth={3.5} />
    </group>
  );
};

const SvgDraggableLabel = ({ label, x, y, svgRef }) => {
  const [offset, setOffset] = useState({ x: 0, y: -22 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef(null);

  return (
    <g
      transform={`translate(${x + offset.x}, ${y + offset.y})`}
      style={{ cursor: isDragging ? 'grabbing' : 'grab', userSelect: 'none' }}
      onPointerDown={(e) => {
        e.stopPropagation();
        setIsDragging(true);
        dragRef.current = { sx: e.clientX, sy: e.clientY, ox: offset.x, oy: offset.y };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!isDragging || !dragRef.current) return;
        e.stopPropagation();
        const k = svgRef.current?.getScreenCTM()?.a || 1;
        setOffset({
          x: dragRef.current.ox + (e.clientX - dragRef.current.sx) / k,
          y: dragRef.current.oy + (e.clientY - dragRef.current.sy) / k,
        });
      }}
      onPointerUp={(e) => {
        if (!isDragging) return;
        e.stopPropagation();
        setIsDragging(false);
        dragRef.current = null;
      }}
    >
      <circle cx="0" cy="0" r="20" fill="transparent" />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="18"
        fontWeight="bold"
        fontFamily="serif"
        fill="var(--text-primary, #1e293b)"
        stroke="var(--surface-color, white)"
        strokeWidth="4"
        paintOrder="stroke"
      >
        {label}
      </text>
    </g>
  );
};

export const Plane2DViewer = ({
  planeLabels,
  vertices,
  connections = [],
  shapeEdges = [],
  customPoints = [],
  onClose,
}) => {
  const isDark = useDarkTheme();
  const palette = getInteractivePalette(isDark);
  const [rotationZ, setRotationZ] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const svgRef = useRef(null);
  const panStart = useRef(null);

  const points2D = useMemo(() => {
    const p1 = vertices[planeLabels[0]];
    const p2 = vertices[planeLabels[1]];
    let p3 = vertices[planeLabels[2]];
    if (!p1 || !p2 || !p3) return [];

    const xAxis = new THREE.Vector3().subVectors(p2, p1);
    if (xAxis.lengthSq() < 1e-6) return [];
    xAxis.normalize();

    let v13 = new THREE.Vector3().subVectors(p3, p1);
    let normal = new THREE.Vector3().crossVectors(xAxis, v13);
    if (normal.lengthSq() < 1e-6 && planeLabels.length > 3) {
      for (let i = 3; i < planeLabels.length; i++) {
        const altP = vertices[planeLabels[i]];
        if (altP) {
          v13 = new THREE.Vector3().subVectors(altP, p1);
          normal = new THREE.Vector3().crossVectors(xAxis, v13);
          if (normal.lengthSq() > 1e-6) {
            p3 = altP;
            break;
          }
        }
      }
    }
    if (normal.lengthSq() < 1e-6) return [];
    normal.normalize();

    const yAxis = new THREE.Vector3().crossVectors(normal, xAxis).normalize();
    const plane = new THREE.Plane().setFromCoplanarPoints(p1, p2, p3);

    const pts = [];
    for (const [label, pt] of Object.entries(vertices)) {
      if (pt && !label.startsWith('_neg_') && Math.abs(plane.distanceToPoint(pt)) < 0.05) {
        const v = new THREE.Vector3().subVectors(pt, p1);
        pts.push({ label, x: v.dot(xAxis), y: v.dot(yAxis) });
      }
    }
    return pts;
  }, [planeLabels, vertices]);

  const { centeredPoints, maxRadius } = useMemo(() => {
    if (points2D.length < 3) return { centeredPoints: [], maxRadius: 1 };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    points2D.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const centered = points2D.map((p) => ({ label: p.label, x: p.x - cx, y: p.y - cy }));
    const radius = Math.max(...centered.map((p) => Math.hypot(p.x, p.y)), 0.0001);
    return { centeredPoints: centered, maxRadius: radius };
  }, [points2D]);

  const toScreen = useCallback(
    (x, y) => {
      const base = 220 / maxRadius;
      const a = (rotationZ * Math.PI) / 180;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const rx = x * cos - y * sin;
      const ry = x * sin + y * cos;
      return { sx: rx * base * zoom + pan.x, sy: -ry * base * zoom + pan.y };
    },
    [maxRadius, rotationZ, zoom, pan]
  );

  const screenPosMap = useMemo(() => {
    const map = {};
    centeredPoints.forEach((p) => {
      map[p.label] = toScreen(p.x, p.y);
    });
    return map;
  }, [centeredPoints, toScreen]);

  const facePolygonPts = useMemo(() => {
    const facePoints = centeredPoints.filter((p) => planeLabels.includes(p.label));
    if (facePoints.length < 3) return [];
    const fcx = facePoints.reduce((acc, p) => acc + p.x, 0) / facePoints.length;
    const fcy = facePoints.reduce((acc, p) => acc + p.y, 0) / facePoints.length;
    const sorted = [...facePoints].sort(
      (a, b) => Math.atan2(a.y - fcy, a.x - fcx) - Math.atan2(b.y - fcy, b.x - fcx)
    );
    return sorted.map((p) => screenPosMap[p.label]).filter(Boolean);
  }, [centeredPoints, planeLabels, screenPosMap]);

  const planeLines = useMemo(() => {
    const lineMap = new Map();
    const addLine = (u, v, style) => {
      if (!u || !v || u === v) return;
      if (!screenPosMap[u] || !screenPosMap[v]) return;
      const key = [u, v].sort().join('-');
      if (!lineMap.has(key) || style === 'connection') {
        lineMap.set(key, { u, v, p1: screenPosMap[u], p2: screenPosMap[v], style });
      }
    };

    const facePoints = centeredPoints.filter((p) => planeLabels.includes(p.label));
    if (facePoints.length >= 3) {
      const fcx = facePoints.reduce((acc, p) => acc + p.x, 0) / facePoints.length;
      const fcy = facePoints.reduce((acc, p) => acc + p.y, 0) / facePoints.length;
      const sorted = [...facePoints].sort(
        (a, b) => Math.atan2(a.y - fcy, a.x - fcx) - Math.atan2(b.y - fcy, b.x - fcx)
      );
      for (let i = 0; i < sorted.length; i++) {
        addLine(sorted[i].label, sorted[(i + 1) % sorted.length].label, 'planeEdge');
      }
    }

    (shapeEdges || []).forEach(([u, v]) => addLine(u, v, 'shapeEdge'));
    (connections || []).forEach(([u, v]) => addLine(u, v, 'connection'));
    (customPoints || []).forEach((cp) => {
      if (cp.type === 'intersection') {
        if (cp.line1?.length === 2) addLine(cp.line1[0], cp.line1[1], 'connection');
        if (cp.line2?.length === 2) addLine(cp.line2[0], cp.line2[1], 'connection');
      } else if (
        !cp.type &&
        cp.edge?.length === 2 &&
        typeof cp.ratio === 'number' &&
        (cp.ratio < -0.001 || cp.ratio > 1.001)
      ) {
        const anchor = cp.ratio < 0 ? cp.edge[0] : cp.edge[1];
        addLine(cp.label, anchor, 'connection');
      }
    });

    return Array.from(lineMap.values());
  }, [screenPosMap, centeredPoints, planeLabels, shapeEdges, connections, customPoints]);

  if (points2D.length < 3) return null;

  const modalContent = (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999999,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        pointerEvents: 'auto',
      }}
    >
      <div
        style={{
          backgroundColor: 'var(--surface-color, white)',
          border: '1px solid var(--border-color, #e2e8f0)',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          width: '100%',
          maxWidth: '896px',
          height: '80vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            backgroundColor: 'var(--surface-raised, #f8fafc)',
            borderBottom: '1px solid var(--border-color, #e2e8f0)',
            padding: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            zIndex: 10,
          }}
        >
          <h3 style={{ margin: 0, fontWeight: 'bold', color: 'var(--text-primary, #1e293b)', fontSize: '18px' }}>
            Mặt phẳng ({planeLabels.join(', ')})
          </h3>
          <button
            onClick={onClose}
            style={{
              padding: '8px',
              background: 'transparent',
              border: 'none',
              borderRadius: '50%',
              cursor: 'pointer',
              color: 'var(--text-secondary, #64748b)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg style={{ width: '24px', height: '24px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div
          style={{
            flex: 1,
            position: 'relative',
            background: isDark ? palette.canvasBg : 'linear-gradient(to bottom right, #f8fafc, #f1f5f9)',
          }}
        >
          <svg
            ref={svgRef}
            viewBox="-400 -300 800 600"
            style={{ width: '100%', height: '100%', touchAction: 'none', cursor: 'move' }}
            onWheel={(e) => setZoom((z) => Math.min(5, Math.max(0.3, z * (e.deltaY < 0 ? 1.1 : 0.9))))}
            onPointerDown={(e) => {
              panStart.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!panStart.current) return;
              const k = svgRef.current?.getScreenCTM()?.a || 1;
              setPan({
                x: panStart.current.px + (e.clientX - panStart.current.x) / k,
                y: panStart.current.py + (e.clientY - panStart.current.y) / k,
              });
            }}
            onPointerUp={() => {
              panStart.current = null;
            }}
            onPointerCancel={() => {
              panStart.current = null;
            }}
          >
            {facePolygonPts.length >= 3 && (
              <polygon
                points={facePolygonPts.map((p) => `${p.sx},${p.sy}`).join(' ')}
                fill="#bfdbfe"
                fillOpacity="0.45"
                stroke="#3b82f6"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            )}

            {planeLines.map((line, idx) => (
              <line
                key={`line-${line.u}-${line.v}-${idx}`}
                x1={line.p1.sx}
                y1={line.p1.sy}
                x2={line.p2.sx}
                y2={line.p2.sy}
                stroke={
                  line.style === 'connection' ? '#38bdf8' : line.style === 'shapeEdge' ? (isDark ? '#94a3b8' : '#475569') : '#3b82f6'
                }
                strokeWidth={line.style === 'connection' ? 2.5 : 2}
                strokeDasharray={line.style === 'connection' ? '6 4' : undefined}
                strokeLinecap="round"
              />
            ))}

            {centeredPoints.map((p) => {
              const sp = screenPosMap[p.label];
              if (!sp) return null;
              return <circle key={`dot-${p.label}`} cx={sp.sx} cy={sp.sy} r="6" fill={isDark ? '#e2e8f0' : '#1e293b'} />;
            })}

            {centeredPoints.map((p) => {
              const sp = screenPosMap[p.label];
              if (!sp) return null;
              return <SvgDraggableLabel key={`lbl-${p.label}`} label={p.label} x={sp.sx} y={sp.sy} svgRef={svgRef} />;
            })}
          </svg>
          <div
            style={{
              position: 'absolute',
              bottom: '16px',
              left: 0,
              right: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                pointerEvents: 'auto',
                background: isDark ? 'rgba(17, 34, 64, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                padding: '12px 24px',
                borderRadius: '16px',
                boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                border: '1px solid var(--border-color, #e2e8f0)',
              }}
            >
              <label style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-primary, #334155)' }}>Góc xoay:</label>
              <input
                type="range"
                min="-180"
                max="180"
                value={rotationZ}
                onChange={(e) => setRotationZ(Number(e.target.value))}
                style={{ cursor: 'pointer' }}
              />
              <span style={{ fontSize: '14px', color: 'var(--text-secondary, #64748b)', minWidth: '40px', textAlign: 'right' }}>
                {rotationZ}°
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return renderFullscreenPortal(modalContent);
};

const extendPreviewSegment = (p1, p2, extendStart = 0, extendEnd = 0) => {
  if (!p1 || !p2) return null;
  const dir = new THREE.Vector3().subVectors(p2, p1);
  if (dir.length() < 0.02) return null;
  dir.normalize();
  return [
    extendStart ? new THREE.Vector3().copy(p1).addScaledVector(dir, -extendStart) : p1.clone(),
    extendEnd ? new THREE.Vector3().copy(p2).addScaledVector(dir, extendEnd) : p2.clone(),
  ];
};

const PREVIEW_TOOLS = new Set([
  'segment-2pt',
  'line-2pt',
  'ray-2pt',
  'vector-2pt',
  'midpoint',
  'polygon-free',
  'plane-select',
  'parallel-line',
  'perp-line',
  'perp-segment',
  'perp-plane',
  'projection',
  'intersection',
  'reflect-axis',
  'translate-vec',
]);

/**
 * Interactive 3D rubber-band preview line shown after picking initial point(s)
 * in line, ray, vector, parallel, perpendicular, intersection, polygon, and plane tools.
 */
export const RubberBandPreview3D = ({
  activeTool,
  pickedPoints,
  activeSelection,
  activeVertices,
  hoveredVertex,
  hoveredEdgeSnapPos,
}) => {
  const { camera, gl } = useThree();
  const [freeCursorPos, setFreeCursorPos] = useState(null);

  const anchorPos = useMemo(() => {
    if (!PREVIEW_TOOLS.has(activeTool)) return null;
    if (activeTool === 'plane-select') {
      if (!activeSelection || activeSelection.length === 0 || activeSelection.length >= 3) return null;
      return activeVertices[activeSelection[activeSelection.length - 1]] || null;
    }
    if (!pickedPoints || pickedPoints.length === 0) return null;
    // Wait until line anchor A exists for tools where P is first and A,B define target line
    if (
      (activeTool === 'parallel-line' ||
        activeTool === 'perp-line' ||
        activeTool === 'perp-segment' ||
        activeTool === 'perp-plane' ||
        activeTool === 'projection' ||
        activeTool === 'reflect-axis' ||
        activeTool === 'translate-vec') &&
      pickedPoints.length < 2
    ) {
      return null;
    }
    return activeVertices[pickedPoints[pickedPoints.length - 1]] || null;
  }, [activeTool, pickedPoints, activeSelection, activeVertices]);

  useEffect(() => {
    if (!anchorPos || !gl?.domElement) return undefined;
    const dom = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane();
    const hit = new THREE.Vector3();

    const onMove = (evt) => {
      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const mouseX = ((evt.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((evt.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);
      const camDir = camera.getWorldDirection(new THREE.Vector3()).negate();
      plane.setFromNormalAndCoplanarPoint(camDir, anchorPos);
      if (raycaster.ray.intersectPlane(plane, hit)) {
        setFreeCursorPos(hit.clone());
      }
    };

    const onLeave = () => setFreeCursorPos(null);

    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerleave', onLeave);
    return () => {
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerleave', onLeave);
    };
  }, [anchorPos, camera, gl]);

  if (!anchorPos) return null;

  const snappedPos = (hoveredVertex && activeVertices[hoveredVertex]) || hoveredEdgeSnapPos || null;
  const hasSnap = Boolean(snappedPos);
  const targetPos = snappedPos || freeCursorPos;
  if (!targetPos) return null;

  const lineOpacity = hasSnap ? 0.65 : 0.38;
  const lineWidth = hasSnap ? 2.4 : 1.7;
  const lines = [];
  const dots = [];

  if (
    activeTool === 'segment-2pt' ||
    activeTool === 'line-2pt' ||
    activeTool === 'ray-2pt' ||
    activeTool === 'vector-2pt' ||
    activeTool === 'midpoint'
  ) {
    const p1 = activeVertices[pickedPoints[0]];
    const extStart = activeTool === 'line-2pt' ? 3.2 : 0;
    const extEnd = activeTool === 'line-2pt' || activeTool === 'ray-2pt' ? 3.2 : 0;
    const seg = extendPreviewSegment(p1, targetPos, extStart, extEnd);
    if (seg) {
      lines.push({ pts: seg, color: activeTool === 'vector-2pt' ? '#7c3aed' : '#0ea5e9' });
      if (activeTool === 'midpoint') {
        dots.push({ pos: new THREE.Vector3().lerpVectors(p1, targetPos, 0.5), color: '#10b981' });
      }
    }
  } else if (activeTool === 'polygon-free') {
    const lastPt = activeVertices[pickedPoints[pickedPoints.length - 1]];
    const seg = extendPreviewSegment(lastPt, targetPos);
    if (seg) lines.push({ pts: seg, color: '#ea580c' });
    if (pickedPoints.length >= 2) {
      const firstPt = activeVertices[pickedPoints[0]];
      const closeSeg = extendPreviewSegment(targetPos, firstPt);
      if (closeSeg) lines.push({ pts: closeSeg, color: '#ea580c' });
    }
  } else if (activeTool === 'plane-select' && activeSelection) {
    if (activeSelection.length === 1) {
      const p0 = activeVertices[activeSelection[0]];
      const seg = extendPreviewSegment(p0, targetPos);
      if (seg) lines.push({ pts: seg, color: '#2563eb' });
    } else if (activeSelection.length === 2) {
      const p0 = activeVertices[activeSelection[0]];
      const p1 = activeVertices[activeSelection[1]];
      const s0 = extendPreviewSegment(p0, targetPos);
      const s1 = extendPreviewSegment(p1, targetPos);
      if (s0) lines.push({ pts: s0, color: '#2563eb' });
      if (s1) lines.push({ pts: s1, color: '#2563eb' });
    }
  } else if (activeTool === 'intersection') {
    if (pickedPoints.length === 1) {
      const seg = extendPreviewSegment(activeVertices[pickedPoints[0]], targetPos, 2.2, 2.2);
      if (seg) lines.push({ pts: seg, color: '#dc2626' });
    } else if (pickedPoints.length === 2) {
      const seg1 = extendPreviewSegment(activeVertices[pickedPoints[0]], activeVertices[pickedPoints[1]], 1.5, 1.5);
      if (seg1) lines.push({ pts: seg1, color: '#f59e0b' });
    } else if (pickedPoints.length === 3) {
      const seg1 = extendPreviewSegment(activeVertices[pickedPoints[0]], activeVertices[pickedPoints[1]], 1.5, 1.5);
      const seg2 = extendPreviewSegment(activeVertices[pickedPoints[2]], targetPos, 2.2, 2.2);
      if (seg1) lines.push({ pts: seg1, color: '#f59e0b' });
      if (seg2) lines.push({ pts: seg2, color: '#dc2626' });
    }
  } else if (
    (activeTool === 'parallel-line' ||
      activeTool === 'perp-line' ||
      activeTool === 'perp-segment' ||
      activeTool === 'projection' ||
      activeTool === 'reflect-axis' ||
      activeTool === 'translate-vec') &&
    pickedPoints.length === 2
  ) {
    const pP = activeVertices[pickedPoints[0]];
    const pA = activeVertices[pickedPoints[1]];
    const dirSeg = extendPreviewSegment(pA, targetPos);
    if (dirSeg) lines.push({ pts: dirSeg, color: '#64748b' });

    if (pP && pA && pA.distanceTo(targetPos) > 0.02) {
      if (activeTool === 'parallel-line') {
        const dir = new THREE.Vector3().subVectors(targetPos, pA).normalize();
        lines.push({
          pts: [
            new THREE.Vector3().copy(pP).addScaledVector(dir, -2.8),
            new THREE.Vector3().copy(pP).addScaledVector(dir, 2.8),
          ],
          color: '#0284c7',
        });
      } else if (activeTool === 'perp-line' || activeTool === 'perp-segment' || activeTool === 'projection') {
        const ab = new THREE.Vector3().subVectors(targetPos, pA);
        const lenSq = ab.lengthSq();
        if (lenSq > 1e-6) {
          const tProj = new THREE.Vector3().subVectors(pP, pA).dot(ab) / lenSq;
          const foot = new THREE.Vector3().copy(pA).addScaledVector(ab, tProj);
          if (activeTool !== 'projection') {
            const perpSeg = extendPreviewSegment(pP, foot, 0, 0);
            if (perpSeg) lines.push({ pts: perpSeg, color: '#dc2626' });
          }
          dots.push({ pos: foot, color: activeTool === 'projection' ? '#10b981' : '#dc2626' });
        }
      }
    }
  } else if (activeTool === 'perp-plane' && (pickedPoints.length === 2 || pickedPoints.length === 3)) {
    const pP = activeVertices[pickedPoints[0]];
    const pA = activeVertices[pickedPoints[1]];
    if (pickedPoints.length === 2) {
      const seg = extendPreviewSegment(pA, targetPos);
      if (seg) lines.push({ pts: seg, color: '#64748b' });
    } else {
      const pB = activeVertices[pickedPoints[2]];
      const sAB = extendPreviewSegment(pA, pB);
      const sBC = extendPreviewSegment(pB, targetPos);
      const sCA = extendPreviewSegment(targetPos, pA);
      if (sAB) lines.push({ pts: sAB, color: '#64748b' });
      if (sBC) lines.push({ pts: sBC, color: '#64748b' });
      if (sCA) lines.push({ pts: sCA, color: '#64748b' });
      if (pP && pA && pB) {
        const ab = new THREE.Vector3().subVectors(pB, pA);
        const ac = new THREE.Vector3().subVectors(targetPos, pA);
        const normal = new THREE.Vector3().crossVectors(ab, ac);
        const lenSq = normal.lengthSq();
        if (lenSq > 1e-6) {
          const ap = new THREE.Vector3().subVectors(pP, pA);
          const tNorm = ap.dot(normal) / lenSq;
          const foot = new THREE.Vector3().copy(pP).addScaledVector(normal, -tNorm);
          const perpSeg = extendPreviewSegment(pP, foot, 0, 0);
          if (perpSeg) lines.push({ pts: perpSeg, color: '#dc2626' });
          dots.push({ pos: foot, color: '#dc2626' });
        }
      }
    }
  }

  if (lines.length === 0) return null;

  return (
    <group>
      {lines.map((l, idx) => (
        <Line
          key={`rb-line-${idx}`}
          points={l.pts}
          color={l.color}
          lineWidth={lineWidth}
          dashed
          dashSize={0.18}
          gapSize={0.12}
          transparent
          opacity={lineOpacity}
          depthTest={false}
          renderOrder={12}
        />
      ))}
      {hasSnap && (
        <mesh position={[targetPos.x, targetPos.y, targetPos.z]} renderOrder={13}>
          <sphereGeometry args={[0.065, 14, 14]} />
          <meshBasicMaterial color="#0ea5e9" transparent opacity={0.55} depthTest={false} />
        </mesh>
      )}
      {dots.map((d, idx) => (
        <mesh key={`rb-dot-${idx}`} position={[d.pos.x, d.pos.y, d.pos.z]} renderOrder={13}>
          <sphereGeometry args={[0.06, 14, 14]} />
          <meshBasicMaterial color={d.color} transparent opacity={0.65} depthTest={false} />
        </mesh>
      ))}
    </group>
  );
};
