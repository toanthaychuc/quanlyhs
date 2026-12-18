import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { RotateCw } from 'lucide-react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import { CanvasResizeSync } from './CanvasResizeSync';
import { useRole } from '../../context/RoleContext';
import { getSetting, saveSetting } from '../../services/settingService';
import './SpaceGeometry3D.css';
import { useDarkTheme, getInteractivePalette } from '../../hooks/useDarkTheme';
import { InteractiveEdge } from './InteractiveEdge';
import {
  EdgePointModal,
  IntersectionModal,
  PerpendicularModal,
  PointNameModal,
  TextNoteModal,
  TransformParamModal,
} from './GeometryModals';
import { CanvasInstructionBar, SELECTION_SLOT_COLORS } from './CanvasInstructionBar';
import {
  PARALLEL_SHAPE_CATEGORIES,
  PARALLEL_SHAPES,
} from './spaceGeometry/parallelShapesData';
import {
  PERPENDICULAR_SHAPE_CATEGORIES,
  PERPENDICULAR_SHAPES,
  getInitialPerpConstructions,
} from './spaceGeometry/perpendicularShapesData';
import {
  formatRatioBadge,
  parseMathRatio,
  getLinesIntersection,
  getPlanesIntersection,
  computeSnapOnEdge,
  findExistingVertexAtPos,
  computeParallelogram4thPoint,
  computeAngleBisectorPoint,
  computeCircumcircle3D,
  computeReflectAcrossLine3D,
  computeReflectAcrossPoint3D,
  computeInvertAcrossCircle3D,
  computeRotatePoint3D,
  computeTranslatePoint3D,
  computeHomothetyPoint3D,
  projectPointOntoSegment,
  projectPointOntoPlane,
  isPointCoplanar,
} from './spaceGeometry/spaceGeometryMath';
import { ChalkFlowConstructionDock } from './spaceGeometry/ChalkFlowConstructionDock';
import { CONSTRUCTION_3D_TOOL_META } from './spaceGeometry/chalkFlowToolsMeta';
import { ConstructionMiniIcon } from './spaceGeometry/ChalkFlowIcons';
import {
  ShapeHierarchySelect,
  PlaneMesh,
  IntersectionPoint,
  RightAngleSymbol,
  AngleArcSymbol,
  Circle3DMesh,
  CustomPolygonMesh,
  TextNote3D,
  EdgeSnapMarkers3D,
  ShapeEdge,
  CustomConnectionLine,
  DraggableVertex,
  RubberBandPreview3D,
  CrossSectionMesh,
  Plane2DViewer,
} from './spaceGeometry/SpaceGeometryPrimitives';

const createInitialTabState = (tabId) => {
  const defaultShape = tabId === 'perpendicular' ? 'quad_sa_parallelogram' : 'quad_parallelogram';
  const initPerp = tabId === 'perpendicular' ? getInitialPerpConstructions(defaultShape) : null;
  return {
    selectedShape: defaultShape,
    swapVertices: false,
    customVerticesMap: {},
    selectedEditPoint: 'S',
    selections: [[], [], [], []],
    showCrossSection: false,
    customPoints: initPerp ? initPerp.customPoints : [],
    connections: initPerp ? initPerp.connections : [],
    customPolygons: [],
    customRightAngles: initPerp ? initPerp.customRightAngles : [],
    customAngles: [],
    customCircles: [],
    customTexts: [],
  };
};

const normalizeConn = (c) => {
  if (Array.isArray(c)) {
    return { from: c[0], to: c[1], mode: 'segment', dashed: false, arrowEnd: false, color: '#0ea5e9' };
  }
  return {
    from: c.from,
    to: c.to,
    mode: c.mode || 'segment',
    dashed: Boolean(c.dashed),
    arrowEnd: Boolean(c.arrowEnd),
    color: c.color || '#0ea5e9',
  };
};

const EDGE_POINT_PLACEMENT_TOOLS = new Set([
  'point',
  'point-on-object',
  'point-on-line',
  'midpoint',
]);

const EDGE_SNAP_TOOLS = new Set([
  'point',
  'point-on-object',
  'point-on-line',
  'midpoint',
  'segment-2pt',
  'line-2pt',
  'ray-2pt',
  'vector-2pt',
  'parallelogram-4th',
  'parallel-line',
  'perp-line',
  'perp-segment',
  'perp-plane',
  'projection',
  'intersection',
  'angle-bisector',
  'angle-bisector-segment',
  'plane-select',
  'polygon-free',
  'circle-center-pt',
  'circumcircle',
  'right-angle-mark',
  'angle-mark',
  'angle-double',
  'equal-angle-mark',
  'angle-double-tick',
  'fixed-angle',
  'reflect-axis',
  'reflect-center',
  'reflect-circle',
  'rotate-pt',
  'translate-vec',
  'homothety-pt',
  'text-with-number',
]);

const VERTEX_CLICKABLE_TOOLS = new Set([
  'plane-select',
  'polygon-free',
  'segment-2pt',
  'line-2pt',
  'ray-2pt',
  'vector-2pt',
  'midpoint',
  'parallelogram-4th',
  'parallel-line',
  'perp-line',
  'perp-segment',
  'perp-plane',
  'projection',
  'intersection',
  'angle-bisector',
  'angle-bisector-segment',
  'circle-center-pt',
  'circumcircle',
  'right-angle-mark',
  'angle-mark',
  'angle-double',
  'equal-angle-mark',
  'angle-double-tick',
  'fixed-angle',
  'reflect-axis',
  'reflect-center',
  'reflect-circle',
  'rotate-pt',
  'translate-vec',
  'homothety-pt',
  'text-with-number',
]);

const compactSelectionsList = (sels) => {
  const nonEmpty = (sels || []).filter((s) => Array.isArray(s) && s.length > 0);
  while (nonEmpty.length < 4) nonEmpty.push([]);
  return nonEmpty.slice(0, 4);
};

const SpaceGeometry3D = ({ defaultTab = 'parallel' }) => {
  const isDark = useDarkTheme();
  const palette = getInteractivePalette(isDark);
  const [mounted, setMounted] = useState(false);
  const controlsRef = useRef(null);

  const [activeTab, setActiveTab] = useState(defaultTab === 'perpendicular' ? 'perpendicular' : 'parallel');
  const [tabStates, setTabStates] = useState(() => ({
    parallel: createInitialTabState('parallel'),
    perpendicular: createInitialTabState('perpendicular'),
  }));

  const currentTabState = tabStates[activeTab];
  const updateTabState = useCallback(
    (updater) => {
      setTabStates((prev) => ({
        ...prev,
        [activeTab]: typeof updater === 'function' ? updater(prev[activeTab]) : { ...prev[activeTab], ...updater },
      }));
    },
    [activeTab]
  );

  const activeCategories = activeTab === 'perpendicular' ? PERPENDICULAR_SHAPE_CATEGORIES : PARALLEL_SHAPE_CATEGORIES;
  const activeShapesDict = activeTab === 'perpendicular' ? PERPENDICULAR_SHAPES : PARALLEL_SHAPES;
  const shape = activeShapesDict[currentTabState.selectedShape] || Object.values(activeShapesDict)[0];

  const {
    selectedShape,
    swapVertices,
    customVerticesMap,
    selectedEditPoint,
    selections,
    showCrossSection,
    customPoints,
    connections,
    customPolygons,
    customRightAngles,
    customAngles,
    customCircles,
    customTexts,
  } = currentTabState;

  const [activeTool, setActiveTool] = useState('move-point');
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [dockOptions, setDockOptions] = useState({
    autoDashed: true,
    showVertexDots: true,
    showPointLabels: true,
    promptPointLabel: true,
  });

  const [isEditingPoints, setIsEditingPoints] = useState(false);
  const [isDraggingVertex, setIsDraggingVertex] = useState(false);
  const [view2DPlane, setView2DPlane] = useState(null);

  // Transient Canvas Direct Manipulation States
  const [activeSelectionSlot, setActiveSelectionSlot] = useState(0);
  const [pickedPoints, setPickedPoints] = useState([]);
  const [hoveredEdgeSnap, setHoveredEdgeSnap] = useState(null);
  const [hoveredVertex, setHoveredVertex] = useState(null);
  const [hoveredParallelLabel, setHoveredParallelLabel] = useState(null);
  const [selectedObject, setSelectedObject] = useState(null);
  const handleVertexHoverChange = useCallback((lbl) => setHoveredVertex(lbl), []);

  // Modals
  const [edgePointModal, setEdgePointModal] = useState({ isOpen: false, edge: null, initialRatio: null });
  const [intersectionModal, setIntersectionModal] = useState({ isOpen: false, line1: null, line2: null });
  const [perpModal, setPerpModal] = useState({
    isOpen: false,
    point: null,
    targetLine: null,
    targetPlane: null,
    lineMode: 'segment',
  });
  const [textNoteModal, setTextNoteModal] = useState({ isOpen: false, targetLabel: null, pos: null });
  const [pointNameModal, setPointNameModal] = useState({
    isOpen: false,
    title: 'Đặt tên điểm mới',
    subtitle: '',
    defaultLabel: 'M',
    onConfirm: null,
  });
  const [transformModal, setTransformModal] = useState({
    isOpen: false,
    kind: null, // 'rotate-pt' | 'homothety-pt' | 'fixed-angle'
    pts: [],
    title: '',
    promptLabel: '',
    defaultValue: '60',
    presets: [],
  });

  // Sidebar quick-form inputs
  const [newPointLabel, setNewPointLabel] = useState('');
  const [newPointEdge, setNewPointEdge] = useState('');
  const [ratioNum, setRatioNum] = useState(1);
  const [ratioDen, setRatioDen] = useState(2);
  const [pointPlacement, setPointPlacement] = useState('inside');
  const [connectP1, setConnectP1] = useState('');
  const [connectP2, setConnectP2] = useState('');
  const [parallelPoint, setParallelPoint] = useState('');
  const [parallelLine, setParallelLine] = useState('');
  const [parallelLabel, setParallelLabel] = useState('');
  const [interLine1, setInterLine1] = useState('');
  const [interLine2, setInterLine2] = useState('');
  const [newInterLabel, setNewInterLabel] = useState('');
  const [suggestedInterLabel, setSuggestedInterLabel] = useState('O');
  const [perpLineP1, setPerpLineP1] = useState('');
  const [perpLineP2, setPerpLineP2] = useState('');
  const [perpTargetLine, setPerpTargetLine] = useState('');
  const [perpPoint, setPerpPoint] = useState('');

  // Toast
  const [actionToast, setActionToast] = useState(null);
  const toastTimeoutRef = useRef(null);
  const showToast = useCallback((msg) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setActionToast(msg);
    toastTimeoutRef.current = setTimeout(() => setActionToast(null), 2600);
  }, []);

  const handleSelectTool = useCallback(
    (toolId) => {
      setActiveTool(toolId);
      setPickedPoints([]);
      setHoveredEdgeSnap(null);
      setHoveredVertex(null);
      setHoveredParallelLabel(null);
      setSelectedObject(null);
      if (toolId !== 'plane-select') {
        updateTabState((prev) => {
          const hasIncomplete = prev.selections.some((s) => s.length > 0 && s.length < 3);
          if (!hasIncomplete) return prev;
          const cleaned = compactSelectionsList(prev.selections.map((s) => (s.length >= 3 ? s : [])));
          return { ...prev, selections: cleaned };
        });
        setActiveSelectionSlot((prevSlot) => {
          const nextFormedCount = (currentTabState.selections || []).filter((s) => s.length >= 3).length;
          return prevSlot < nextFormedCount ? prevSlot : Math.max(0, nextFormedCount - 1);
        });
      }
    },
    [currentTabState.selections, updateTabState]
  );

  const handleSwitchTab = useCallback(
    (nextTab) => {
      setActiveTab(nextTab);
      setActiveSelectionSlot(0);
      setPickedPoints([]);
      setHoveredEdgeSnap(null);
      setHoveredVertex(null);
      setHoveredParallelLabel(null);
      setSelectedObject(null);
    },
    []
  );

  const resetView = () => {
    const controls = controlsRef.current;
    if (controls) {
      controls.object.position.set(0, 4.5, 10.5);
      controls.target.set(0, 0.5, 0);
      controls.update();
    }
    updateTabState({ customVerticesMap: {} });
  };

  const handleSelectShape = (nextShapeId) => {
    const nextShapeObj = activeShapesDict[nextShapeId] || Object.values(activeShapesDict)[0];
    const initPerp = activeTab === 'perpendicular' ? getInitialPerpConstructions(nextShapeId) : null;
    updateTabState({
      selectedShape: nextShapeId,
      swapVertices: false,
      customVerticesMap: {},
      selectedEditPoint: nextShapeObj?.labels?.[0] || 'S',
      selections: [[], [], [], []],
      showCrossSection: false,
      customPoints: initPerp ? initPerp.customPoints : [],
      connections: initPerp ? initPerp.connections : [],
      customPolygons: [],
      customRightAngles: initPerp ? initPerp.customRightAngles : [],
      customAngles: [],
      customCircles: [],
      customTexts: [],
    });
    setActiveSelectionSlot(0);
    setPickedPoints([]);
    setHoveredEdgeSnap(null);
    setHoveredVertex(null);
    setSelectedObject(null);
    setNewPointEdge('');
  };

  // Teacher defaults
  const { isTeacher } = useRole();
  const [teacherDefaultShapes, setTeacherDefaultShapes] = useState({});
  const [isSavingDefault, setIsSavingDefault] = useState(false);
  const [isSavedSuccess, setIsSavedSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    getSetting('space_geometry_defaults', {}, true)
      .then((saved) => {
        if (active && saved && typeof saved === 'object') {
          setTeacherDefaultShapes(saved);
        }
      })
      .catch((err) => console.error('Failed to load space geometry default shapes:', err));
    return () => {
      active = false;
    };
  }, []);

  const currentShapeDefaults = useMemo(() => {
    const raw = teacherDefaultShapes[selectedShape];
    if (!raw) return null;
    const map = {};
    for (const [k, v] of Object.entries(raw)) {
      if (v && typeof v.x === 'number' && typeof v.y === 'number' && typeof v.z === 'number') {
        map[k] = new THREE.Vector3(v.x, v.y, v.z);
      }
    }
    return Object.keys(map).length > 0 ? map : null;
  }, [teacherDefaultShapes, selectedShape]);

  const hasTeacherDefault = Boolean(teacherDefaultShapes[selectedShape]);

  const baseVertices = useMemo(() => {
    if (!shape) return {};
    const verts = {};
    for (const [k, v] of Object.entries(shape.vertices)) {
      if (customVerticesMap[k]) verts[k] = customVerticesMap[k].clone();
      else if (currentShapeDefaults && currentShapeDefaults[k]) verts[k] = currentShapeDefaults[k].clone();
      else verts[k] = v.clone();
    }
    return verts;
  }, [shape, customVerticesMap, currentShapeDefaults]);

  const swappedBaseVertices = useMemo(() => {
    const verts = {};
    for (const [k, v] of Object.entries(baseVertices)) {
      verts[k] = v.clone();
    }
    if (swapVertices) {
      const isTetra = selectedShape.startsWith('tetra') || selectedShape === 'tetrahedron';
      const isTri = selectedShape.startsWith('tri') || selectedShape === 'triangularPyramid';
      const isQuad = selectedShape.startsWith('quad') || (selectedShape.includes('Pyramid') && !isTri);
      const isPrismQuad =
        selectedShape.includes('prism_') &&
        (selectedShape.includes('square') ||
          selectedShape.includes('rect') ||
          selectedShape.includes('para') ||
          selectedShape.includes('rhom') ||
          selectedShape.includes('trap'));
      const isPrismTri =
        selectedShape.includes('prism_') && (selectedShape.includes('tri_') || selectedShape.includes('_t_'));

      if (isQuad || isPrismQuad) {
        [verts.B, verts.D] = [verts.D, verts.B];
        if (isPrismQuad && verts["B'"] && verts["D'"]) {
          [verts["B'"], verts["D'"]] = [verts["D'"], verts["B'"]];
        }
      } else if (isTetra) {
        [verts.C, verts.D] = [verts.D, verts.C];
      } else if (isTri || isPrismTri) {
        [verts.B, verts.C] = [verts.C, verts.B];
        if (isPrismTri && verts["B'"] && verts["C'"]) {
          [verts["B'"], verts["C'"]] = [verts["C'"], verts["B'"]];
        }
      }
    }
    return verts;
  }, [baseVertices, swapVertices, selectedShape]);

  const resolveSwappedKey = useCallback(
    (label) => {
      if (!swapVertices) return label;
      const isTetra = selectedShape.startsWith('tetra') || selectedShape === 'tetrahedron';
      const isTri = selectedShape.startsWith('tri') || selectedShape === 'triangularPyramid';
      const isQuad = selectedShape.startsWith('quad') || (selectedShape.includes('Pyramid') && !isTri);
      const isPrismQuad =
        selectedShape.includes('prism_') &&
        (selectedShape.includes('square') ||
          selectedShape.includes('rect') ||
          selectedShape.includes('para') ||
          selectedShape.includes('rhom') ||
          selectedShape.includes('trap'));
      const isPrismTri =
        selectedShape.includes('prism_') && (selectedShape.includes('tri_') || selectedShape.includes('_t_'));

      if (isQuad || isPrismQuad) {
        if (label === 'B') return 'D';
        if (label === 'D') return 'B';
        if (label === "B'") return "D'";
        if (label === "D'") return "B'";
      } else if (isTetra) {
        if (label === 'C') return 'D';
        if (label === 'D') return 'C';
      } else if (isTri || isPrismTri) {
        if (label === 'B') return 'C';
        if (label === 'C') return 'B';
        if (label === "B'") return "C'";
        if (label === "C'") return "B'";
      }
      return label;
    },
    [swapVertices, selectedShape]
  );

  const updatePointCoord = (label, x, y, z) => {
    const actualKey = resolveSwappedKey(label);
    const isPrism = selectedShape.includes('prism_');
    const isPrismQuad =
      isPrism &&
      (selectedShape.includes('square') ||
        selectedShape.includes('rect') ||
        selectedShape.includes('para') ||
        selectedShape.includes('rhom') ||
        selectedShape.includes('trap'));

    updateTabState((prev) => {
      const next = { ...prev.customVerticesMap, [actualKey]: new THREE.Vector3(x, y, z) };
      if (isPrism) {
        const getPt = (k) => next[k] || (currentShapeDefaults && currentShapeDefaults[k]) || shape.vertices[k];
        let shift;
        if (actualKey.endsWith("'")) {
          const baseKey = actualKey.replace("'", '');
          shift = new THREE.Vector3().subVectors(next[actualKey], getPt(baseKey));
        } else {
          shift = new THREE.Vector3().subVectors(
            prev.customVerticesMap["A'"] || (currentShapeDefaults && currentShapeDefaults["A'"]) || shape.vertices["A'"],
            prev.customVerticesMap.A || (currentShapeDefaults && currentShapeDefaults.A) || shape.vertices.A
          );
        }
        const bases = isPrismQuad ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];
        bases.forEach((b) => {
          const topKey = `${b}'`;
          if (topKey !== actualKey) {
            next[topKey] = new THREE.Vector3().addVectors(getPt(b), shift);
          }
        });
      }
      return { ...prev, customVerticesMap: next };
    });
  };

  const updateMathCoord = (label, mathX, mathY, mathZ) => {
    updatePointCoord(label, mathX, mathZ - 1, mathY);
  };

  const handleResetCurrentPoint = () => {
    const actualKey = resolveSwappedKey(selectedEditPoint);
    const isPrism = selectedShape.includes('prism_');
    const isPrismQuad =
      isPrism &&
      (selectedShape.includes('square') ||
        selectedShape.includes('rect') ||
        selectedShape.includes('para') ||
        selectedShape.includes('rhom') ||
        selectedShape.includes('trap'));

    updateTabState((prev) => {
      const next = { ...prev.customVerticesMap };
      delete next[actualKey];
      if (isPrism) {
        const bases = isPrismQuad ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];
        if (actualKey.endsWith("'")) {
          bases.forEach((b) => delete next[`${b}'`]);
        } else {
          const getPt = (k) => next[k] || (currentShapeDefaults && currentShapeDefaults[k]) || shape.vertices[k];
          const refBase = bases.find((b) => b !== actualKey);
          if (refBase) {
            const shift = new THREE.Vector3().subVectors(getPt(`${refBase}'`), getPt(refBase));
            bases.forEach((b) => {
              next[`${b}'`] = new THREE.Vector3().addVectors(getPt(b), shift);
            });
          }
        }
      }
      return { ...prev, customVerticesMap: next };
    });
  };

  const handleSaveAsDefault = async () => {
    if (isSavingDefault) return;
    try {
      setIsSavingDefault(true);
      const shapeDefaults = {};
      for (const [k, v] of Object.entries(baseVertices)) {
        shapeDefaults[k] = {
          x: Number(v.x.toFixed(3)),
          y: Number(v.y.toFixed(3)),
          z: Number(v.z.toFixed(3)),
        };
      }
      const updatedDefaults = { ...teacherDefaultShapes, [selectedShape]: shapeDefaults };
      setTeacherDefaultShapes(updatedDefaults);
      updateTabState({ customVerticesMap: {} });
      await saveSetting('space_geometry_defaults', updatedDefaults);
      setIsSavedSuccess(true);
      setTimeout(() => setIsSavedSuccess(false), 2500);
    } catch (err) {
      console.error('Error saving default shape:', err);
      alert('Có lỗi khi lưu hình mặc định: ' + (err.message || 'Thử lại sau'));
    } finally {
      setIsSavingDefault(false);
    }
  };

  const handleResetToSystemDefault = async () => {
    if (!window.confirm('Khôi phục hình này về tọa độ mặc định ban đầu của hệ thống?')) return;
    try {
      const updatedDefaults = { ...teacherDefaultShapes };
      delete updatedDefaults[selectedShape];
      setTeacherDefaultShapes(updatedDefaults);
      updateTabState({ customVerticesMap: {} });
      await saveSetting('space_geometry_defaults', updatedDefaults);
    } catch (err) {
      console.error('Error resetting to system default:', err);
    }
  };

  // Resolve all active 3D vertices reactively
  const activeVertices = useMemo(() => {
    const verts = { ...swappedBaseVertices };
    let remaining = [...customPoints];
    let progress = true;
    while (remaining.length > 0 && progress) {
      progress = false;
      const nextRemaining = [];
      for (const cp of remaining) {
        if (cp.type === 'free_point' && cp.pos) {
          verts[cp.label] = new THREE.Vector3(cp.pos.x, cp.pos.y, cp.pos.z);
          progress = true;
        } else if (cp.type === 'intersection') {
          const endpointsReady =
            cp.line1 &&
            cp.line2 &&
            verts[cp.line1[0]] &&
            verts[cp.line1[1]] &&
            verts[cp.line2[0]] &&
            verts[cp.line2[1]];
          if (!endpointsReady) {
            nextRemaining.push(cp);
          } else {
            const pt = getLinesIntersection(verts, cp.line1, cp.line2);
            if (pt) {
              verts[cp.label] = pt;
              progress = true;
            } else if (cp.edge && verts[cp.edge[0]] && verts[cp.edge[1]]) {
              verts[cp.label] = new THREE.Vector3().lerpVectors(verts[cp.edge[0]], verts[cp.edge[1]], cp.ratio ?? 0.5);
              progress = true;
            } else if (cp.pos || customVerticesMap[cp.label]) {
              verts[cp.label] = cp.pos ? cp.pos.clone() : customVerticesMap[cp.label].clone();
              progress = true;
            } else {
              nextRemaining.push(cp);
            }
          }
        } else if (cp.type === 'parallel' || cp.type === 'parallel_neg') {
          const P = verts[cp.edge[0]];
          const A = verts[cp.edge[1]];
          const B = verts[cp.edge[2]];
          if (P && A && B) {
            const v = new THREE.Vector3().subVectors(B, A).multiplyScalar(0.95);
            verts[cp.label] = cp.type === 'parallel_neg' ? new THREE.Vector3().copy(P).sub(v) : new THREE.Vector3().copy(P).add(v);
            progress = true;
          } else {
            nextRemaining.push(cp);
          }
        } else if (cp.type === 'perpendicular') {
          if (cp.line1 && cp.targetLine) {
            const A = verts[cp.line1[0]];
            const B = verts[cp.targetLine[0]];
            const C = verts[cp.targetLine[1]];
            if (A && B && C) {
              const BC = new THREE.Vector3().subVectors(C, B);
              const BA = new THREE.Vector3().subVectors(A, B);
              const t = BA.dot(BC) / (BC.lengthSq() || 1);
              verts[cp.label] = new THREE.Vector3().copy(B).add(BC.multiplyScalar(t));
              progress = true;
            } else {
              nextRemaining.push(cp);
            }
          } else if (cp.pos) {
            verts[cp.label] = cp.pos;
            progress = true;
          }
        } else if (cp.type === 'perpendicular_plane') {
          if (cp.source && cp.targetPlane?.length === 3) {
            const P = verts[cp.source];
            const A = verts[cp.targetPlane[0]];
            const B = verts[cp.targetPlane[1]];
            const C = verts[cp.targetPlane[2]];
            const proj = projectPointOntoPlane(P, A, B, C);
            if (proj) {
              verts[cp.label] = proj;
              progress = true;
            } else if (cp.pos) {
              verts[cp.label] = cp.pos;
              progress = true;
            } else {
              nextRemaining.push(cp);
            }
          } else if (cp.pos) {
            verts[cp.label] = cp.pos;
            progress = true;
          }
        } else if (cp.type === 'parallelogram_4th' && cp.pts?.length === 3) {
          const pt = computeParallelogram4thPoint(verts[cp.pts[0]], verts[cp.pts[1]], verts[cp.pts[2]]);
          if (pt) {
            verts[cp.label] = pt;
            progress = true;
          } else nextRemaining.push(cp);
        } else if (cp.type === 'angle_bisector' && cp.pts?.length === 3) {
          const pt = computeAngleBisectorPoint(verts[cp.pts[0]], verts[cp.pts[1]], verts[cp.pts[2]]);
          if (pt) {
            verts[cp.label] = pt;
            progress = true;
          } else nextRemaining.push(cp);
        } else if (cp.type === 'reflect_axis' && cp.source && cp.axis?.length === 2) {
          const res = computeReflectAcrossLine3D(verts[cp.source], verts[cp.axis[0]], verts[cp.axis[1]]);
          if (res) {
            verts[cp.label] = res.reflected;
            progress = true;
          } else nextRemaining.push(cp);
        } else if (cp.type === 'reflect_center' && cp.source && cp.center) {
          const pt = computeReflectAcrossPoint3D(verts[cp.source], verts[cp.center]);
          if (pt) {
            verts[cp.label] = pt;
            progress = true;
          } else nextRemaining.push(cp);
        } else if (cp.type === 'reflect_circle' && cp.source && cp.center && cp.radiusPt) {
          const pt = computeInvertAcrossCircle3D(verts[cp.source], verts[cp.center], verts[cp.radiusPt]);
          if (pt) {
            verts[cp.label] = pt;
            progress = true;
          } else nextRemaining.push(cp);
        } else if (cp.type === 'rotate_pt' && cp.source && cp.center) {
          const pt = computeRotatePoint3D(verts[cp.source], verts[cp.center], cp.angleDeg ?? 60, cp.refPt ? verts[cp.refPt] : null);
          if (pt) {
            verts[cp.label] = pt;
            progress = true;
          } else nextRemaining.push(cp);
        } else if (cp.type === 'fixed_angle' && cp.armPt && cp.vertex) {
          const pt = computeRotatePoint3D(verts[cp.armPt], verts[cp.vertex], cp.angleDeg ?? 45, cp.refPt ? verts[cp.refPt] : null);
          if (pt) {
            verts[cp.label] = pt;
            progress = true;
          } else nextRemaining.push(cp);
        } else if (cp.type === 'translate_vec' && cp.source && cp.vec?.length === 2) {
          const pt = computeTranslatePoint3D(verts[cp.source], verts[cp.vec[0]], verts[cp.vec[1]]);
          if (pt) {
            verts[cp.label] = pt;
            progress = true;
          } else nextRemaining.push(cp);
        } else if (cp.type === 'homothety_pt' && cp.source && cp.center) {
          const pt = computeHomothetyPoint3D(verts[cp.source], verts[cp.center], cp.ratioK ?? 2);
          if (pt) {
            verts[cp.label] = pt;
            progress = true;
          } else nextRemaining.push(cp);
        } else if (cp.edge?.length === 2) {
          const p1 = verts[cp.edge[0]];
          const p2 = verts[cp.edge[1]];
          if (p1 && p2) {
            verts[cp.label] = new THREE.Vector3().copy(p1).lerp(p2, cp.ratio ?? 0.5);
            progress = true;
          } else nextRemaining.push(cp);
        }
      }
      remaining = nextRemaining;
    }
    for (const cp of remaining) {
      if (cp.type === 'intersection') {
        if (cp.edge && verts[cp.edge[0]] && verts[cp.edge[1]]) {
          verts[cp.label] = new THREE.Vector3().lerpVectors(verts[cp.edge[0]], verts[cp.edge[1]], cp.ratio ?? 0.5);
        } else if (cp.pos || customVerticesMap[cp.label]) {
          verts[cp.label] = cp.pos ? cp.pos.clone() : customVerticesMap[cp.label].clone();
        }
      }
    }
    return verts;
  }, [swappedBaseVertices, customPoints, customVerticesMap]);

  const activeLabels = useMemo(
    () => [...shape.labels, ...customPoints.map((p) => p.label)],
    [shape, customPoints]
  );

  const pointLabels = useMemo(() => {
    const lineLabels = new Set(
      customPoints
        .filter((p) => p.type?.startsWith('parallel') || p.label.startsWith('_neg_'))
        .map((p) => p.label)
    );
    return activeLabels.filter((v) => !lineLabels.has(v));
  }, [activeLabels, customPoints]);

  const parallelLines = useMemo(
    () => customPoints.filter((p) => p.type === 'parallel').map((p) => ({ label: p.label, pts: [p.edge[0], p.label] })),
    [customPoints]
  );

  const lineName = (pts) =>
    !pts || !Array.isArray(pts) ? '' : parallelLines.find((l) => pts.includes(l.label))?.label ?? pts.join('');

  const isParallelConn = useCallback(
    (c) => {
      const { from, to } = normalizeConn(c);
      return [from, to].some(
        (p) =>
          p.startsWith('_neg_') ||
          parallelLines.some((l) => l.label === p) ||
          customPoints.some((cp) => cp.label === p && cp.type?.startsWith('parallel'))
      );
    },
    [parallelLines, customPoints]
  );

  const selectableEdges = useMemo(() => {
    const list = [...shape.edges];
    connections.forEach((c) => {
      const { from: u, to: v } = normalizeConn(c);
      if (!u || !v || u.startsWith('_neg_') || v.startsWith('_neg_')) return;
      const exists = list.some((e) => (e[0] === u && e[1] === v) || (e[0] === v && e[1] === u));
      if (!exists) list.push([u, v]);
    });
    return list;
  }, [shape.edges, connections]);

  const snapEdgesList = useMemo(() => {
    const map = new Map();
    const parallelSet = new Set(parallelLines.map((l) => l.label));
    const addEdge = (u, v, mode = 'segment') => {
      if (!u || !v || u === v) return;
      const key = u < v ? `${u}|${v}` : `${v}|${u}`;
      if (!map.has(key)) {
        map.set(key, { edge: [u, v], mode });
      }
    };
    shape.edges.forEach(([u, v]) => addEdge(u, v, 'segment'));
    connections.forEach((c) => {
      const { from: u, to: v, mode, dashed } = normalizeConn(c);
      if (!u || !v || dashed || u.startsWith('_neg_') || v.startsWith('_neg_')) return;
      const effectiveMode = parallelSet.has(u) || parallelSet.has(v) ? 'line' : (mode || 'segment');
      addEdge(u, v, effectiveMode);
    });
    return Array.from(map.values());
  }, [shape.edges, connections, parallelLines]);

  const nextAvailableLabel = useCallback(
    (candidates = ['M', 'N', 'P', 'Q', 'E', 'F', 'I', 'J', 'K', 'H', 'G', 'R', 'T']) => {
      const found = candidates.find((l) => !activeLabels.includes(l));
      if (found) return found;
      let idx = 1;
      while (activeLabels.includes(`P${idx}`)) idx++;
      return `P${idx}`;
    },
    [activeLabels]
  );

  const makePrimeLabel = useCallback(
    (base) => {
      const candidate = `${base}'`;
      if (!activeLabels.includes(candidate)) return candidate;
      return nextAvailableLabel([`${base}1`, `${base}2`, 'M', 'N', 'P', 'Q', 'K', 'E', 'F']);
    },
    [activeLabels, nextAvailableLabel]
  );

  const suggestedEdgeLabel = useMemo(() => nextAvailableLabel(), [nextAvailableLabel]);

  const suggestedInterLabelComputed = useMemo(() => {
    if (intersectionModal.line1 && intersectionModal.line2) {
      const full = `${intersectionModal.line1.join('')}_${intersectionModal.line2.join('')}`;
      if (full.includes('A') && full.includes('C') && full.includes('B') && full.includes('D') && !activeLabels.includes('O')) {
        return 'O';
      }
    }
    return nextAvailableLabel(['O', 'I', 'K', 'J', 'E', 'F', 'H', 'G']);
  }, [intersectionModal, activeLabels, nextAvailableLabel]);

  const suggestedPerpLabelComputed = useMemo(
    () => nextAvailableLabel(['H', 'K', 'I', 'J', 'E', 'F', 'M', 'N']),
    [nextAvailableLabel]
  );

  const renderedRightAngles = useMemo(() => {
    const rawList = [...(shape.rightAngles || []), ...customRightAngles];
    const unique = [];
    const seenVertexMap = new Map();
    for (const ang of rawList) {
      if (!ang || ang.length < 3) continue;
      const [r1, vertex, r2] = ang;
      if (!vertex || !r1 || !r2 || r1 === vertex || r2 === vertex || r1 === r2) continue;
      const existing = seenVertexMap.get(vertex) || [];
      const isDup = existing.some(([e1, e2]) => (e1 === r1 && e2 === r2) || (e1 === r2 && e2 === r1) || e1 === r1);
      if (!isDup) {
        unique.push(ang);
        seenVertexMap.set(vertex, [...existing, [r1, r2]]);
      }
    }
    return unique;
  }, [shape.rightAngles, customRightAngles]);

  const createEdgeRatioPoint = useCallback(
    (edge, ratio, explicitLabel) => {
      const lbl = explicitLabel || nextAvailableLabel();
      const rounded = Math.round(ratio * 1000) / 1000;
      updateTabState((prev) => ({
        ...prev,
        customPoints: [...prev.customPoints, { label: lbl, edge, ratio: rounded }],
      }));
      return lbl;
    },
    [nextAvailableLabel, updateTabState]
  );

  const createDirectIntersectionPoint = useCallback(
    (line1, line2, explicitLabel) => {
      const pt = getLinesIntersection(activeVertices, line1, line2);
      if (!pt) return null;
      const existing = findExistingVertexAtPos(activeVertices, pt, 0.06);
      if (existing) return existing;

      let lbl = explicitLabel;
      if (!lbl) {
        const full = `${line1.join('')}_${line2.join('')}`;
        if (
          full.includes('A') &&
          full.includes('C') &&
          full.includes('B') &&
          full.includes('D') &&
          !activeLabels.includes('O')
        ) {
          lbl = 'O';
        } else {
          lbl = nextAvailableLabel(['O', 'I', 'K', 'J', 'E', 'F', 'H', 'G', 'M', 'N', 'P', 'Q']);
        }
      }

      updateTabState((prev) => ({
        ...prev,
        customPoints: [
          ...prev.customPoints,
          {
            label: lbl,
            type: 'intersection',
            line1,
            line2,
            pos: pt.clone(),
            desc: `Giao điểm ${lbl} của ${line1[0]}${line1[1]} và ${line2[0]}${line2[1]}`,
          },
        ],
      }));
      return lbl;
    },
    [activeVertices, activeLabels, nextAvailableLabel, updateTabState]
  );

  const createDirectParallelLine = useCallback(
    (p, line) => {
      const l1 = line[0].toUpperCase();
      const l2 = line[1].toUpperCase();
      const P = activeVertices[p];
      const A = activeVertices[l1];
      const B = activeVertices[l2];
      if (!P || !A || !B) return;

      let nextIndex = 1;
      while (activeLabels.includes(`d${nextIndex}`) || customPoints.some((cp) => cp.label === `d${nextIndex}`)) {
        nextIndex++;
      }
      const pLabel = `d${nextIndex}`;
      const v = new THREE.Vector3().subVectors(B, A).multiplyScalar(0.95);
      const Q = new THREE.Vector3().copy(P).add(v);

      updateTabState((prev) => ({
        ...prev,
        customPoints: [
          ...prev.customPoints,
          { label: pLabel, type: 'parallel', edge: [p, l1, l2], x: Q.x, y: Q.y, z: Q.z },
          { label: `_neg_${pLabel}`, type: 'parallel_neg', edge: [p, l1, l2] },
        ],
        connections: [...prev.connections, [p, pLabel], [p, `_neg_${pLabel}`]],
      }));
      showToast(`Đã vẽ đường thẳng qua ${p} // ${l1}${l2}!`);
    },
    [activeVertices, activeLabels, customPoints, updateTabState, showToast]
  );

  const removeSelectionPlane = useCallback(
    (slotIdx) => {
      updateTabState((prev) => {
        const next = prev.selections.map((sel, i) => (i === slotIdx ? [] : sel));
        return { ...prev, selections: compactSelectionsList(next) };
      });
      setActiveSelectionSlot((prevSlot) => {
        if (prevSlot === slotIdx) return Math.max(0, slotIdx - 1);
        if (prevSlot > slotIdx) return prevSlot - 1;
        return prevSlot;
      });
    },
    [updateTabState]
  );

  const toggleSelectionVertex = useCallback(
    (index, v) => {
      const sels = currentTabState.selections || [[], [], [], []];
      const curr = sels[index] || [];
      if (curr.includes(v)) {
        const nextCurr = curr.filter((pt) => pt !== v);
        updateTabState((prev) => {
          const newSels = [...prev.selections];
          newSels[index] = nextCurr.length < 3 ? [] : nextCurr;
          return {
            ...prev,
            selections: nextCurr.length < 3 ? compactSelectionsList(newSels) : newSels,
          };
        });
        return;
      }
      if (curr.length >= 3 && !isPointCoplanar(activeVertices, curr, v)) {
        showToast(`Điểm ${v} không đồng phẳng với Mặt phẳng ${index + 1}!`);
        return;
      }
      updateTabState((prev) => {
        const newSels = [...prev.selections];
        newSels[index] = [...(newSels[index] || []), v];
        return { ...prev, selections: newSels };
      });
    },
    [currentTabState.selections, activeVertices, updateTabState, showToast]
  );

  const handleCanvasPlaneVertexClick = useCallback(
    (v) => {
      const sels = currentTabState.selections || [[], [], [], []];
      const safeSlot = activeSelectionSlot >= 0 && activeSelectionSlot < sels.length ? activeSelectionSlot : 0;
      const currSel = sels[safeSlot] || [];

      if (currSel.includes(v)) {
        const nextCurr = currSel.filter((pt) => pt !== v);
        updateTabState((prev) => {
          const next = [...prev.selections];
          next[safeSlot] = nextCurr;
          return { ...prev, selections: nextCurr.length === 0 ? compactSelectionsList(next) : next };
        });
        return;
      }

      if (currSel.length < 3) {
        updateTabState((prev) => {
          const next = [...prev.selections];
          next[safeSlot] = [...(next[safeSlot] || []), v];
          return { ...prev, selections: next };
        });
        return;
      }

      if (isPointCoplanar(activeVertices, currSel, v)) {
        updateTabState((prev) => {
          const next = [...prev.selections];
          next[safeSlot] = [...(next[safeSlot] || []), v];
          return { ...prev, selections: next };
        });
        return;
      }

      const nextEmptySlot = sels.findIndex((s, i) => i !== safeSlot && (!s || s.length === 0));
      const fallbackIncompleteSlot = sels.findIndex(
        (s, i) => i !== safeSlot && s && s.length > 0 && s.length < 3
      );
      const targetSlot = nextEmptySlot !== -1 ? nextEmptySlot : fallbackIncompleteSlot;

      if (targetSlot === -1) {
        showToast('Đã chọn tối đa 4 mặt phẳng! Hãy xóa bớt một mặt phẳng trước khi chọn tiếp.');
        return;
      }

      setActiveSelectionSlot(targetSlot);
      updateTabState((prev) => {
        const next = [...prev.selections];
        const prevTarget = next[targetSlot] || [];
        next[targetSlot] =
          prevTarget.length > 0 && prevTarget.length < 3
            ? prevTarget.includes(v)
              ? prevTarget
              : [...prevTarget, v]
            : [v];
        return { ...prev, selections: next };
      });
    },
    [currentTabState.selections, activeSelectionSlot, activeVertices, updateTabState, showToast]
  );

  const addConnectionSafe = useCallback(
    (p1, p2, options = {}) => {
      if (!p1 || !p2 || p1 === p2) return;
      const { mode = 'segment', dashed = false, arrowEnd = false, color = '#0ea5e9' } = options;
      updateTabState((prev) => {
        const exists = prev.connections.some((c) => {
          const nc = normalizeConn(c);
          return (
            nc.mode === mode &&
            (mode === 'vector' || mode === 'ray'
              ? nc.from === p1 && nc.to === p2
              : (nc.from === p1 && nc.to === p2) || (nc.from === p2 && nc.to === p1))
          );
        });
        if (exists) return prev;
        const entry =
          mode === 'segment' && !dashed && !arrowEnd && color === '#0ea5e9'
            ? [p1, p2]
            : { from: p1, to: p2, mode, dashed, arrowEnd, color };
        return { ...prev, connections: [...prev.connections, entry] };
      });
    },
    [updateTabState]
  );

  const completePolygon = useCallback(
    (pts) => {
      const list = pts || pickedPoints;
      if (list.length < 3) return;
      updateTabState((prev) => ({
        ...prev,
        customPolygons: [...prev.customPolygons, { id: `poly-${Date.now()}`, pts: [...list] }],
      }));
      setPickedPoints([]);
      showToast(`Đã dựng đa giác (${list.join('')})!`);
    },
    [pickedPoints, updateTabState, showToast]
  );

  const promptOrCreatePoint = useCallback(
    ({ title, subtitle = '', defaultLabel, onConfirm }) => {
      if (dockOptions.promptPointLabel) {
        setPointNameModal({
          isOpen: true,
          title,
          subtitle,
          defaultLabel,
          onConfirm,
        });
      } else {
        onConfirm(defaultLabel);
      }
    },
    [dockOptions.promptPointLabel]
  );

  const executeReflectAxis = useCallback(
    (pLabel, axis) => {
      const [a, b] = axis;
      if (pLabel === a || pLabel === b) {
        showToast(`Điểm ${pLabel} nằm trên trục đối xứng ${a}${b}.`);
        return;
      }
      const res = computeReflectAcrossLine3D(activeVertices[pLabel], activeVertices[a], activeVertices[b]);
      if (!res) return;
      const defaultLbl = makePrimeLabel(pLabel);
      promptOrCreatePoint({
        title: `Đối xứng điểm ${pLabel} qua ${a}${b}`,
        defaultLabel: defaultLbl,
        onConfirm: (newLbl) => {
          updateTabState((prev) => ({
            ...prev,
            customPoints: [
              ...prev.customPoints,
              { label: newLbl, type: 'reflect_axis', source: pLabel, axis: [a, b], desc: `${newLbl} đối xứng ${pLabel} qua ${a}${b}` },
            ],
          }));
          showToast(`Đã dựng ${newLbl} đối xứng với ${pLabel} qua ${a}${b}!`);
        },
      });
    },
    [activeVertices, makePrimeLabel, promptOrCreatePoint, updateTabState, showToast]
  );

  const executeReflectCenter = useCallback(
    (pLabel, centerLabel) => {
      if (pLabel === centerLabel) return;
      const defaultLbl = makePrimeLabel(pLabel);
      promptOrCreatePoint({
        title: `Đối xứng điểm ${pLabel} qua tâm ${centerLabel}`,
        defaultLabel: defaultLbl,
        onConfirm: (newLbl) => {
          updateTabState((prev) => ({
            ...prev,
            customPoints: [
              ...prev.customPoints,
              { label: newLbl, type: 'reflect_center', source: pLabel, center: centerLabel, desc: `${newLbl} đối xứng ${pLabel} qua tâm ${centerLabel}` },
            ],
          }));
          showToast(`Đã dựng ${newLbl} đối xứng với ${pLabel} qua tâm ${centerLabel}!`);
        },
      });
    },
    [makePrimeLabel, promptOrCreatePoint, updateTabState, showToast]
  );

  const executeReflectCircle = useCallback(
    (pLabel, centerLabel, rLabel) => {
      if (pLabel === centerLabel || centerLabel === rLabel) return;
      const pt = computeInvertAcrossCircle3D(activeVertices[pLabel], activeVertices[centerLabel], activeVertices[rLabel]);
      if (!pt) {
        alert('Điểm cần lấy đối xứng không được trùng tâm đường tròn!');
        return;
      }
      const defaultLbl = makePrimeLabel(pLabel);
      promptOrCreatePoint({
        title: `Đối xứng điểm ${pLabel} qua đường tròn tâm ${centerLabel}`,
        defaultLabel: defaultLbl,
        onConfirm: (newLbl) => {
          updateTabState((prev) => ({
            ...prev,
            customPoints: [
              ...prev.customPoints,
              {
                label: newLbl,
                type: 'reflect_circle',
                source: pLabel,
                center: centerLabel,
                radiusPt: rLabel,
                desc: `${newLbl} nghịch đảo ${pLabel} qua (${centerLabel}; ${centerLabel}${rLabel})`,
              },
            ],
          }));
          showToast(`Đã dựng ${newLbl} đối xứng ${pLabel} qua đường tròn tâm ${centerLabel}!`);
        },
      });
    },
    [activeVertices, makePrimeLabel, promptOrCreatePoint, updateTabState, showToast]
  );

  const executeTranslateVec = useCallback(
    (pLabel, aLabel, bLabel) => {
      if (aLabel === bLabel) return;
      const defaultLbl = makePrimeLabel(pLabel);
      promptOrCreatePoint({
        title: `Tịnh tiến điểm ${pLabel} theo véc tơ ${aLabel}${bLabel}`,
        defaultLabel: defaultLbl,
        onConfirm: (newLbl) => {
          updateTabState((prev) => ({
            ...prev,
            customPoints: [
              ...prev.customPoints,
              { label: newLbl, type: 'translate_vec', source: pLabel, vec: [aLabel, bLabel], desc: `${newLbl} = T_${aLabel}${bLabel}(${pLabel})` },
            ],
          }));
          showToast(`Đã tịnh tiến ${pLabel} theo véc tơ ${aLabel}${bLabel} → ${newLbl}!`);
        },
      });
    },
    [makePrimeLabel, promptOrCreatePoint, updateTabState, showToast]
  );

  // Vertex click handler supporting all tools
  const handleCanvasVertexClick = useCallback(
    (label) => {
      if (activeTool === 'move-point') {
        const isBase = shape.labels.includes(label);
        const kind = isBase ? 'base_point' : 'point';
        setSelectedObject((prev) =>
          prev?.kind === kind && prev.label === label ? null : { kind, label }
        );
        return;
      }

      if (activeTool === 'plane-select') {
        handleCanvasPlaneVertexClick(label);
        return;
      }

      if (activeTool === 'polygon-free') {
        if (pickedPoints.length >= 3 && pickedPoints[0] === label) {
          completePolygon(pickedPoints);
          return;
        }
        if (!pickedPoints.includes(label)) {
          setPickedPoints((prev) => [...prev, label]);
        }
        return;
      }

      if (
        activeTool === 'segment-2pt' ||
        activeTool === 'line-2pt' ||
        activeTool === 'ray-2pt' ||
        activeTool === 'vector-2pt'
      ) {
        if (pickedPoints.length === 0) {
          setPickedPoints([label]);
          return;
        }
        const p1 = pickedPoints[0];
        setPickedPoints([]);
        if (p1 === label) return;
        const mode =
          activeTool === 'line-2pt'
            ? 'line'
            : activeTool === 'ray-2pt'
              ? 'ray'
              : activeTool === 'vector-2pt'
                ? 'vector'
                : 'segment';
        addConnectionSafe(p1, label, { mode, arrowEnd: mode === 'vector' });
        const typeText =
          mode === 'line' ? 'đường thẳng' : mode === 'ray' ? 'tia' : mode === 'vector' ? 'véc tơ' : 'đoạn thẳng';
        showToast(`Đã dựng ${typeText} ${p1}${label}!`);
        return;
      }

      if (activeTool === 'midpoint') {
        if (pickedPoints.length === 0) {
          setPickedPoints([label]);
          return;
        }
        const p1 = pickedPoints[0];
        setPickedPoints([]);
        if (p1 === label) return;
        if (dockOptions.promptPointLabel) {
          setEdgePointModal({ isOpen: true, edge: [p1, label], initialRatio: 0.5 });
        } else {
          const created = createEdgeRatioPoint([p1, label], 0.5);
          showToast(`Đã tạo trung điểm ${created} của ${p1}${label} (mở khóa gợi ý 1/4 & 3/4)!`);
        }
        return;
      }

      if (activeTool === 'parallelogram-4th') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 3) {
          setPickedPoints(nextPicked);
          return;
        }
        setPickedPoints([]);
        const [a, b, c] = nextPicked;
        if (a === b || b === c || a === c) return;
        const defaultLbl = nextAvailableLabel(['D', 'E', 'F', 'M', 'N', 'P', 'Q']);
        promptOrCreatePoint({
          title: `Đỉnh thứ 4 của hình bình hành ${a}${b}${c}`,
          defaultLabel: defaultLbl,
          onConfirm: (newLbl) => {
            updateTabState((prev) => ({
              ...prev,
              customPoints: [
                ...prev.customPoints,
                { label: newLbl, type: 'parallelogram_4th', pts: [a, b, c], desc: `${newLbl} là đỉnh thứ 4 HBH ${a}${b}${c}${newLbl}` },
              ],
              connections: [...prev.connections, [a, newLbl], [c, newLbl]],
            }));
            showToast(`Đã dựng đỉnh ${newLbl} của hình bình hành ${a}${b}${c}${newLbl}!`);
          },
        });
        return;
      }

      if (activeTool === 'angle-bisector' || activeTool === 'angle-bisector-segment') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 3) {
          setPickedPoints(nextPicked);
          return;
        }
        setPickedPoints([]);
        const [a, b, c] = nextPicked;
        if (a === b || b === c || a === c) return;
        const defaultLbl = nextAvailableLabel(['D', 'E', 'I', 'K', 'M', 'N']);
        const isSegment = activeTool === 'angle-bisector-segment';
        promptOrCreatePoint({
          title: `${isSegment ? 'Đoạn' : 'Đường'} phân giác góc ${a}${b}${c}`,
          defaultLabel: defaultLbl,
          onConfirm: (newLbl) => {
            updateTabState((prev) => ({
              ...prev,
              customPoints: [
                ...prev.customPoints,
                {
                  label: newLbl,
                  type: 'angle_bisector',
                  pts: [a, b, c],
                  desc: `${isSegment ? 'Đoạn' : 'Đường'} phân giác ${b}${newLbl} của góc ${a}${b}${c}`,
                },
              ],
              connections: [
                ...prev.connections,
                isSegment ? [b, newLbl] : { from: b, to: newLbl, mode: 'ray', color: '#dc2626' },
              ],
            }));
            showToast(`Đã dựng ${isSegment ? 'đoạn' : 'đường'} phân giác ${b}${newLbl} của góc ${a}${b}${c}!`);
          },
        });
        return;
      }

      if (activeTool === 'right-angle-mark') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 3) {
          setPickedPoints(nextPicked);
          return;
        }
        setPickedPoints([]);
        const [a, b, c] = nextPicked;
        if (a === b || b === c || a === c) return;
        updateTabState((prev) => ({
          ...prev,
          customRightAngles: [
            ...prev.customRightAngles.filter(
              (ang) => !(ang[1] === b && ((ang[0] === a && ang[2] === c) || (ang[0] === c && ang[2] === a)))
            ),
            [a, b, c],
          ],
        }));
        showToast(`Đã gắn ký hiệu góc vuông tại ${b}!`);
        return;
      }

      if (
        activeTool === 'angle-mark' ||
        activeTool === 'angle-double' ||
        activeTool === 'equal-angle-mark' ||
        activeTool === 'angle-double-tick'
      ) {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 3) {
          setPickedPoints(nextPicked);
          return;
        }
        setPickedPoints([]);
        const [a, b, c] = nextPicked;
        if (a === b || b === c || a === c) return;
        const isDouble = activeTool === 'angle-double';
        const tickCount = activeTool === 'equal-angle-mark' ? 1 : activeTool === 'angle-double-tick' ? 2 : 0;
        const lbl = activeTool === 'angle-mark' ? 'α' : '';
        updateTabState((prev) => ({
          ...prev,
          customAngles: [
            ...prev.customAngles,
            { id: `${a}-${b}-${c}-${Date.now()}`, p1: a, vertex: b, p3: c, doubleArc: isDouble, tickCount, label: lbl },
          ],
        }));
        showToast(`Đã đánh dấu góc ${a}${b}${c}!`);
        return;
      }

      if (activeTool === 'fixed-angle') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 2) {
          setPickedPoints(nextPicked);
          return;
        }
        setPickedPoints([]);
        if (nextPicked[0] === nextPicked[1]) return;
        setTransformModal({
          isOpen: true,
          kind: 'fixed-angle',
          pts: nextPicked,
          title: `Góc với độ lớn cho trước tại đỉnh ${nextPicked[1]}`,
          promptLabel: `Nhập số đo góc (độ, tia gốc ${nextPicked[1]}${nextPicked[0]}):`,
          defaultValue: '60',
          presets: ['30', '45', '60', '90', '120'],
        });
        return;
      }

      if (activeTool === 'circle-center-pt' || activeTool === 'circumcircle') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 3) {
          setPickedPoints(nextPicked);
          return;
        }
        setPickedPoints([]);
        const [p0, p1, p2] = nextPicked;
        if (p0 === p1 || p1 === p2 || p0 === p2) return;
        if (activeTool === 'circumcircle') {
          const cc = computeCircumcircle3D(activeVertices[p0], activeVertices[p1], activeVertices[p2]);
          if (!cc) {
            alert('3 điểm thẳng hàng — không dựng được đường tròn ngoại tiếp!');
            return;
          }
          updateTabState((prev) => ({
            ...prev,
            customCircles: [
              ...prev.customCircles,
              { id: `cc-${Date.now()}`, type: 'circumcircle', pts: [p0, p1, p2], desc: `Đường tròn ngoại tiếp (${p0}${p1}${p2})` },
            ],
          }));
          showToast(`Đã dựng đường tròn qua 3 điểm ${p0}, ${p1}, ${p2}!`);
        } else {
          updateTabState((prev) => ({
            ...prev,
            customCircles: [
              ...prev.customCircles,
              { id: `circ-${p0}-${p1}-${Date.now()}`, center: p0, edgePt: p1, refPt: p2, desc: `Đường tròn tâm ${p0} qua ${p1} trong (${p0}${p1}${p2})` },
            ],
          }));
          showToast(`Đã dựng đường tròn tâm ${p0} qua ${p1} trong (${p0}${p1}${p2})!`);
        }
        return;
      }

      // Phép biến hình (6 công cụ)
      if (activeTool === 'reflect-axis') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 3) {
          setPickedPoints(nextPicked);
          return;
        }
        if (nextPicked[1] === nextPicked[2]) return;
        setPickedPoints([]);
        executeReflectAxis(nextPicked[0], [nextPicked[1], nextPicked[2]]);
        return;
      }

      if (activeTool === 'reflect-center') {
        if (pickedPoints.length === 0) {
          setPickedPoints([label]);
          return;
        }
        const src = pickedPoints[0];
        setPickedPoints([]);
        executeReflectCenter(src, label);
        return;
      }

      if (activeTool === 'reflect-circle') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 3) {
          setPickedPoints(nextPicked);
          return;
        }
        setPickedPoints([]);
        executeReflectCircle(nextPicked[0], nextPicked[1], nextPicked[2]);
        return;
      }

      if (activeTool === 'rotate-pt') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 2) {
          setPickedPoints(nextPicked);
          return;
        }
        setPickedPoints([]);
        if (nextPicked[0] === nextPicked[1]) return;
        setTransformModal({
          isOpen: true,
          kind: 'rotate-pt',
          pts: nextPicked,
          title: `Quay điểm ${nextPicked[0]} quanh tâm ${nextPicked[1]}`,
          promptLabel: 'Nhập góc quay (độ):',
          defaultValue: '60',
          presets: ['30', '45', '60', '90', '-60', '-90', '180'],
        });
        return;
      }

      if (activeTool === 'translate-vec') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 3) {
          setPickedPoints(nextPicked);
          return;
        }
        setPickedPoints([]);
        executeTranslateVec(nextPicked[0], nextPicked[1], nextPicked[2]);
        return;
      }

      if (activeTool === 'homothety-pt') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 2) {
          setPickedPoints(nextPicked);
          return;
        }
        setPickedPoints([]);
        if (nextPicked[0] === nextPicked[1]) return;
        setTransformModal({
          isOpen: true,
          kind: 'homothety-pt',
          pts: nextPicked,
          title: `Phép vị tự điểm ${nextPicked[0]} tâm ${nextPicked[1]}`,
          promptLabel: 'Nhập tỉ số vị tự k (hỗ trợ phân số, vd: 2, 1/2, -0.5):',
          defaultValue: '2',
          presets: ['2', '1/2', '3/2', '-1', '-1/2'],
        });
        return;
      }

      if (activeTool === 'text-with-number') {
        const pos = activeVertices[label];
        if (pos) setTextNoteModal({ isOpen: true, targetLabel: label, pos: pos.clone() });
        return;
      }

      if (activeTool === 'intersection') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length === 2 && nextPicked[0] === nextPicked[1]) return;
        if (nextPicked.length < 4) {
          setPickedPoints(nextPicked);
          return;
        }
        if (nextPicked[2] === nextPicked[3]) return;
        setPickedPoints([]);
        const l1 = [nextPicked[0], nextPicked[1]];
        const l2 = [nextPicked[2], nextPicked[3]];
        if ((l1[0] === l2[0] && l1[1] === l2[1]) || (l1[0] === l2[1] && l1[1] === l2[0])) return;
        const pt = getLinesIntersection(activeVertices, l1, l2);
        if (!pt) {
          alert(
            `Hai đường thẳng ${l1[0]}${l1[1]} và ${l2[0]}${l2[1]} không cắt nhau trong không gian (chéo nhau hoặc song song)!`
          );
          return;
        }
        setIntersectionModal({ isOpen: true, line1: l1, line2: l2 });
        return;
      }

      if (activeTool === 'parallel-line') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 3) {
          setPickedPoints(nextPicked);
          return;
        }
        if (nextPicked[1] === nextPicked[2]) return;
        setPickedPoints([]);
        createDirectParallelLine(nextPicked[0], [nextPicked[1], nextPicked[2]]);
        return;
      }

      if (activeTool === 'perp-plane') {
        if (pickedPoints.includes(label)) return;
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 4) {
          setPickedPoints(nextPicked);
          return;
        }
        const [pSrc, aLbl, bLbl, cLbl] = nextPicked;
        const pA = activeVertices[aLbl];
        const pB = activeVertices[bLbl];
        const pC = activeVertices[cLbl];
        if (!pA || !pB || !pC) return;
        const cross = new THREE.Vector3().crossVectors(
          new THREE.Vector3().subVectors(pB, pA),
          new THREE.Vector3().subVectors(pC, pA)
        );
        if (cross.lengthSq() < 1e-6) {
          showToast(`Ba điểm ${aLbl}, ${bLbl}, ${cLbl} thẳng hàng, không xác định được mặt phẳng!`);
          return;
        }
        setPickedPoints([]);
        setPerpModal({
          isOpen: true,
          point: pSrc,
          targetLine: null,
          targetPlane: [aLbl, bLbl, cLbl],
          lineMode: 'plane',
        });
        return;
      }

      if (activeTool === 'perp-line' || activeTool === 'perp-segment' || activeTool === 'projection') {
        const nextPicked = [...pickedPoints, label];
        if (nextPicked.length < 3) {
          setPickedPoints(nextPicked);
          return;
        }
        if (nextPicked[1] === nextPicked[2]) return;
        setPickedPoints([]);
        setPerpModal({
          isOpen: true,
          point: nextPicked[0],
          targetLine: [nextPicked[1], nextPicked[2]],
          targetPlane: null,
          lineMode: activeTool === 'projection' ? 'point_only' : 'segment',
        });
      }
    },
    [
      activeTool,
      shape.labels,
      pickedPoints,
      activeVertices,
      dockOptions.promptPointLabel,
      handleCanvasPlaneVertexClick,
      completePolygon,
      addConnectionSafe,
      createEdgeRatioPoint,
      nextAvailableLabel,
      promptOrCreatePoint,
      updateTabState,
      createDirectParallelLine,
      executeReflectAxis,
      executeReflectCenter,
      executeReflectCircle,
      executeTranslateVec,
      showToast,
    ]
  );

  const handleEdgePointerMove = useCallback(
    (edge, hitPoint) => {
      if (!snapEnabled || !EDGE_SNAP_TOOLS.has(activeTool) || !hitPoint) {
        setHoveredEdgeSnap(null);
        return;
      }
      const res = computeSnapOnEdge(hitPoint, edge, activeVertices, customPoints, 0.045, snapEdgesList);
      let activeTarget = res.activeTarget;
      if (activeTool === 'midpoint' && activeTarget?.kind !== 'intersection') {
        activeTarget =
          res.targets.find(
            (t) =>
              t.kind === 'midpoint' ||
              (t.kind === 'intersection' && Math.abs(t.ratio - 0.5) <= 0.025)
          ) || activeTarget;
      }
      setHoveredEdgeSnap(
        activeTarget
          ? {
            edge,
            activeTarget,
          }
          : null
      );
    },
    [snapEnabled, activeTool, activeVertices, customPoints, snapEdgesList]
  );

  const handleEdgePointerLeave = useCallback(() => {
    setHoveredEdgeSnap(null);
  }, []);

  const handleCanvasEdgeClick = useCallback(
    (edge, hitPoint) => {
      if (activeTool === 'midpoint') {
        const res = computeSnapOnEdge(
          hitPoint || new THREE.Vector3().lerpVectors(activeVertices[edge[0]], activeVertices[edge[1]], 0.5),
          edge,
          activeVertices,
          customPoints,
          0.045,
          snapEdgesList
        );
        const midIntersection = snapEnabled
          ? res.targets.find((t) => t.kind === 'intersection' && Math.abs(t.ratio - 0.5) <= 0.025)
          : null;
        if (midIntersection) {
          if (midIntersection.existingLabel) {
            showToast(`Giao điểm ${midIntersection.existingLabel} đã nằm trên ${edge.join('')} và ${midIntersection.otherEdge.join('')}!`);
            return;
          }
          const lbl = createDirectIntersectionPoint(edge, midIntersection.otherEdge);
          if (lbl) {
            showToast(`Đã tạo giao điểm ${lbl} của ${edge.join('')} và ${midIntersection.otherEdge.join('')} (thuộc cả 2 đường)!`);
          }
          return;
        }
        const midTarget = res.targets.find((t) => t.kind === 'midpoint');
        if (midTarget?.existingLabel) {
          showToast(`Cạnh ${edge.join('')} đã có trung điểm ${midTarget.existingLabel} (đã bật gợi ý 1/4 & 3/4).`);
          return;
        }
        if (dockOptions.promptPointLabel) {
          setEdgePointModal({ isOpen: true, edge, initialRatio: 0.5 });
        } else {
          const lbl = createEdgeRatioPoint(edge, 0.5);
          showToast(`Đã tạo trung điểm ${lbl} của ${edge.join('')} — đã mở khóa gợi ý 1/4 & 3/4!`);
        }
        return;
      }

      if (activeTool === 'point-on-line' || activeTool === 'point-on-object' || activeTool === 'point') {
        const snap =
          snapEnabled && hitPoint
            ? computeSnapOnEdge(hitPoint, edge, activeVertices, customPoints, 0.045, snapEdgesList)
            : null;
        if (snap?.activeTarget) {
          if (snap.activeTarget.existingLabel) {
            showToast(`Điểm ${snap.activeTarget.existingLabel} đã nằm tại ${snap.activeTarget.label}!`);
            return;
          }
          if (snap.activeTarget.kind === 'intersection') {
            if (dockOptions.promptPointLabel) {
              setIntersectionModal({ isOpen: true, line1: edge, line2: snap.activeTarget.otherEdge });
            } else {
              const lbl = createDirectIntersectionPoint(edge, snap.activeTarget.otherEdge);
              if (lbl) {
                showToast(`Đã tạo giao điểm ${lbl} của ${edge.join('')} và ${snap.activeTarget.otherEdge.join('')} (thuộc cả 2 đường)!`);
              }
            }
            return;
          }
          if (dockOptions.promptPointLabel) {
            setEdgePointModal({ isOpen: true, edge, initialRatio: snap.activeTarget.ratio });
          } else {
            const lbl = createEdgeRatioPoint(edge, snap.activeTarget.ratio);
            const extra = snap.activeTarget.kind === 'midpoint' ? ' — đã mở khóa gợi ý 1/4 & 3/4!' : '!';
            showToast(`Đã tạo ${lbl} (${snap.activeTarget.label} của ${edge.join('')})${extra}`);
          }
          return;
        }
        if (
          (activeTool === 'point-on-object' || activeTool === 'point') &&
          hitPoint &&
          activeVertices[edge[0]] &&
          activeVertices[edge[1]]
        ) {
          const { t } = projectPointOntoSegment(hitPoint, activeVertices[edge[0]], activeVertices[edge[1]]);
          if (dockOptions.promptPointLabel) {
            setEdgePointModal({ isOpen: true, edge, initialRatio: Math.round(t * 100) / 100 });
          } else {
            const lbl = createEdgeRatioPoint(edge, t);
            showToast(`Đã gắn điểm ${lbl} lên cạnh ${edge.join('')}!`);
          }
          return;
        }
        setEdgePointModal({ isOpen: true, edge, initialRatio: null });
        return;
      }

      // Snap-to-point support for construction tools when Magnet is ON and hovering a division or intersection target
      if (snapEnabled && EDGE_SNAP_TOOLS.has(activeTool) && hitPoint) {
        const snap = computeSnapOnEdge(hitPoint, edge, activeVertices, customPoints, 0.045, snapEdgesList);
        if (snap.activeTarget) {
          const existingLbl = snap.activeTarget.existingLabel;
          if (existingLbl) {
            handleCanvasVertexClick(existingLbl);
            return;
          }
          if (snap.activeTarget.kind === 'intersection') {
            const defaultInter = nextAvailableLabel(['O', 'I', 'K', 'J', 'E', 'F', 'H', 'G', 'M', 'N', 'P', 'Q']);
            promptOrCreatePoint({
              title: `Đặt tên giao điểm ${edge.join('')} ∩ ${snap.activeTarget.otherEdge.join('')}`,
              defaultLabel: defaultInter,
              onConfirm: (lbl) => {
                const created = createDirectIntersectionPoint(edge, snap.activeTarget.otherEdge, lbl);
                if (created) {
                  showToast(`Bắt dính giao điểm: tạo ${created} (${edge.join('')} ∩ ${snap.activeTarget.otherEdge.join('')})`);
                  handleCanvasVertexClick(created);
                }
              },
            });
          } else {
            const defaultRatioLbl = nextAvailableLabel();
            promptOrCreatePoint({
              title: `Đặt tên điểm (${snap.activeTarget.label} của ${edge.join('')})`,
              defaultLabel: defaultRatioLbl,
              onConfirm: (lbl) => {
                const created = createEdgeRatioPoint(edge, snap.activeTarget.ratio, lbl);
                showToast(`Bắt dính ${snap.activeTarget.label}: tạo điểm ${created} ∈ ${edge.join('')}`);
                handleCanvasVertexClick(created);
              },
            });
          }
          return;
        }
      }

      if (activeTool === 'text-with-number') {
        const pt =
          hitPoint ||
          (activeVertices[edge[0]] && activeVertices[edge[1]]
            ? new THREE.Vector3().lerpVectors(activeVertices[edge[0]], activeVertices[edge[1]], 0.5)
            : null);
        if (pt) setTextNoteModal({ isOpen: true, targetLabel: edge.join(''), pos: pt.clone() });
      }
    },
    [
      activeTool,
      snapEnabled,
      activeVertices,
      customPoints,
      snapEdgesList,
      dockOptions.promptPointLabel,
      createEdgeRatioPoint,
      createDirectIntersectionPoint,
      nextAvailableLabel,
      promptOrCreatePoint,
      handleCanvasVertexClick,
      showToast,
    ]
  );

  // Modal Submit Handlers
  const handleEdgePointModalSubmit = ({ edge, label, ratio }) => {
    if (!activeVertices[edge[0]] || !activeVertices[edge[1]]) return;
    createEdgeRatioPoint(edge, ratio, label);
    setEdgePointModal({ isOpen: false, edge: null, initialRatio: null });
    const isMid = Math.abs(ratio - 0.5) < 0.02;
    showToast(`Đã tạo điểm ${label} trên cạnh ${edge[0]}${edge[1]}${isMid ? ' (mở khóa gợi ý 1/4 & 3/4)' : ''}!`);
  };

  const handleIntersectionModalSubmit = ({ line1, line2, label }) => {
    const pt = getLinesIntersection(activeVertices, line1, line2);
    let edgeData = null;
    let ratioData = null;
    if (pt) {
      for (const candLine of [line2, line1]) {
        if (!candLine || candLine.length < 2) continue;
        const [u, v] = candLine;
        const pU = activeVertices[u];
        const pV = activeVertices[v];
        if (pU && pV && shape.labels.includes(u) && shape.labels.includes(v)) {
          const dirEdge = new THREE.Vector3().subVectors(pV, pU);
          const dirPt = new THREE.Vector3().subVectors(pt, pU);
          const lenSq = dirEdge.lengthSq();
          if (lenSq > 1e-6) {
            edgeData = [u, v];
            ratioData = dirPt.dot(dirEdge) / lenSq;
            break;
          }
        }
      }
    }

    updateTabState((prev) => ({
      ...prev,
      customPoints: [
        ...prev.customPoints,
        {
          label,
          type: 'intersection',
          line1,
          line2,
          pos: pt ? pt.clone() : undefined,
          edge: edgeData,
          ratio: ratioData,
          desc: `Giao điểm ${label} của ${line1[0]}${line1[1]} và ${line2[0]}${line2[1]}`,
        },
      ],
      customVerticesMap: pt ? { ...prev.customVerticesMap, [label]: pt.clone() } : prev.customVerticesMap,
    }));
    setIntersectionModal({ isOpen: false, line1: null, line2: null });
    showToast(`Đã tạo giao điểm ${label} giữa ${line1[0]}${line1[1]} và ${line2[0]}${line2[1]}!`);
  };

  const handlePerpendicularModalSubmit = ({ point, targetLine, targetPlane, footLabel }) => {
    const source = activeVertices[point];
    if (!source) return;

    if (Array.isArray(targetPlane) && targetPlane.length === 3) {
      const pA = activeVertices[targetPlane[0]];
      const pB = activeVertices[targetPlane[1]];
      const pC = activeVertices[targetPlane[2]];
      const closest = projectPointOntoPlane(source, pA, pB, pC);
      if (!closest) return;

      const refTarget =
        targetPlane.find((lbl) => activeVertices[lbl] && closest.distanceTo(activeVertices[lbl]) >= 0.05) ||
        targetPlane[0];

      updateTabState((prev) => ({
        ...prev,
        customPoints: [
          ...prev.customPoints,
          {
            label: footLabel,
            pos: closest,
            type: 'perpendicular_plane',
            source: point,
            targetPlane,
            desc: `Hạ ${point}${footLabel} ⊥ (${targetPlane.join('')}) tại ${footLabel}`,
          },
        ],
        connections: [...prev.connections, [point, footLabel]],
        customRightAngles: [...prev.customRightAngles.filter((ang) => ang[1] !== footLabel), [point, footLabel, refTarget]],
        customVerticesMap: { ...prev.customVerticesMap, [footLabel]: closest },
      }));
      setPerpModal({ isOpen: false, point: null, targetLine: null, targetPlane: null, lineMode: 'segment' });
      showToast(`Đã hạ đoạn vuông góc ${point}${footLabel} ⊥ (${targetPlane.join('')})!`);
      return;
    }

    const target1 = activeVertices[targetLine?.[0]];
    const target2 = activeVertices[targetLine?.[1]];
    if (!target1 || !target2) return;

    const line3 = new THREE.Line3(target1, target2);
    const closest = new THREE.Vector3();
    line3.closestPointToPoint(source, true, closest);

    let refTarget = targetLine[1];
    if (activeVertices[refTarget] && closest.distanceTo(activeVertices[refTarget]) < 0.05) {
      refTarget = targetLine[0];
    }
    const pointOnly = perpModal.lineMode === 'point_only';

    updateTabState((prev) => ({
      ...prev,
      customPoints: [
        ...prev.customPoints,
        {
          label: footLabel,
          pos: closest,
          type: 'perpendicular',
          line1: [point, footLabel],
          targetLine: `${targetLine[0]}${targetLine[1]}`,
          desc: pointOnly
            ? `Hình chiếu ${footLabel} của ${point} lên ${targetLine[0]}${targetLine[1]}`
            : `Kẻ ${point}${footLabel} ⊥ ${targetLine[0]}${targetLine[1]} tại ${footLabel}`,
        },
      ],
      connections: pointOnly ? prev.connections : [...prev.connections, [point, footLabel]],
      customRightAngles: pointOnly
        ? prev.customRightAngles
        : [...prev.customRightAngles.filter((ang) => ang[1] !== footLabel), [point, footLabel, refTarget]],
      customVerticesMap: { ...prev.customVerticesMap, [footLabel]: closest },
    }));
    setPerpModal({ isOpen: false, point: null, targetLine: null, targetPlane: null, lineMode: 'segment' });
    showToast(
      pointOnly
        ? `Đã tạo hình chiếu vuông góc ${footLabel} của ${point} lên ${targetLine[0]}${targetLine[1]}!`
        : `Đã kẻ đoạn vuông góc ${point}${footLabel} ⊥ ${targetLine[0]}${targetLine[1]}!`
    );
  };

  const handleTransformModalSubmit = (rawVal, customPtLabel = null) => {
    const { kind, pts } = transformModal;
    setTransformModal((prev) => ({ ...prev, isOpen: false }));
    if (!pts || pts.length < 2) return;

    const findRefPt = (exclude) => shape.labels.find((l) => !exclude.includes(l) && activeVertices[l]) || null;

    if (kind === 'rotate-pt') {
      const [pLabel, oLabel] = pts;
      const deg = parseMathRatio(rawVal, 60);
      const refPt = findRefPt([pLabel, oLabel]);
      const newLbl = customPtLabel || makePrimeLabel(pLabel);
      updateTabState((prev) => ({
        ...prev,
        customPoints: [
          ...prev.customPoints,
          { label: newLbl, type: 'rotate_pt', source: pLabel, center: oLabel, angleDeg: deg, refPt, desc: `${newLbl} = Q(${oLabel}, ${deg}°)(${pLabel})` },
        ],
      }));
      showToast(`Đã quay ${pLabel} quanh ${oLabel} góc ${deg}° → ${newLbl}!`);
    } else if (kind === 'homothety-pt') {
      const [pLabel, oLabel] = pts;
      const k = parseMathRatio(rawVal, 2);
      const newLbl = customPtLabel || makePrimeLabel(pLabel);
      updateTabState((prev) => ({
        ...prev,
        customPoints: [
          ...prev.customPoints,
          { label: newLbl, type: 'homothety_pt', source: pLabel, center: oLabel, ratioK: k, desc: `${newLbl} = V(${oLabel}, k=${rawVal})(${pLabel})` },
        ],
      }));
      showToast(`Đã dựng ảnh vị tự ${newLbl} tâm ${oLabel} tỉ số k = ${rawVal}!`);
    } else if (kind === 'fixed-angle') {
      const [aLabel, bLabel] = pts;
      const deg = parseMathRatio(rawVal, 60);
      const refPt = findRefPt([aLabel, bLabel]);
      const newLbl = customPtLabel || makePrimeLabel(aLabel);
      updateTabState((prev) => ({
        ...prev,
        customPoints: [
          ...prev.customPoints,
          { label: newLbl, type: 'fixed_angle', armPt: aLabel, vertex: bLabel, angleDeg: deg, refPt, desc: `∠${aLabel}${bLabel}${newLbl} = ${deg}°` },
        ],
        connections: [...prev.connections, [bLabel, newLbl]],
        customAngles: [
          ...prev.customAngles,
          { id: `fixang-${Date.now()}`, p1: aLabel, vertex: bLabel, p3: newLbl, doubleArc: false, tickCount: 0, label: `${deg}°` },
        ],
      }));
      showToast(`Đã dựng góc ${aLabel}${bLabel}${newLbl} = ${deg}°!`);
    }
  };

  const handleTextNoteSubmit = (text) => {
    if (!textNoteModal.pos) return;
    updateTabState((prev) => ({
      ...prev,
      customTexts: [
        ...prev.customTexts,
        {
          id: `txt-${Date.now()}`,
          targetLabel: textNoteModal.targetLabel,
          pos: { x: textNoteModal.pos.x, y: textNoteModal.pos.y, z: textNoteModal.pos.z },
          text,
        },
      ],
    }));
    setTextNoteModal({ isOpen: false, targetLabel: null, pos: null });
    showToast(`Đã gắn ghi chú "${text}"!`);
  };

  const handleResetCanvasSelection = (mode) => {
    if (mode === 'plane_slot') {
      updateTabState((prev) => {
        const next = [...prev.selections];
        next[activeSelectionSlot] = [];
        return { ...prev, selections: next };
      });
      showToast('Đã xóa lựa chọn mặt hiện tại.');
    } else {
      setPickedPoints([]);
      showToast('Đã hủy lựa chọn.');
    }
  };

  const removeCustomPoint = useCallback((label) => {
    const neg = `_neg_${label}`;
    const toRemove = new Set([label, neg]);
    let changed = true;
    while (changed) {
      changed = false;
      customPoints.forEach((p) => {
        if (!toRemove.has(p.label)) {
          if (p.type === 'intersection') return;
          const dependsOnRemoved =
            (p.edge && p.edge.some((v) => toRemove.has(v))) ||
            (p.line1 && p.line1.some((v) => toRemove.has(v))) ||
            (p.line2 && p.line2.some((v) => toRemove.has(v))) ||
            (p.pts && p.pts.some((v) => toRemove.has(v))) ||
            (p.source && toRemove.has(p.source)) ||
            (p.center && toRemove.has(p.center)) ||
            (p.radiusPt && toRemove.has(p.radiusPt)) ||
            (p.armPt && toRemove.has(p.armPt)) ||
            (p.vertex && toRemove.has(p.vertex)) ||
            (p.axis && p.axis.some((v) => toRemove.has(v))) ||
            (p.vec && p.vec.some((v) => toRemove.has(v))) ||
            (p.targetPlane && p.targetPlane.some((v) => toRemove.has(v))) ||
            (p.targetLine && (toRemove.has(p.targetLine[0]) || toRemove.has(p.targetLine[1])));
          if (dependsOnRemoved) {
            toRemove.add(p.label);
            toRemove.add(`_neg_${p.label}`);
            changed = true;
          }
        }
      });
    }

    updateTabState((prev) => ({
      ...prev,
      customPoints: prev.customPoints
        .filter((p) => !toRemove.has(p.label))
        .map((p) => {
          if (p.type === 'intersection') {
            const dep = (p.line1 && p.line1.some((v) => toRemove.has(v))) || (p.line2 && p.line2.some((v) => toRemove.has(v)));
            if (dep) {
              const currentPos = activeVertices[p.label] || p.pos;
              return {
                ...p,
                pos: currentPos ? currentPos.clone() : p.pos,
                edge: p.edge && !p.edge.some((v) => toRemove.has(v)) ? p.edge : undefined,
                ratio: p.edge && !p.edge.some((v) => toRemove.has(v)) ? p.ratio : undefined,
                line1: p.line1 && !p.line1.some((v) => toRemove.has(v)) ? p.line1 : undefined,
                line2: p.line2 && !p.line2.some((v) => toRemove.has(v)) ? p.line2 : undefined,
                desc: `Điểm ${p.label}`,
              };
            }
          }
          return p;
        }),
      selections: compactSelectionsList(
        prev.selections.map((sel) => (sel.some((v) => toRemove.has(v)) ? [] : sel))
      ),
      customPolygons: prev.customPolygons.filter((poly) => !poly.pts.some((v) => toRemove.has(v))),
      connections: prev.connections.filter((c) => {
        const { from, to } = normalizeConn(c);
        return !toRemove.has(from) && !toRemove.has(to);
      }),
      customRightAngles: prev.customRightAngles.filter((ang) => !ang.some((v) => toRemove.has(v))),
      customAngles: prev.customAngles.filter((ang) => !toRemove.has(ang.p1) && !toRemove.has(ang.vertex) && !toRemove.has(ang.p3)),
      customCircles: prev.customCircles.filter((cr) =>
        cr.type === 'circumcircle'
          ? !cr.pts.some((v) => toRemove.has(v))
          : !toRemove.has(cr.center) && !toRemove.has(cr.edgePt) && !toRemove.has(cr.refPt)
      ),
    }));
  }, [customPoints, activeVertices, updateTabState]);

  const updateCustomPointRatio = useCallback(
    (label, newRatio) => {
      updateTabState((prev) => ({
        ...prev,
        customPoints: prev.customPoints.map((p) => (p.label === label ? { ...p, ratio: newRatio } : p)),
      }));
    },
    [updateTabState]
  );

  const handleDeleteSelectedObject = useCallback(() => {
    if (!selectedObject) return;
    if (selectedObject.kind === 'base_point') {
      showToast(`Đỉnh gốc ${selectedObject.label} của mô hình không thể xóa!`);
      return;
    }
    if (selectedObject.kind === 'base_edge') {
      showToast(`Cạnh gốc ${selectedObject.edge.join('')} của mô hình không thể xóa!`);
      return;
    }
    if (selectedObject.kind === 'point' || selectedObject.kind === 'parallel') {
      const targetLbl = selectedObject.label;
      removeCustomPoint(targetLbl);
      setSelectedObject(null);
      showToast(
        selectedObject.kind === 'parallel'
          ? `Đã xóa đường thẳng ${targetLbl}!`
          : `Đã xóa điểm ${targetLbl}!`
      );
    } else if (selectedObject.kind === 'plane') {
      const targetIdx = selectedObject.slotIndex;
      const planeName = selectedObject.labels?.join('') || `${targetIdx + 1}`;
      removeSelectionPlane(targetIdx);
      setSelectedObject(null);
      showToast(`Đã xóa chọn mặt phẳng ${planeName}!`);
    } else if (selectedObject.kind === 'connection') {
      const { index, from, to } = selectedObject;
      updateTabState((prev) => ({
        ...prev,
        connections: prev.connections.filter((_, idx) => idx !== index),
        customRightAngles: prev.customRightAngles.filter((ang) => {
          if (!ang || ang.length < 3) return true;
          const matchesLeg =
            (ang[1] === from && (ang[0] === to || ang[2] === to)) ||
            (ang[1] === to && (ang[0] === from || ang[2] === from));
          return !matchesLeg;
        }),
      }));
      setSelectedObject(null);
      showToast(`Đã xóa đường ${from}${to}!`);
    }
  }, [selectedObject, removeCustomPoint, removeSelectionPlane, updateTabState, showToast]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && activeTool === 'move-point' && selectedObject) {
        e.preventDefault();
        handleDeleteSelectedObject();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleSelectTool('move-point');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTool, selectedObject, handleDeleteSelectedObject, handleSelectTool]);

  // Manual Sidebar Form Handlers
  const handleAddPoint = () => {
    const label = newPointLabel.trim().toUpperCase();
    if (!label) return;
    if (activeLabels.includes(label)) {
      alert('Tên điểm đã tồn tại!');
      return;
    }
    const edge = newPointEdge.split(',');
    if (!newPointEdge || edge.length !== 2) {
      alert('Vui lòng chọn cạnh!');
      return;
    }
    let calculatedRatio = ratioNum / ratioDen;
    if (pointPlacement === 'extended_A') calculatedRatio = -(ratioNum / ratioDen);
    else if (pointPlacement === 'extended_B') calculatedRatio = 1 + ratioNum / ratioDen;
    createEdgeRatioPoint(edge, calculatedRatio, label);
    setNewPointLabel('');
  };

  const handleAddParallelPoint = () => {
    if (!parallelPoint || parallelLine.length < 2 || !parallelLabel) return;
    const pLabel = parallelLabel.trim();
    if (activeLabels.includes(pLabel)) {
      alert('Tên điểm đã tồn tại!');
      return;
    }
    const l1 = parallelLine[0].toUpperCase();
    const l2 = parallelLine[1].toUpperCase();
    if (!activeVertices[parallelPoint] || !activeVertices[l1] || !activeVertices[l2]) {
      alert('Các điểm nhập vào không hợp lệ!');
      return;
    }
    const P = activeVertices[parallelPoint];
    const v = new THREE.Vector3().subVectors(activeVertices[l2], activeVertices[l1]).multiplyScalar(0.95);
    const Q = new THREE.Vector3().copy(P).add(v);
    updateTabState((prev) => ({
      ...prev,
      customPoints: [
        ...prev.customPoints,
        { label: pLabel, type: 'parallel', edge: [parallelPoint, l1, l2], x: Q.x, y: Q.y, z: Q.z },
        { label: `_neg_${pLabel}`, type: 'parallel_neg', edge: [parallelPoint, l1, l2] },
      ],
      connections: [...prev.connections, [parallelPoint, pLabel], [parallelPoint, `_neg_${pLabel}`]],
    }));
    setParallelLabel('');
    setParallelLine('');
  };

  const parseLineInput = (raw) => {
    const s = raw.trim();
    const pl = parallelLines.find((l) => l.label === s);
    return pl ? pl.pts : s.toUpperCase().split('');
  };

  const handleAddIntersection = () => {
    const finalLabel = (newInterLabel.trim() || suggestedInterLabel).toUpperCase();
    if (!finalLabel) return;
    if (activeLabels.includes(finalLabel)) {
      alert('Tên điểm đã tồn tại!');
      return;
    }
    const l1 = parseLineInput(interLine1);
    const l2 = parseLineInput(interLine2);
    if (l1.length !== 2 || l2.length !== 2) {
      alert('Vui lòng nhập đúng 2 đỉnh cho mỗi đường, ví dụ: SA');
      return;
    }
    if (!activeLabels.includes(l1[0]) || !activeLabels.includes(l1[1]) || !activeLabels.includes(l2[0]) || !activeLabels.includes(l2[1])) {
      alert('Một số điểm không tồn tại!');
      return;
    }
    const pt = getLinesIntersection(activeVertices, l1, l2);
    if (!pt) {
      alert('Hai đường thẳng này không cắt nhau hoặc song song!');
      return;
    }
    handleIntersectionModalSubmit({ line1: l1, line2: l2, label: finalLabel });
    setSuggestedInterLabel(String.fromCharCode(finalLabel.charCodeAt(0) + 1));
    setNewInterLabel('');
    setInterLine1('');
    setInterLine2('');
  };

  const handleAddPerpendicularPoint = () => {
    if (!perpLineP1 || !perpLineP2 || !perpTargetLine || !perpPoint) return;
    const l1 = perpTargetLine[0];
    const l2 = perpTargetLine[1];
    if (!activeVertices[l1] || !activeVertices[l2] || !activeVertices[perpLineP1]) return;
    handlePerpendicularModalSubmit({ point: perpLineP1, targetLine: [l1, l2], footLabel: perpPoint });
    setPerpLineP1('');
    setPerpLineP2('');
    setPerpTargetLine('');
    setPerpPoint('');
  };

  // Relations calculation
  const relations = useMemo(() => {
    const results = [];
    for (let i = 0; i < selections.length; i++) {
      for (let j = i + 1; j < selections.length; j++) {
        const s1 = selections[i];
        const s2 = selections[j];
        if (s1.length >= 3 && s2.length >= 3) {
          const inter = getPlanesIntersection(activeVertices, s1, s2);
          results.push(inter ? { type: 'plane_plane_intersect', s1, s2, line: inter } : { type: 'plane_plane_parallel', s1, s2 });
        }
      }
    }
    return results;
  }, [selections, activeVertices]);

  const numPlanes = selections.filter((s) => s.length >= 3).length;
  const crossSectionPlane = numPlanes === 1 ? selections.find((s) => s.length >= 3) : null;

  const badgeCounts = useMemo(
    () => ({
      point: customPoints.filter((p) => p.type === 'free_point').length,
      'point-on-line': customPoints.filter((p) => !p.type && Math.abs((p.ratio ?? 0) - 0.5) >= 0.02).length,
      midpoint: customPoints.filter((p) => !p.type && Math.abs((p.ratio ?? 0) - 0.5) < 0.02).length,
      projection: customPoints.filter((p) => p.type === 'perpendicular').length,
      intersection: customPoints.filter((p) => p.type === 'intersection').length,
      'parallelogram-4th': customPoints.filter((p) => p.type === 'parallelogram_4th').length,
      'segment-2pt': connections.filter((c) => !isParallelConn(c) && normalizeConn(c).mode === 'segment' && !normalizeConn(c).dashed).length,
      'line-2pt': connections.filter((c) => !isParallelConn(c) && normalizeConn(c).mode === 'line').length,
      'ray-2pt': connections.filter((c) => !isParallelConn(c) && normalizeConn(c).mode === 'ray').length,
      'vector-2pt': connections.filter((c) => !isParallelConn(c) && normalizeConn(c).mode === 'vector' && !normalizeConn(c).dashed).length,
      'parallel-line': parallelLines.length,
      'perp-line': customPoints.filter((p) => p.type === 'perpendicular').length,
      'perp-plane': customPoints.filter((p) => p.type === 'perpendicular_plane').length,
      'angle-bisector': customPoints.filter((p) => p.type === 'angle_bisector').length,
      'plane-select': selections.filter((s) => s.length >= 3).length,
      'polygon-free': customPolygons.length,
      'circle-center-pt': customCircles.filter((c) => c.type !== 'circumcircle').length,
      circumcircle: customCircles.filter((c) => c.type === 'circumcircle').length,
      'right-angle-mark': customRightAngles.length,
      'angle-mark': customAngles.filter((a) => !a.doubleArc && !a.tickCount).length,
      'angle-double': customAngles.filter((a) => a.doubleArc).length,
      'equal-angle-mark': customAngles.filter((a) => a.tickCount === 1).length,
      'angle-double-tick': customAngles.filter((a) => a.tickCount === 2).length,
      'reflect-axis': customPoints.filter((p) => p.type === 'reflect_axis').length,
      'reflect-center': customPoints.filter((p) => p.type === 'reflect_center').length,
      'reflect-circle': customPoints.filter((p) => p.type === 'reflect_circle').length,
      'rotate-pt': customPoints.filter((p) => p.type === 'rotate_pt').length,
      'translate-vec': customPoints.filter((p) => p.type === 'translate_vec').length,
      'homothety-pt': customPoints.filter((p) => p.type === 'homothety_pt').length,
      'text-with-number': customTexts.length,
    }),
    [customPoints, connections, isParallelConn, parallelLines, selections, customPolygons, customCircles, customRightAngles, customAngles, customTexts]
  );

  const activeToolMeta = CONSTRUCTION_3D_TOOL_META[activeTool] || CONSTRUCTION_3D_TOOL_META['move-point'];
  const totalConstructedCount =
    customPoints.filter((p) => !p.label.startsWith('_neg_')).length +
    connections.filter((c) => !normalizeConn(c).from.startsWith('_neg_') && !normalizeConn(c).to.startsWith('_neg_')).length +
    customPolygons.length +
    customCircles.length +
    customAngles.length +
    customTexts.length;

  return (
    <div className="space-geom-container">
      <div className="space-geom-sidebar">
        <h3 className="space-geom-title">Hình học không gian</h3>

        {/* Two tabs: Quan hệ song song & Quan hệ vuông góc */}
        <div className="sg-mode-tabs" role="tablist" aria-label="Phân loại hình học không gian">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'parallel'}
            className={`sg-mode-tab ${activeTab === 'parallel' ? 'active' : ''}`}
            onClick={() => handleSwitchTab('parallel')}
          >
            Quan hệ song song
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'perpendicular'}
            className={`sg-mode-tab ${activeTab === 'perpendicular' ? 'active' : ''}`}
            onClick={() => handleSwitchTab('perpendicular')}
          >
            Quan hệ vuông góc
          </button>
        </div>

        {/* Shape Selector & Edit Point */}
        <div key={activeTab} className="control-group subtab-panel-smooth">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label style={{ margin: 0, fontWeight: 600, color: 'var(--text-primary)' }}>Chọn mô hình</label>
            <button
              type="button"
              onClick={() => updateTabState({ swapVertices: !swapVertices })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '3px 9px',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                borderRadius: '999px',
                transition: 'all 0.2s',
                border: `1px solid ${swapVertices ? 'var(--primary-color)' : 'var(--border-color)'}`,
                background: swapVertices ? 'var(--accent-soft)' : 'var(--surface-raised)',
                color: swapVertices ? 'var(--primary-color)' : 'var(--text-secondary)',
              }}
            >
              Đổi{' '}
              {selectedShape.startsWith('tetra') || selectedShape === 'tetrahedron'
                ? 'C ⇄ D'
                : selectedShape.startsWith('tri') || selectedShape === 'triangularPyramid' || selectedShape.includes('tri_') || selectedShape.includes('_t_')
                  ? 'B ⇄ C'
                  : 'B ⇄ D'}
            </button>
          </div>
          <ShapeHierarchySelect
            value={selectedShape}
            onChange={handleSelectShape}
            categories={activeCategories}
            shapes={activeShapesDict}
          />

          {/* CHECKBOX SỬA ĐIỂM */}
          <div
            style={{
              marginTop: '8px',
              padding: '8px 10px',
              borderRadius: '8px',
              background: isEditingPoints ? (isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff') : 'var(--surface-raised)',
              border: `1.5px solid ${isEditingPoints ? (isDark ? 'rgba(96, 165, 250, 0.5)' : '#60a5fa') : 'var(--border-color)'}`,
              transition: 'all 0.2s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  margin: 0,
                  fontWeight: 600,
                  fontSize: '13px',
                  color: isEditingPoints ? (isDark ? '#93c5fd' : '#1d4ed8') : 'var(--text-primary)',
                  userSelect: 'none',
                }}
              >
                <input
                  type="checkbox"
                  checked={isEditingPoints}
                  onChange={(e) => setIsEditingPoints(e.target.checked)}
                  style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: 'var(--primary-color)' }}
                />
                <span>Sửa điểm</span>
              </label>

              {Object.keys(customVerticesMap).length > 0 && (
                <button
                  type="button"
                  onClick={() => updateTabState({ customVerticesMap: {} })}
                  title="Khôi phục tọa độ gốc ban đầu"
                  style={{
                    border: isDark ? '1px solid rgba(248, 113, 113, 0.45)' : '1px solid #fecaca',
                    background: isDark ? 'rgba(239, 68, 68, 0.16)' : '#fef2f2',
                    color: isDark ? '#fca5a5' : '#ef4444',
                    width: '26px',
                    height: '26px',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '14px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ⟲
                </button>
              )}
            </div>

            {isEditingPoints && (
              <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: `1px solid ${isDark ? 'rgba(96, 165, 250, 0.35)' : '#bfdbfe'}`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {shape.labels.map((lbl) => (
                    <button
                      key={`edit-tab-${lbl}`}
                      type="button"
                      onClick={() => updateTabState({ selectedEditPoint: lbl })}
                      style={{
                        padding: '4px 10px',
                        fontSize: '12px',
                        fontWeight: 700,
                        borderRadius: '6px',
                        cursor: 'pointer',
                        border: selectedEditPoint === lbl ? '1.5px solid #2563eb' : '1px solid var(--border-color)',
                        background: selectedEditPoint === lbl ? '#2563eb' : 'var(--surface-color)',
                        color: selectedEditPoint === lbl ? '#ffffff' : 'var(--text-primary)',
                      }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {selectedEditPoint &&
                  swappedBaseVertices[selectedEditPoint] &&
                  (() => {
                    const pt = swappedBaseVertices[selectedEditPoint];
                    const mathX = pt.x;
                    const mathY = pt.z;
                    const mathZ = pt.y + 1;
                    return (
                      <div style={{ background: 'var(--surface-color)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            Tọa độ {selectedEditPoint}:
                          </span>
                          {isTeacher ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                              {hasTeacherDefault && (
                                <button
                                  type="button"
                                  onClick={handleResetToSystemDefault}
                                  style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: '11px', cursor: 'pointer', textDecoration: 'underline' }}
                                >
                                  Khôi phục gốc
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={handleSaveAsDefault}
                                disabled={isSavingDefault}
                                style={{
                                  border: 'none',
                                  background: isSavedSuccess ? (isDark ? 'rgba(16, 185, 129, 0.2)' : '#dcfce7') : 'transparent',
                                  color: isSavedSuccess ? (isDark ? '#6ee7b7' : '#15803d') : (isDark ? '#60a5fa' : '#2563eb'),
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  cursor: isSavingDefault ? 'wait' : 'pointer',
                                  padding: isSavedSuccess ? '2px 6px' : '0',
                                  borderRadius: '4px',
                                  textDecoration: isSavedSuccess ? 'none' : 'underline',
                                }}
                              >
                                {isSavedSuccess ? '✓ Đã lưu mặc định' : isSavingDefault ? 'Đang lưu...' : 'Đặt mặc định'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={handleResetCurrentPoint}
                              style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', fontSize: '11px', cursor: 'pointer', textDecoration: 'underline' }}
                            >
                              Đặt lại điểm này
                            </button>
                          )}
                        </div>

                        {[
                          { axis: 'X', color: '#ef4444', val: mathX, min: -5, max: 5, onChange: (v) => updateMathCoord(selectedEditPoint, v, mathY, mathZ) },
                          { axis: 'Y', color: '#10b981', val: mathY, min: -5, max: 5, onChange: (v) => updateMathCoord(selectedEditPoint, mathX, v, mathZ) },
                          { axis: 'Z', color: '#3b82f6', val: mathZ, min: -2, max: 6, onChange: (v) => updateMathCoord(selectedEditPoint, mathX, mathY, v) },
                        ].map((s) => (
                          <div key={s.axis} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                            <span style={{ width: '22px', fontWeight: 700, color: s.color }}>{s.axis}:</span>
                            <input
                              type="range"
                              min={s.min}
                              max={s.max}
                              step="0.1"
                              value={s.val}
                              onChange={(e) => s.onChange(parseFloat(e.target.value))}
                              style={{ flex: 1, cursor: 'pointer' }}
                            />
                            <span style={{ width: '42px', textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {s.val.toFixed(1)}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
              </div>
            )}
          </div>
        </div>

        {/* Active Tool Panel */}
        <div className="geogebra-active-panel">
          <div
            className="geogebra-tool-banner"
            style={{
              background: 'linear-gradient(135deg, #fdf7f7 0%, #ffffff 100%)',
              borderColor: '#e8d4d7',
              borderLeftColor: '#6b1420',
            }}
          >
            <div className="geogebra-tool-banner-title" style={{ color: '#5b121b' }}>
              <ConstructionMiniIcon id={activeTool} />
              <span>{activeToolMeta.label}</span>
            </div>
            <div className="geogebra-tool-banner-desc">{activeToolMeta.shortDesc}</div>
          </div>

          {selections.some((s) => s.length >= 3) && (
            <div className="selection-panel" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {selections.map((sel, idx) => {
                if (sel.length < 3) return null;
                const colorInfo = SELECTION_SLOT_COLORS[idx % SELECTION_SLOT_COLORS.length];
                const isActiveCard = activeTool === 'plane-select' && activeSelectionSlot === idx;
                return (
                  <div
                    className="control-group"
                    key={`sel-${idx}`}
                    onClick={() => {
                      if (activeTool === 'plane-select') setActiveSelectionSlot(idx);
                    }}
                    style={{
                      margin: 0,
                      borderLeft: `4px solid ${colorInfo.primary}`,
                      paddingLeft: '8px',
                      boxShadow: isActiveCard ? `0 0 0 1px ${colorInfo.primary}40` : undefined,
                      borderRadius: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label style={{ margin: 0, fontSize: '13px', color: colorInfo.text, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: colorInfo.primary }} />
                        Mặt phẳng {idx + 1}
                      </label>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {numPlanes === 1 && (
                          <label style={{ fontSize: '11px', color: '#16a34a', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '3px', cursor: 'pointer', margin: 0 }}>
                            <input
                              type="checkbox"
                              checked={showCrossSection}
                              onChange={(e) => updateTabState({ showCrossSection: e.target.checked })}
                              style={{ accentColor: '#16a34a', cursor: 'pointer' }}
                            />
                            Thiết diện
                          </label>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setView2DPlane(sel);
                          }}
                          style={{ fontSize: '11px', color: colorInfo.primary, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', fontWeight: 600 }}
                        >
                          Xem 2D
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSelectionPlane(idx);
                            if (selectedObject?.kind === 'plane' && selectedObject.slotIndex === idx) {
                              setSelectedObject(null);
                            }
                          }}
                          style={{ fontSize: '11px', color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                    <div className="vertex-selector">
                      {pointLabels.map((v) => {
                        const isSelectedInThisSlot = sel.includes(v);
                        return (
                          <button
                            key={`p-${idx}-${v}`}
                            type="button"
                            className={`vertex-btn ${isSelectedInThisSlot ? 'active' : ''}`}
                            style={
                              isSelectedInThisSlot
                                ? { backgroundColor: colorInfo.bg, color: colorInfo.text, borderColor: colorInfo.primary, fontWeight: 'bold' }
                                : undefined
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSelectionVertex(idx, v);
                            }}
                          >
                            {v}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {(activeTool === 'point-on-line' || activeTool === 'point-on-object' || activeTool === 'midpoint') && (
            <div className="feature-card" style={{ background: 'var(--surface-color)', borderRadius: '12px', padding: '14px', border: '1px solid var(--border-color)' }}>
              <label style={{ color: 'var(--primary-color)', fontWeight: 'bold', display: 'block', marginBottom: '10px', fontSize: '13px' }}>
                + Nhập nhanh điểm trên cạnh
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                <input
                  type="text"
                  className="geom-select"
                  style={{ width: '42px', padding: '0.35rem', textAlign: 'center', borderRadius: '8px', border: '1px solid var(--border-color)' }}
                  value={newPointLabel}
                  onChange={(e) => setNewPointLabel(e.target.value.toUpperCase())}
                  maxLength={2}
                  placeholder={suggestedEdgeLabel}
                />
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>∈</span>
                <select
                  className="geom-select"
                  style={{ flex: 1, padding: '0.35rem 0.5rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '13px' }}
                  value={newPointEdge}
                  onChange={(e) => setNewPointEdge(e.target.value)}
                >
                  <option value="">Chọn cạnh</option>
                  {selectableEdges.map((edge, i) => (
                    <option key={`opt-edge-${i}`} value={edge.join(',')}>
                      {edge.join('')}
                    </option>
                  ))}
                </select>
                <button type="button" className="mode-btn" style={{ padding: '0.35rem 0.75rem', borderRadius: '8px', fontSize: '12.5px', fontWeight: 600 }} onClick={handleAddPoint}>
                  Thêm
                </button>
              </div>
              <div style={{ display: 'flex', gap: '4px', marginBottom: '8px' }}>
                {[
                  { id: 'inside', label: 'Trong đoạn' },
                  { id: 'extended_A', label: 'Tia đối A' },
                  { id: 'extended_B', label: 'Tia đối B' },
                ].map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    className={`geom-placement-tab ${pointPlacement === pl.id ? 'active' : ''}`}
                    style={{ padding: '3px 6px', fontSize: '11px' }}
                    onClick={() => {
                      setPointPlacement(pl.id);
                      setRatioNum(1);
                      setRatioDen(pl.id === 'inside' ? 2 : 1);
                    }}
                  >
                    {pl.label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                <span>Tỉ lệ:</span>
                <input type="number" min="1" className="geom-select" value={ratioNum} onChange={(e) => setRatioNum(parseInt(e.target.value, 10) || 1)} style={{ width: '44px', padding: '0.25rem', textAlign: 'center', borderRadius: '6px' }} />
                <span>/</span>
                <input type="number" min="1" className="geom-select" value={ratioDen} onChange={(e) => setRatioDen(Math.max(1, parseInt(e.target.value, 10) || 1))} style={{ width: '44px', padding: '0.25rem', textAlign: 'center', borderRadius: '6px' }} />
                <span>{newPointEdge ? newPointEdge.split(',').join('') : 'cạnh'}</span>
              </div>
            </div>
          )}

          {(activeTool === 'segment-2pt' || activeTool === 'line-2pt' || activeTool === 'ray-2pt' || activeTool === 'vector-2pt') && (
            <div className="feature-card" style={{ background: 'var(--surface-color)', borderRadius: '12px', padding: '14px', border: '1px solid var(--border-color)' }}>
              <label style={{ color: 'var(--primary-color)', fontWeight: 'bold', display: 'block', marginBottom: '10px', fontSize: '13px' }}>
                + Nối nhanh hai điểm
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <select className="geom-select" style={{ flex: 1, padding: '0.4rem', borderRadius: '8px', fontSize: '13px' }} value={connectP1} onChange={(e) => setConnectP1(e.target.value)}>
                  <option value="">Điểm 1</option>
                  {pointLabels.map((v) => <option key={`cp1-${v}`} value={v}>{v}</option>)}
                </select>
                <select className="geom-select" style={{ flex: 1, padding: '0.4rem', borderRadius: '8px', fontSize: '13px' }} value={connectP2} onChange={(e) => setConnectP2(e.target.value)}>
                  <option value="">Điểm 2</option>
                  {pointLabels.map((v) => <option key={`cp2-${v}`} value={v}>{v}</option>)}
                </select>
                <button
                  type="button"
                  className="mode-btn"
                  style={{ padding: '0.4rem 0.9rem', borderRadius: '8px', fontSize: '12.5px', fontWeight: 600 }}
                  onClick={() => {
                    if (connectP1 && connectP2 && connectP1 !== connectP2) {
                      const mode = activeTool === 'line-2pt' ? 'line' : activeTool === 'ray-2pt' ? 'ray' : activeTool === 'vector-2pt' ? 'vector' : 'segment';
                      addConnectionSafe(connectP1, connectP2, { mode, arrowEnd: mode === 'vector' });
                      setConnectP1('');
                      setConnectP2('');
                    }
                  }}
                >
                  Nối
                </button>
              </div>
            </div>
          )}

          {activeTool === 'parallel-line' && (
            <div className="feature-card" style={{ background: 'var(--surface-color)', borderRadius: '12px', padding: '14px', border: '1px solid var(--border-color)' }}>
              <label style={{ color: 'var(--primary-color)', fontWeight: 'bold', display: 'block', marginBottom: '10px', fontSize: '13px' }}>
                + Kẻ đường song song
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <select className="geom-select" style={{ width: '68px', padding: '0.35rem', borderRadius: '8px', fontSize: '13px' }} value={parallelPoint} onChange={(e) => setParallelPoint(e.target.value)}>
                  <option value="">Qua</option>
                  {pointLabels.map((v) => <option key={`pp1-${v}`} value={v}>{v}</option>)}
                </select>
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>//</span>
                <input type="text" className="geom-select" style={{ width: '50px', padding: '0.35rem', textAlign: 'center', borderRadius: '8px', fontSize: '13px' }} value={parallelLine} onChange={(e) => setParallelLine(e.target.value)} maxLength={2} placeholder="AB" />
                <input type="text" className="geom-select" style={{ width: '50px', padding: '0.35rem', textAlign: 'center', borderRadius: '8px', fontSize: '13px' }} value={parallelLabel} onChange={(e) => setParallelLabel(e.target.value)} maxLength={2} placeholder="d1" />
                <button type="button" className="mode-btn" style={{ padding: '0.35rem 0.75rem', borderRadius: '8px', fontSize: '12.5px' }} onClick={handleAddParallelPoint}>Kẻ</button>
              </div>
            </div>
          )}

          {(activeTool === 'perp-line' || activeTool === 'perp-segment' || activeTool === 'projection') && (
            <div className="feature-card" style={{ background: 'var(--surface-color)', borderRadius: '12px', padding: '14px', border: '1px solid var(--border-color)' }}>
              <label style={{ color: 'var(--primary-color)', fontWeight: 'bold', display: 'block', marginBottom: '10px', fontSize: '13px' }}>
                + Hạ đường vuông góc
              </label>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder="AH"
                  maxLength={2}
                  className="geom-select"
                  style={{ width: '48px', padding: '0.35rem', textAlign: 'center', borderRadius: '8px', textTransform: 'uppercase', fontSize: '13px' }}
                  value={perpLineP1 + perpLineP2}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setPerpLineP1(val[0] || '');
                    setPerpLineP2(val[1] || '');
                  }}
                />
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>⊥</span>
                <input type="text" placeholder="BC" maxLength={2} className="geom-select" style={{ width: '48px', padding: '0.35rem', textAlign: 'center', borderRadius: '8px', textTransform: 'uppercase', fontSize: '13px' }} value={perpTargetLine} onChange={(e) => setPerpTargetLine(e.target.value.toUpperCase())} />
                <span style={{ fontSize: '12.5px' }}>tại</span>
                <input type="text" placeholder="H" maxLength={1} className="geom-select" style={{ width: '38px', padding: '0.35rem', textAlign: 'center', borderRadius: '8px', textTransform: 'uppercase', fontSize: '13px' }} value={perpPoint} onChange={(e) => setPerpPoint(e.target.value.toUpperCase())} />
                <button type="button" className="mode-btn" style={{ padding: '0.35rem 0.75rem', borderRadius: '8px', fontSize: '12.5px', marginLeft: 'auto' }} onClick={handleAddPerpendicularPoint} disabled={!perpLineP1 || !perpLineP2 || !perpTargetLine || !perpPoint}>
                  Kẻ
                </button>
              </div>
            </div>
          )}

          {activeTool === 'intersection' && (
            <div className="feature-card" style={{ background: 'var(--surface-color)', borderRadius: '12px', padding: '14px', border: '1px solid var(--border-color)' }}>
              <label style={{ color: 'var(--primary-color)', fontWeight: 'bold', display: 'block', marginBottom: '10px', fontSize: '13px' }}>
                + Giao điểm 2 đường
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <input type="text" className="geom-select" style={{ width: '44px', padding: '0.35rem', textAlign: 'center', borderRadius: '8px', fontSize: '13px' }} value={interLine1} onChange={(e) => setInterLine1(e.target.value)} maxLength={2} placeholder="AC" />
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>∩</span>
                <input type="text" className="geom-select" style={{ width: '44px', padding: '0.35rem', textAlign: 'center', borderRadius: '8px', fontSize: '13px' }} value={interLine2} onChange={(e) => setInterLine2(e.target.value)} maxLength={2} placeholder="BD" />
                <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>=</span>
                <input type="text" className="geom-select" style={{ width: '38px', padding: '0.35rem', textAlign: 'center', borderRadius: '8px', fontSize: '13px' }} value={newInterLabel} onChange={(e) => setNewInterLabel(e.target.value)} maxLength={2} placeholder={suggestedInterLabel} />
                <button type="button" className="mode-btn" style={{ padding: '0.35rem 0.7rem', borderRadius: '8px', fontSize: '12.5px', marginLeft: 'auto' }} onClick={handleAddIntersection}>Tạo</button>
              </div>
            </div>
          )}

          {/* Constructed Objects Summary */}
          <div className="feature-card" style={{ background: 'var(--surface-color)', borderRadius: '12px', padding: '14px', border: '1px solid var(--border-color)' }}>
            {activeTool === 'move-point' && (
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.55, marginBottom: '10px', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
                💡 <b>Thao tác trên hình 3D:</b>
                <br />• <b>Kéo chuột trái:</b> Xoay đa chiều mô hình.
                <br />• <b>Chuột phải / Lăn chuột:</b> Di chuyển / Phóng to thu nhỏ.
                <br />• <b>Chọn &amp; xóa đối tượng:</b> Bấm chọn điểm, đường hoặc mặt phẳng đã tô đậm, rồi nhấn <b>Delete</b> / <b>Backspace</b> để xóa.
                <br />• <b>Thanh dựng hình bên trái:</b> Đủ công cụ Điểm, Đoạn/Đường/Véc tơ, Vuông góc/Song song/Phân giác, Phép biến hình &amp; Nam châm bắt dính.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ fontSize: '11.5px', fontWeight: 'bold', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                Đối tượng đã tạo ({totalConstructedCount}):
              </div>
              {totalConstructedCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedObject(null);
                    updateTabState({
                      customPoints: [],
                      connections: [],
                      customPolygons: [],
                      customRightAngles: [],
                      customAngles: [],
                      customCircles: [],
                      customTexts: [],
                    });
                  }}
                  style={{ border: 'none', background: 'transparent', color: '#ef4444', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Xóa hết
                </button>
              )}
            </div>

            {totalConstructedCount === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                Chưa có đối tượng dựng thêm. Chọn công cụ trên thanh dọc bên trái khung 3D để bắt đầu.
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {customPoints
                  .filter((p) => !p.type)
                  .map((p) => (
                    <span key={`p-${p.label}`} style={{ fontSize: '12px', background: isDark ? 'rgba(16, 185, 129, 0.14)' : '#f0fdf4', color: isDark ? '#6ee7b7' : '#166534', padding: '3px 8px', borderRadius: '6px', border: isDark ? '1px solid rgba(52, 211, 153, 0.35)' : '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <span style={{ fontWeight: 600 }}>{`${p.label} ∈ ${p.edge.join('')}`}</span>
                      <span style={{ fontSize: '11px', background: isDark ? 'rgba(16, 185, 129, 0.25)' : '#dcfce7', padding: '1px 5px', borderRadius: '4px', color: isDark ? '#a7f3d0' : '#15803d', fontWeight: 700 }}>
                        {formatRatioBadge(p.ratio, p.edge?.[0], p.edge?.[1])}
                      </span>
                      <button type="button" onClick={() => removeCustomPoint(p.label)} style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', padding: '0 2px', fontWeight: 'bold' }}>×</button>
                    </span>
                  ))}

                {customPoints
                  .filter((p) => p.type && !p.type.startsWith('parallel'))
                  .map((p) => (
                    <span key={`cp-${p.label}`} style={{ fontSize: '12px', background: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2', color: isDark ? '#fca5a5' : '#991b1b', padding: '3px 8px', borderRadius: '6px', border: isDark ? '1px solid rgba(248, 113, 113, 0.35)' : '1px solid #fecaca', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {p.desc || (p.line1 && p.line2 ? `${p.label} (${lineName(p.line1)} ∩ ${lineName(p.line2)})` : p.label)}
                      <button type="button" onClick={() => removeCustomPoint(p.label)} style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', padding: '0 2px', fontWeight: 'bold' }}>×</button>
                    </span>
                  ))}

                {parallelLines.map((l) => (
                  <span key={`pconn-${l.label}`} style={{ fontSize: '12px', background: isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff', color: isDark ? '#93c5fd' : '#1e40af', padding: '3px 8px', borderRadius: '6px', border: isDark ? '1px solid rgba(96, 165, 250, 0.35)' : '1px solid #bfdbfe', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {l.label}
                    <button type="button" onClick={() => removeCustomPoint(l.label)} style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>×</button>
                  </span>
                ))}

                {connections.map((c, i) => {
                  if (isParallelConn(c)) return null;
                  const { from, to, mode, dashed } = normalizeConn(c);
                  if (dashed) return null; // transform dashed links are tied to their transformed points
                  return (
                    <span key={`conn-${i}`} style={{ fontSize: '12px', background: 'var(--surface-raised)', color: 'var(--text-primary)', padding: '3px 8px', borderRadius: '6px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {mode === 'line' ? `đt ${from}${to}` : mode === 'ray' ? `tia ${from}${to}` : mode === 'vector' ? `vec(${from}${to})` : `${from}${to}`}
                      <button type="button" onClick={() => updateTabState((prev) => ({ ...prev, connections: prev.connections.filter((_, idx) => idx !== i) }))} style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>×</button>
                    </span>
                  );
                })}

                {customPolygons.map((poly) => (
                  <span key={poly.id} style={{ fontSize: '12px', background: isDark ? 'rgba(249, 115, 22, 0.14)' : '#fff7ed', color: isDark ? '#fdba74' : '#9a3412', padding: '3px 8px', borderRadius: '6px', border: isDark ? '1px solid rgba(251, 146, 60, 0.35)' : '1px solid #fed7aa', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    Đa giác ({poly.pts.join('')})
                    <button type="button" onClick={() => updateTabState((prev) => ({ ...prev, customPolygons: prev.customPolygons.filter((x) => x.id !== poly.id) }))} style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>×</button>
                  </span>
                ))}

                {customCircles.map((cr) => (
                  <span key={cr.id} style={{ fontSize: '12px', background: isDark ? 'rgba(6, 182, 212, 0.14)' : '#ecfeff', color: isDark ? '#67e8f9' : '#0e7490', padding: '3px 8px', borderRadius: '6px', border: isDark ? '1px solid rgba(34, 211, 238, 0.35)' : '1px solid #a5f3fc', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {cr.type === 'circumcircle' ? `(${cr.pts.join('')})` : `(${cr.center}; ${cr.center}${cr.edgePt})`}
                    <button type="button" onClick={() => updateTabState((prev) => ({ ...prev, customCircles: prev.customCircles.filter((x) => x.id !== cr.id) }))} style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>×</button>
                  </span>
                ))}

                {customAngles.map((ang) => (
                  <span key={ang.id} style={{ fontSize: '12px', background: isDark ? 'rgba(244, 63, 94, 0.14)' : '#fff1f2', color: isDark ? '#fda4af' : '#9f1239', padding: '3px 8px', borderRadius: '6px', border: isDark ? '1px solid rgba(251, 113, 133, 0.35)' : '1px solid #fecdd3', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    ∠{ang.p1}{ang.vertex}{ang.p3}
                    <button type="button" onClick={() => updateTabState((prev) => ({ ...prev, customAngles: prev.customAngles.filter((x) => x.id !== ang.id) }))} style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>×</button>
                  </span>
                ))}

                {customTexts.map((txt) => (
                  <span key={txt.id} style={{ fontSize: '12px', background: isDark ? 'rgba(245, 158, 11, 0.14)' : '#fffbeb', color: isDark ? '#fcd34d' : '#92400e', padding: '3px 8px', borderRadius: '6px', border: isDark ? '1px solid rgba(251, 191, 36, 0.35)' : '1px solid #fde68a', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    &ldquo;{txt.text}&rdquo;
                    <button type="button" onClick={() => updateTabState((prev) => ({ ...prev, customTexts: prev.customTexts.filter((x) => x.id !== txt.id) }))} style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>×</button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT 3D VIEWPORT */}
      <div className="space-geom-main">
        <div className="canvas-container" style={{ position: 'relative' }}>
          <ChalkFlowConstructionDock
            activeTool={activeTool}
            onSelectTool={handleSelectTool}
            snapEnabled={snapEnabled}
            onToggleSnap={() => setSnapEnabled((s) => !s)}
            options={dockOptions}
            onToggleOption={(key) => setDockOptions((prev) => ({ ...prev, [key]: !prev[key] }))}
            badgeCounts={badgeCounts}
          />

          <CanvasInstructionBar
            activeTool={activeTool}
            snapEnabled={snapEnabled}
            activeSelectionSlot={activeSelectionSlot}
            setActiveSelectionSlot={setActiveSelectionSlot}
            selections={selections}
            pickedPoints={pickedPoints}
            selectedObject={selectedObject}
            onDeleteSelected={handleDeleteSelectedObject}
            onClearSelectedObject={() => setSelectedObject(null)}
            onResetSelection={handleResetCanvasSelection}
            onCompletePolygon={() => completePolygon(pickedPoints)}
          />

          <button
            type="button"
            onClick={resetView}
            title="Về vị trí ban đầu"
            aria-label="Về vị trí ban đầu"
            className="sg-reset-view-btn"
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
              zIndex: 20,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              padding: 0,
              cursor: 'pointer',
              color: 'var(--text-primary)',
              background: isDark ? 'rgba(17, 34, 64, 0.92)' : 'rgba(255,255,255,0.95)',
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            }}
          >
            <RotateCw size={16} />
          </button>

          {view2DPlane && (
            <Plane2DViewer
              planeLabels={view2DPlane}
              vertices={activeVertices}
              connections={connections.map((c) => {
                const { from, to } = normalizeConn(c);
                return [from, to];
              })}
              shapeEdges={shape.edges}
              customPoints={customPoints}
              onClose={() => setView2DPlane(null)}
            />
          )}

          <Canvas
            camera={{ position: [0, 4.5, 10.5], fov: 45 }}
            gl={{ preserveDrawingBuffer: true, antialias: true }}
            style={{ width: '100%', height: '100%', background: palette.threeBg }}
            onPointerMissed={() => {
              if (activeTool === 'move-point') setSelectedObject(null);
            }}
            onCreated={({ camera, scene, gl }) => {
              scene.background = new THREE.Color(palette.threeBg);
              gl.setClearColor(palette.threeBg, 1);
              camera.lookAt(0, 0.5, 0);
              setTimeout(() => setMounted(true), 100);
            }}
          >
            <color key={palette.threeBg} attach="background" args={[palette.threeBg]} />
            <ambientLight intensity={0.6} />
            <pointLight position={[10, 10, 10]} intensity={0.8} />
            <pointLight position={[-10, -10, -10]} intensity={0.3} />

            <OrbitControls
              ref={controlsRef}
              makeDefault
              enableDamping
              minDistance={2}
              maxDistance={15}
              target={[0, 0.5, 0]}
              enabled={!isDraggingVertex}
            />

            {/* Shape edges */}
            {shape.edges.map((edge, i) => {
              const isEdgeSelected =
                activeTool === 'move-point' &&
                selectedObject?.kind === 'base_edge' &&
                selectedObject.edge[0] === edge[0] &&
                selectedObject.edge[1] === edge[1];
              return (
                <ShapeEdge
                  key={`edge-${i}`}
                  edge={edge}
                  shape={{ ...shape, vertices: swappedBaseVertices }}
                  useDashed={dockOptions.autoDashed}
                  isSelectable={activeTool === 'move-point'}
                  isSelected={isEdgeSelected}
                  onSelect={() =>
                    setSelectedObject((prev) =>
                      prev?.kind === 'base_edge' && prev.edge[0] === edge[0] && prev.edge[1] === edge[1]
                        ? null
                        : { kind: 'base_edge', edge }
                    )
                  }
                />
              );
            })}

            {/* Interactive Edges + SmartSnap tracking */}
            {selectableEdges.map((edge, idx) => {
              const showEdgeHover = EDGE_POINT_PLACEMENT_TOOLS.has(activeTool);
              const isEdgeInteractive =
                showEdgeHover ||
                activeTool === 'text-with-number' ||
                (snapEnabled && EDGE_SNAP_TOOLS.has(activeTool));
              const hasActiveSnapOnEdge =
                snapEnabled &&
                hoveredEdgeSnap?.edge &&
                ((hoveredEdgeSnap.edge[0] === edge[0] && hoveredEdgeSnap.edge[1] === edge[1]) ||
                  (hoveredEdgeSnap.edge[0] === edge[1] && hoveredEdgeSnap.edge[1] === edge[0]));

              return (
                <InteractiveEdge
                  key={`interactive-edge-${edge[0]}-${edge[1]}-${idx}`}
                  edge={edge}
                  vertices={activeVertices}
                  isInteractive={isEdgeInteractive}
                  isSelected={false}
                  showHoverHighlight={showEdgeHover}
                  hasActiveSnap={Boolean(hasActiveSnapOnEdge)}
                  captureEdgeClick={showEdgeHover || activeTool === 'text-with-number'}
                  onClick={handleCanvasEdgeClick}
                  onPointerMoveEdge={handleEdgePointerMove}
                  onPointerLeaveEdge={handleEdgePointerLeave}
                />
              );
            })}

            {snapEnabled && hoveredEdgeSnap && <EdgeSnapMarkers3D snapState={hoveredEdgeSnap} mounted={mounted} />}

            <RubberBandPreview3D
              activeTool={activeTool}
              pickedPoints={pickedPoints}
              activeSelection={activeTool === 'plane-select' ? selections[activeSelectionSlot] : null}
              activeVertices={activeVertices}
              hoveredVertex={hoveredVertex}
              hoveredEdgeSnapPos={hoveredEdgeSnap?.activeTarget?.pos || null}
            />

            {/* Extension lines */}
            {customPoints
              .filter(
                (p) =>
                  !p.type &&
                  p.edge &&
                  p.edge.length === 2 &&
                  typeof p.ratio === 'number' &&
                  (p.ratio < -0.001 || p.ratio > 1.001)
              )
              .map((p) => {
                const pM = activeVertices[p.label];
                const anchor = p.ratio < 0 ? activeVertices[p.edge[0]] : activeVertices[p.edge[1]];
                if (!pM || !anchor) return null;
                return (
                  <Line key={`ext-line-${p.label}`} points={[anchor, pM]} color="#64748b" lineWidth={1.8} dashed dashSize={0.25} gapSize={0.15} depthTest={false} renderOrder={6} />
                );
              })}

            {/* Active vertices */}
            {activeLabels.map((v) => {
              const isCustom = !shape.labels.includes(v);
              const pos = activeVertices[v];
              if (!pos || v.startsWith('_neg_')) return null;

              const edgePoint = customPoints.find((p) => p.label === v && !p.type && p.edge && p.edge.length === 2);
              const edgeConstraint =
                edgePoint && activeVertices[edgePoint.edge[0]] && activeVertices[edgePoint.edge[1]]
                  ? {
                    start: activeVertices[edgePoint.edge[0]],
                    end: activeVertices[edgePoint.edge[1]],
                    startLabel: edgePoint.edge[0],
                    endLabel: edgePoint.edge[1],
                    ratio: edgePoint.ratio ?? 0.5,
                  }
                  : null;

              const isVertexClickable =
                VERTEX_CLICKABLE_TOOLS.has(activeTool) || activeTool === 'move-point';
              const isSelectedInSlot = activeTool === 'plane-select' && selections[activeSelectionSlot]?.includes(v);
              const isSelectedByCursor =
                activeTool === 'move-point' &&
                (selectedObject?.kind === 'point' || selectedObject?.kind === 'base_point') &&
                selectedObject.label === v;
              const isPicked = pickedPoints.includes(v);
              const isVertexSelected = isSelectedInSlot || isPicked || isSelectedByCursor;
              const selectionRole = isPicked || isSelectedByCursor ? 'picked' : 'slot';
              const selectionSlotColor = isSelectedInSlot
                ? SELECTION_SLOT_COLORS[activeSelectionSlot % SELECTION_SLOT_COLORS.length]?.primary
                : undefined;

              const pc = customPoints.find((p) => p.label === v && p.type === 'parallel');
              const displayLbl =
                pc && v.startsWith(pc.edge[0]) && v.length > pc.edge[0].length ? v.slice(pc.edge[0].length) : v;

              return (
                <DraggableVertex
                  key={`vertex-node-${v}`}
                  label={v}
                  displayLabel={displayLbl}
                  hideDot={Boolean(pc)}
                  showVertexDots={dockOptions.showVertexDots}
                  showPointLabels={dockOptions.showPointLabels}
                  snapEnabled={snapEnabled}
                  pos={pos}
                  isCustom={isCustom}
                  isEditing={isEditingPoints && activeTool === 'move-point'}
                  edgeConstraint={activeTool === 'move-point' ? edgeConstraint : null}
                  isClickable={isVertexClickable}
                  isSelected={isVertexSelected}
                  selectionRole={selectionRole}
                  selectionColor={selectionSlotColor}
                  onClick={handleCanvasVertexClick}
                  onHoverChange={handleVertexHoverChange}
                  onDragStart={() => setIsDraggingVertex(true)}
                  onDrag={(newPos) => updatePointCoord(v, newPos.x, newPos.y, newPos.z)}
                  onDragRatio={updateCustomPointRatio}
                  onDragEnd={() => setIsDraggingVertex(false)}
                  mounted={mounted}
                />
              );
            })}

            {/* Custom polygons */}
            {customPolygons.map((poly) => (
              <CustomPolygonMesh key={poly.id} vertices={activeVertices} pts={poly.pts} />
            ))}

            {/* Plane Selections */}
            {selections.map((sel, idx) => {
              if (sel.length < 3) return null;
              const colorInfo = SELECTION_SLOT_COLORS[idx % SELECTION_SLOT_COLORS.length];
              const pts = sel.map((v) => activeVertices[v]).filter(Boolean);
              if (pts.length < 3) return null;
              const isPlaneSelected =
                activeTool === 'move-point' &&
                selectedObject?.kind === 'plane' &&
                selectedObject.slotIndex === idx;
              return (
                <PlaneMesh
                  key={`sel-plane-${idx}`}
                  vertices={activeVertices}
                  selected={sel}
                  shape={{ ...shape, vertices: activeVertices }}
                  useDashed={dockOptions.autoDashed}
                  color={colorInfo.fill}
                  opacity={isPlaneSelected ? 0.52 : Math.max(colorInfo.opacity, 0.42)}
                  borderColor={isPlaneSelected ? '#f59e0b' : colorInfo.border}
                  isInteractive={activeTool === 'move-point'}
                  isSelectedByCursor={isPlaneSelected}
                  onSelect={() => {
                    setSelectedObject((prev) =>
                      prev?.kind === 'plane' && prev.slotIndex === idx
                        ? null
                        : { kind: 'plane', slotIndex: idx, labels: [...sel] }
                    );
                  }}
                />
              );
            })}

            {/* Relations */}
            {relations.map((rel, idx) => {
              if (rel.type === 'line_line_intersect') {
                return (
                  <group key={`rel-${idx}`}>
                    <Line points={[activeVertices[rel.s1[0]], rel.point]} color="#3b82f6" lineWidth={2} dashed />
                    <Line points={[activeVertices[rel.s1[1]], rel.point]} color="#3b82f6" lineWidth={2} dashed />
                    <Line points={[activeVertices[rel.s2[0]], rel.point]} color="#3b82f6" lineWidth={2} dashed />
                    <Line points={[activeVertices[rel.s2[1]], rel.point]} color="#3b82f6" lineWidth={2} dashed />
                    <IntersectionPoint point={rel.point} />
                  </group>
                );
              }
              if (rel.type === 'line_plane_intersect') return <IntersectionPoint key={`rel-${idx}`} point={rel.point} />;
              if (rel.type === 'plane_plane_intersect') {
                const p1 = new THREE.Vector3().copy(rel.line.point).add(rel.line.dir.clone().multiplyScalar(-10));
                const p2 = new THREE.Vector3().copy(rel.line.point).add(rel.line.dir.clone().multiplyScalar(10));
                return <Line key={`rel-${idx}`} points={[p1, p2]} color="#a855f7" lineWidth={4} depthTest={false} renderOrder={11} />;
              }
              return null;
            })}

            {/* Custom connections & vectors */}
            {connections.map((c, i) => {
              const { from, to, mode, dashed, arrowEnd, color } = normalizeConn(c);
              const p1 = activeVertices[from];
              const p2 = activeVertices[to];
              if (!p1 || !p2) return null;

              const isExternalLine =
                from.startsWith('_neg_') ||
                to.startsWith('_neg_') ||
                customPoints.some(
                  (p) =>
                    (p.label === from || p.label === to) &&
                    (p.type?.startsWith('parallel') || p.type === 'parallelogram_4th' || p.type?.startsWith('reflect_') || p.type === 'rotate_pt' || p.type === 'translate_vec' || p.type === 'homothety_pt' || p.type === 'fixed_angle')
                );

              const parallelOwner = parallelLines.find(
                (l) => from === l.label || to === l.label || from === `_neg_${l.label}` || to === `_neg_${l.label}`
              );
              const isConnSelected =
                activeTool === 'move-point' &&
                (parallelOwner
                  ? selectedObject?.kind === 'parallel' && selectedObject.label === parallelOwner.label
                  : selectedObject?.kind === 'connection' && selectedObject.index === i);

              return (
                <CustomConnectionLine
                  key={`conn-render-${i}-${from}-${to}-${mode}`}
                  isExternalLine={isExternalLine}
                  p1={p1}
                  p2={p2}
                  mode={mode}
                  dashed={dashed}
                  arrowEnd={arrowEnd}
                  color={color}
                  shape={{ ...shape, vertices: swappedBaseVertices }}
                  useDashed={dockOptions.autoDashed}
                  isSelectable={activeTool === 'move-point'}
                  isHovered={
                    activeTool === 'move-point' &&
                    Boolean(parallelOwner && hoveredParallelLabel === parallelOwner.label)
                  }
                  isSelected={isConnSelected}
                  onHoverChange={(isHov) => {
                    if (parallelOwner) {
                      setHoveredParallelLabel(isHov ? parallelOwner.label : null);
                    }
                  }}
                  onSelect={() => {
                    const nextSel = parallelOwner
                      ? { kind: 'parallel', label: parallelOwner.label }
                      : { kind: 'connection', index: i, from, to, mode };
                    setSelectedObject((prev) => {
                      if (
                        prev &&
                        ((prev.kind === 'parallel' && nextSel.kind === 'parallel' && prev.label === nextSel.label) ||
                          (prev.kind === 'connection' && nextSel.kind === 'connection' && prev.index === nextSel.index))
                      ) {
                        return null;
                      }
                      return nextSel;
                    });
                  }}
                />
              );
            })}

            {/* Right angle symbols */}
            {renderedRightAngles.map((ang, i) => {
              const p1 = activeVertices[ang[0]];
              const p2 = activeVertices[ang[1]];
              const p3 = activeVertices[ang[2]];
              if (!p1 || !p2 || !p3) return null;
              return <RightAngleSymbol key={`ra-${i}-${ang.join('-')}`} p1={p1} p2={p2} p3={p3} />;
            })}

            {/* Custom angle marks */}
            {customAngles.map((ang) => {
              const p1 = activeVertices[ang.p1];
              const vertex = activeVertices[ang.vertex];
              const p3 = activeVertices[ang.p3];
              if (!p1 || !vertex || !p3) return null;
              return (
                <AngleArcSymbol
                  key={ang.id}
                  p1={p1}
                  vertex={vertex}
                  p3={p3}
                  doubleArc={ang.doubleArc}
                  tickCount={ang.tickCount || 0}
                  label={ang.label}
                  mounted={mounted}
                />
              );
            })}

            {/* Custom 3D circles & circumcircles */}
            {customCircles.map((cr) => {
              if (cr.type === 'circumcircle') {
                const pa = activeVertices[cr.pts[0]];
                const pb = activeVertices[cr.pts[1]];
                const pc = activeVertices[cr.pts[2]];
                const cc = computeCircumcircle3D(pa, pb, pc);
                if (!cc) return null;
                return <Circle3DMesh key={cr.id} center={cc.center} edgePt={pa} refPt={pb} />;
              }
              const c = activeVertices[cr.center];
              const a = activeVertices[cr.edgePt];
              const r = activeVertices[cr.refPt];
              if (!c || !a) return null;
              return <Circle3DMesh key={cr.id} center={c} edgePt={a} refPt={r} />;
            })}

            {/* Custom text notes */}
            {customTexts.map((txt) => (
              <TextNote3D key={txt.id} pos={txt.pos} text={txt.text} mounted={mounted} />
            ))}

            {/* Cross Section Mesh */}
            {crossSectionPlane && showCrossSection && (
              <CrossSectionMesh vertices={activeVertices} shapeEdges={shape.edges} selectedPts={crossSectionPlane} />
            )}
            <CanvasResizeSync backgroundColor={palette.threeBg} />
          </Canvas>

          {/* Modals */}
          <EdgePointModal
            isOpen={edgePointModal.isOpen}
            edge={edgePointModal.edge}
            initialRatio={edgePointModal.initialRatio}
            defaultLabel={suggestedEdgeLabel}
            existingLabels={activeLabels}
            onSubmit={handleEdgePointModalSubmit}
            onClose={() => setEdgePointModal({ isOpen: false, edge: null, initialRatio: null })}
          />

          <IntersectionModal
            isOpen={intersectionModal.isOpen}
            line1={intersectionModal.line1}
            line2={intersectionModal.line2}
            defaultLabel={suggestedInterLabelComputed}
            existingLabels={activeLabels}
            onSubmit={handleIntersectionModalSubmit}
            onClose={() => setIntersectionModal({ isOpen: false, line1: null, line2: null })}
          />

          <PerpendicularModal
            isOpen={perpModal.isOpen}
            point={perpModal.point}
            targetLine={perpModal.targetLine}
            targetPlane={perpModal.targetPlane}
            defaultLabel={suggestedPerpLabelComputed}
            existingLabels={activeLabels}
            isProjection={perpModal.lineMode === 'point_only'}
            onSubmit={handlePerpendicularModalSubmit}
            onClose={() =>
              setPerpModal({ isOpen: false, point: null, targetLine: null, targetPlane: null, lineMode: 'segment' })
            }
          />

          <TextNoteModal
            isOpen={textNoteModal.isOpen}
            targetLabel={textNoteModal.targetLabel}
            onSubmit={handleTextNoteSubmit}
            onClose={() => setTextNoteModal({ isOpen: false, targetLabel: null, pos: null })}
          />

          <TransformParamModal
            isOpen={transformModal.isOpen}
            title={transformModal.title}
            promptLabel={transformModal.promptLabel}
            defaultValue={transformModal.defaultValue}
            presets={transformModal.presets}
            showPointLabelInput={dockOptions.promptPointLabel}
            defaultPointLabel={transformModal.pts?.[0] ? makePrimeLabel(transformModal.pts[0]) : "A'"}
            existingLabels={activeLabels}
            onSubmit={handleTransformModalSubmit}
            onClose={() => setTransformModal((prev) => ({ ...prev, isOpen: false }))}
          />

          <PointNameModal
            isOpen={pointNameModal.isOpen}
            title={pointNameModal.title}
            subtitle={pointNameModal.subtitle}
            defaultLabel={pointNameModal.defaultLabel}
            existingLabels={activeLabels}
            onSubmit={(lbl) => {
              const cb = pointNameModal.onConfirm;
              setPointNameModal((prev) => ({ ...prev, isOpen: false, onConfirm: null }));
              if (cb) cb(lbl);
            }}
            onClose={() => setPointNameModal((prev) => ({ ...prev, isOpen: false, onConfirm: null }))}
          />

          {actionToast && <div className="canvas-action-toast">{actionToast}</div>}
        </div>
      </div>
    </div>
  );
};

export default React.memo(SpaceGeometry3D);
