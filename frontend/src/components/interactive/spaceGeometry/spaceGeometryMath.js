import * as THREE from 'three';

/**
 * Format ratio badge nicely for UI chips.
 */
export const formatRatioBadge = (ratio, startLabel, endLabel) => {
  if (typeof ratio !== 'number' || Number.isNaN(ratio)) return '1/2';
  if (Math.abs(ratio - 0.5) < 0.015) return '1/2';
  if (Math.abs(ratio - (-1)) < 0.015) return startLabel ? `${startLabel} t.đ` : 'k = -1';
  if (Math.abs(ratio - 2) < 0.015) return endLabel ? `${endLabel} t.đ` : 'k = 2';
  if (Math.abs(ratio - 1 / 3) < 0.015) return '1/3';
  if (Math.abs(ratio - 2 / 3) < 0.015) return '2/3';
  if (Math.abs(ratio - 0.25) < 0.015) return '1/4';
  if (Math.abs(ratio - 0.75) < 0.015) return '3/4';
  if (ratio < 0 || ratio > 1) return `k = ${Number(ratio.toFixed(2))}`;
  return `${Math.round(ratio * 100)}%`;
};

/**
 * Parse numeric expression supporting simple fractions like "1/2", "-3/4", "2.5".
 */
export const parseMathRatio = (raw, fallback = 2) => {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : fallback;
  const s = String(raw || '').trim();
  if (!s) return fallback;
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length === 2) {
      const a = parseFloat(parts[0]);
      const b = parseFloat(parts[1]);
      if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(b) > 1e-8) {
        return a / b;
      }
    }
  }
  const parsed = parseFloat(s);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const getPlaneNormal = (vertices, p1, p2, p3) => {
  const v1 = new THREE.Vector3().subVectors(vertices[p2], vertices[p1]);
  const v2 = new THREE.Vector3().subVectors(vertices[p3], vertices[p1]);
  return new THREE.Vector3().crossVectors(v1, v2).normalize();
};

export const projectPointOntoPlane = (p, a, b, c) => {
  if (!p || !a || !b || !c) return null;
  const ab = new THREE.Vector3().subVectors(b, a);
  const ac = new THREE.Vector3().subVectors(c, a);
  const normal = new THREE.Vector3().crossVectors(ab, ac);
  const lenSq = normal.lengthSq();
  if (lenSq < 1e-8) return null;
  const ap = new THREE.Vector3().subVectors(p, a);
  const t = ap.dot(normal) / lenSq;
  return new THREE.Vector3().copy(p).addScaledVector(normal, -t);
};

export const isPointCoplanar = (vertices, existingLabels, candidateLabel) => {
  const candidate = vertices[candidateLabel];
  const pts = existingLabels.map((lbl) => vertices[lbl]).filter(Boolean);
  if (!candidate || pts.length < 3) return true;

  let bestNormal = null;
  let bestAreaSq = 0;
  let anchor = pts[0];
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      for (let k = j + 1; k < pts.length; k++) {
        const ab = new THREE.Vector3().subVectors(pts[j], pts[i]);
        const ac = new THREE.Vector3().subVectors(pts[k], pts[i]);
        const cross = new THREE.Vector3().crossVectors(ab, ac);
        const areaSq = cross.lengthSq();
        if (areaSq > bestAreaSq) {
          bestAreaSq = areaSq;
          bestNormal = cross;
          anchor = pts[i];
        }
      }
    }
  }

  // If current points are collinear, candidate can complete the plane
  if (!bestNormal || bestAreaSq < 1e-6) return true;

  let maxDistSq = 0;
  for (let i = 0; i < pts.length; i++) {
    maxDistSq = Math.max(maxDistSq, pts[i].distanceToSquared(candidate));
    for (let j = i + 1; j < pts.length; j++) {
      maxDistSq = Math.max(maxDistSq, pts[i].distanceToSquared(pts[j]));
    }
  }
  const scale = Math.sqrt(maxDistSq) || 1;
  const unitNormal = bestNormal.normalize();
  const distToPlane = Math.abs(new THREE.Vector3().subVectors(candidate, anchor).dot(unitNormal));
  return distToPlane <= Math.max(0.05, scale * 0.02);
};

export const getLinePlaneIntersection = (vertices, l1, l2, p1, p2, p3) => {
  if ([p1, p2, p3].includes(l1)) return vertices[l1];
  if ([p1, p2, p3].includes(l2)) return vertices[l2];

  const n = getPlaneNormal(vertices, p1, p2, p3);
  const vL1 = vertices[l1];
  const vL2 = vertices[l2];
  if (!vL1 || !vL2) return null;

  const d = new THREE.Vector3().subVectors(vL2, vL1);
  const dot = n.dot(d);
  if (Math.abs(dot) < 1e-6) return null;

  const w = new THREE.Vector3().subVectors(vertices[p1], vL1);
  const t = n.dot(w) / dot;
  return new THREE.Vector3().copy(vL1).add(d.multiplyScalar(t));
};

export const getLinesIntersection = (verts, l1, l2) => {
  const p1 = verts[l1[0]];
  const p2 = verts[l1[1]];
  const p3 = verts[l2[0]];
  const p4 = verts[l2[1]];
  if (!p1 || !p2 || !p3 || !p4) return null;

  const d1 = new THREE.Vector3().subVectors(p2, p1);
  const d2 = new THREE.Vector3().subVectors(p4, p3);
  const w0 = new THREE.Vector3().subVectors(p1, p3);

  const a = d1.dot(d1);
  const b = d1.dot(d2);
  const c = d2.dot(d2);
  const d = d1.dot(w0);
  const e = d2.dot(w0);

  const denom = a * c - b * b;
  if (Math.abs(denom) < 1e-6) return null;

  const sc = (b * e - c * d) / denom;
  const tc = (a * e - b * d) / denom;

  const pt1 = new THREE.Vector3().copy(p1).add(d1.multiplyScalar(sc));
  const pt2 = new THREE.Vector3().copy(p3).add(d2.multiplyScalar(tc));
  if (pt1.distanceTo(pt2) > 0.05) return null;
  return pt1;
};

const getPointOnPlanesIntersection = (n1, d1, n2, d2) => {
  const dir = new THREE.Vector3().crossVectors(n1, n2);
  if (dir.lengthSq() < 1e-6) return null;

  const ax = Math.abs(dir.x);
  const ay = Math.abs(dir.y);
  const az = Math.abs(dir.z);
  const pt = new THREE.Vector3();

  if (ax >= ay && ax >= az) {
    const det = n1.y * n2.z - n1.z * n2.y;
    pt.x = 0;
    pt.y = (d1 * n2.z - d2 * n1.z) / det;
    pt.z = (n1.y * d2 - n2.y * d1) / det;
  } else if (ay >= ax && ay >= az) {
    const det = n1.x * n2.z - n1.z * n2.x;
    pt.y = 0;
    pt.x = (d1 * n2.z - d2 * n1.z) / det;
    pt.z = (n1.x * d2 - n2.x * d1) / det;
  } else {
    const det = n1.x * n2.y - n1.y * n2.x;
    pt.z = 0;
    pt.x = (d1 * n2.y - d2 * n1.y) / det;
    pt.y = (n1.x * d2 - n2.x * d1) / det;
  }
  return pt;
};

export const getPlanesIntersection = (vertices, plane1, plane2) => {
  const n1 = getPlaneNormal(vertices, plane1[0], plane1[1], plane1[2]);
  const n2 = getPlaneNormal(vertices, plane2[0], plane2[1], plane2[2]);
  const dir = new THREE.Vector3().crossVectors(n1, n2);
  if (dir.lengthSq() < 1e-6) return null;
  dir.normalize();

  const shared = plane1.find((v) => plane2.includes(v));
  let pt;
  if (shared) {
    pt = vertices[shared];
  } else {
    const d1 = n1.dot(vertices[plane1[0]]);
    const d2 = n2.dot(vertices[plane2[0]]);
    pt = getPointOnPlanesIntersection(n1, d1, n2, d2) || new THREE.Vector3(0, 0, 0);
  }
  return { point: pt, dir };
};

export const isSegmentOnFace = (p1, p2, faceVerts, shapeCenter) => {
  if (!p1 || !p2 || !faceVerts || faceVerts.length < 3) return null;

  const v0 = faceVerts[0];
  const v1 = faceVerts[1];
  const v2 = faceVerts[2];
  const edge1 = new THREE.Vector3().subVectors(v1, v0);
  const edge2 = new THREE.Vector3().subVectors(v2, v0);
  let n = new THREE.Vector3().crossVectors(edge1, edge2).normalize();

  const faceCenter = new THREE.Vector3();
  faceVerts.forEach((v) => faceCenter.add(v));
  faceCenter.divideScalar(faceVerts.length);

  const toFace = new THREE.Vector3().subVectors(faceCenter, shapeCenter);
  if (n.dot(toFace) < 0) n.negate();

  const d1 = Math.abs(new THREE.Vector3().subVectors(p1, v0).dot(n));
  const d2 = Math.abs(new THREE.Vector3().subVectors(p2, v0).dot(n));
  if (d1 > 0.06 || d2 > 0.06) return null;

  const u = edge1.clone().normalize();
  const v = new THREE.Vector3().crossVectors(n, u).normalize();
  const poly2D = faceVerts.map((pt) => ({
    x: new THREE.Vector3().subVectors(pt, v0).dot(u),
    y: new THREE.Vector3().subVectors(pt, v0).dot(v),
  }));

  const checkPointInPoly = (pt3d) => {
    const px = new THREE.Vector3().subVectors(pt3d, v0).dot(u);
    const py = new THREE.Vector3().subVectors(pt3d, v0).dot(v);
    let posCount = 0;
    let negCount = 0;
    const eps = 0.04;
    for (let i = 0; i < poly2D.length; i++) {
      const pA = poly2D[i];
      const pB = poly2D[(i + 1) % poly2D.length];
      const cross = (pB.x - pA.x) * (py - pA.y) - (pB.y - pA.y) * (px - pA.x);
      if (cross > eps) posCount++;
      else if (cross < -eps) negCount++;
    }
    return posCount === 0 || negCount === 0;
  };

  const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
  if (checkPointInPoly(p1) && checkPointInPoly(p2) && checkPointInPoly(mid)) {
    return { n, center: mid };
  }
  return null;
};

const _occDir = new THREE.Vector3();
const _occE1 = new THREE.Vector3();
const _occE2 = new THREE.Vector3();
const _occH = new THREE.Vector3();
const _occS = new THREE.Vector3();
const _occQ = new THREE.Vector3();

/**
 * Triangulate all faces of a polyhedron for fast camera-ray occlusion testing.
 */
export const buildShapeTriangles = (shape) => {
  if (!shape?.faces || !shape?.vertices) return [];
  const tris = [];
  for (const face of shape.faces) {
    if (!face || face.length < 3) continue;
    const pts = face.map((lbl) => shape.vertices[lbl]).filter(Boolean);
    if (pts.length < 3) continue;
    for (let i = 1; i < pts.length - 1; i++) {
      tris.push([pts[0], pts[i], pts[i + 1]]);
    }
  }
  return tris;
};

/**
 * Test if a 3D target point `pt` is strictly behind any shape triangle from `camPos`.
 */
export const isPointOccludedByShape = (pt, camPos, shapeTriangles) => {
  if (!pt || !camPos || !shapeTriangles || shapeTriangles.length === 0) return false;
  _occDir.subVectors(pt, camPos);
  if (_occDir.lengthSq() < 1e-8) return false;

  for (const [a, b, c] of shapeTriangles) {
    _occE1.subVectors(b, a);
    _occE2.subVectors(c, a);
    _occH.crossVectors(_occDir, _occE2);
    const det = _occE1.dot(_occH);
    if (Math.abs(det) < 1e-7) continue;

    const invDet = 1 / det;
    _occS.subVectors(camPos, a);
    const u = invDet * _occS.dot(_occH);
    if (u < -1e-4 || u > 1 + 1e-4) continue;

    _occQ.crossVectors(_occS, _occE1);
    const v = invDet * _occDir.dot(_occQ);
    if (v < -1e-4 || u + v > 1 + 1e-4) continue;

    const t = invDet * _occE2.dot(_occQ);
    if (t > 0.001 && t < 0.985) {
      return true;
    }
  }
  return false;
};

/**
 * Project a 3D hit point onto segment AB and return clamped ratio t in [0, 1].
 */
export const projectPointOntoSegment = (pt, a, b) => {
  const ab = new THREE.Vector3().subVectors(b, a);
  const lenSq = ab.lengthSq();
  if (lenSq < 1e-8) return { t: 0.5, point: a.clone(), length: 0 };
  const ap = new THREE.Vector3().subVectors(pt, a);
  const t = Math.max(0, Math.min(1, ap.dot(ab) / lenSq));
  return {
    t,
    point: new THREE.Vector3().copy(a).addScaledVector(ab, t),
    length: Math.sqrt(lenSq),
  };
};

/**
 * Project a point P orthogonally onto the infinite line passing through A and B.
 */
export const projectPointOnLine3D = (p, a, b) => {
  if (!p || !a || !b) return null;
  const ab = new THREE.Vector3().subVectors(b, a);
  const lenSq = ab.lengthSq();
  if (lenSq < 1e-8) return a.clone();
  const ap = new THREE.Vector3().subVectors(p, a);
  const t = ap.dot(ab) / lenSq;
  return new THREE.Vector3().copy(a).addScaledVector(ab, t);
};

/**
 * Find any existing labeled point lying close to a given 3D position.
 */
export const findExistingVertexAtPos = (vertices, pos, tolerance = 0.07) => {
  if (!vertices || !pos) return null;
  for (const [label, v] of Object.entries(vertices)) {
    if (!v || label.startsWith('_neg_')) continue;
    if (v.distanceTo(pos) <= tolerance) return label;
  }
  return null;
};

/**
 * Check whether an edge [u, v] already has a midpoint point placed on it.
 */
export const edgeHasMidpoint = (edge, vertices, customPoints = []) => {
  if (!edge || edge.length < 2) return false;
  const [u, v] = edge;
  const a = vertices[u];
  const b = vertices[v];
  if (!a || !b) return false;

  const hasRatioMid = customPoints.some((cp) => {
    if (!cp || cp.type || !cp.edge || cp.edge.length < 2) return false;
    const sameEdge = (cp.edge[0] === u && cp.edge[1] === v) || (cp.edge[0] === v && cp.edge[1] === u);
    return sameEdge && typeof cp.ratio === 'number' && Math.abs(cp.ratio - 0.5) <= 0.025;
  });
  if (hasRatioMid) return true;

  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  return Boolean(findExistingVertexAtPos(vertices, mid, 0.07));
};

/**
 * Collect SmartSnap division targets on a 3D edge:
 * - Always: Trung điểm (1/2), Tỉ lệ 1/3, Tỉ lệ 2/3
 * - If edge already has a midpoint: also Tỉ lệ 1/4 and Tỉ lệ 3/4
 */
export const getEdgeDivisionTargets = (edge, vertices, customPoints = []) => {
  if (!edge || edge.length < 2) return [];
  const [u, v] = edge;
  const a = vertices[u];
  const b = vertices[v];
  if (!a || !b) return [];

  const len = a.distanceTo(b);
  if (len < 0.05) return [];

  const baseSpecs = [
    { ratio: 0.5, kind: 'midpoint', label: 'Trung điểm', shortBadge: '1/2' },
    { ratio: 1 / 3, kind: 'ratio', label: 'Tỉ lệ 1/3', shortBadge: '1/3' },
    { ratio: 2 / 3, kind: 'ratio', label: 'Tỉ lệ 2/3', shortBadge: '2/3' },
  ];

  if (edgeHasMidpoint(edge, vertices, customPoints)) {
    baseSpecs.push(
      { ratio: 0.25, kind: 'quarter', label: 'Tỉ lệ 1/4', shortBadge: '1/4' },
      { ratio: 0.75, kind: 'quarter', label: 'Tỉ lệ 3/4', shortBadge: '3/4' }
    );
  }

  return baseSpecs.map((spec) => {
    const pos = new THREE.Vector3().lerpVectors(a, b, spec.ratio);
    const existingLabel = findExistingVertexAtPos(vertices, pos, 0.06);
    return {
      id: `${u}-${v}-${spec.shortBadge}`,
      edge: [u, v],
      ratio: spec.ratio,
      kind: spec.kind,
      label: existingLabel ? `${spec.label} (${existingLabel})` : spec.label,
      shortBadge: spec.shortBadge,
      existingLabel,
      pos,
    };
  });
};

/**
 * Collect SmartSnap intersection targets along an edge [u, v] against all other visible edges/lines.
 */
export const getEdgeIntersectionTargets = (edge, vertices, allEdges = []) => {
  if (!edge || edge.length < 2 || !allEdges || allEdges.length === 0) return [];
  const [u, v] = edge;
  const a = vertices[u];
  const b = vertices[v];
  if (!a || !b) return [];

  const d1 = new THREE.Vector3().subVectors(b, a);
  const aa = d1.dot(d1);
  if (aa < 1e-6) return [];

  const targets = [];
  for (const item of allEdges) {
    const otherEdge = Array.isArray(item) ? item : item?.edge;
    const otherMode = Array.isArray(item) ? 'segment' : (item?.mode || 'segment');
    if (!otherEdge || otherEdge.length < 2) continue;

    const [p, q] = otherEdge;
    if ((p === u && q === v) || (p === v && q === u)) continue;
    // Skip edges sharing an endpoint vertex since vertices are already pickable directly
    if (p === u || p === v || q === u || q === v) continue;

    const c = vertices[p];
    const d = vertices[q];
    if (!c || !d) continue;

    const d2 = new THREE.Vector3().subVectors(d, c);
    const cc = d2.dot(d2);
    if (cc < 1e-6) continue;

    const w0 = new THREE.Vector3().subVectors(a, c);
    const bb = d1.dot(d2);
    const dd = d1.dot(w0);
    const ee = d2.dot(w0);

    const denom = aa * cc - bb * bb;
    if (Math.abs(denom) < 1e-6) continue;

    const t1 = (bb * ee - cc * dd) / denom;
    const t2 = (aa * ee - bb * dd) / denom;

    if (t1 <= 0.015 || t1 >= 0.985) continue;
    if (otherMode === 'ray' && t2 <= 0.015) continue;
    if (otherMode !== 'line' && otherMode !== 'ray' && (t2 <= 0.015 || t2 >= 0.985)) continue;

    const pt1 = new THREE.Vector3().copy(a).addScaledVector(d1, t1);
    const pt2 = new THREE.Vector3().copy(c).addScaledVector(d2, t2);
    if (pt1.distanceTo(pt2) > 0.05) continue;

    const pos = pt1.clone().add(pt2).multiplyScalar(0.5);
    if (targets.some((t) => Math.abs(t.ratio - t1) < 1e-3)) continue;

    const existingLabel = findExistingVertexAtPos(vertices, pos, 0.06);
    targets.push({
      id: `int-${u}${v}-${p}${q}`,
      edge: [u, v],
      otherEdge: [p, q],
      ratio: t1,
      kind: 'intersection',
      label: existingLabel ? `Giao điểm (${existingLabel})` : 'Giao điểm',
      shortBadge: '∩',
      existingLabel,
      pos,
    });
  }

  return targets;
};

/**
 * Given a raycasted 3D hit point on an edge, compute all edge snap markers and
 * the currently snapped target (if within threshold).
 * Intersections with other edges take priority over single-edge division marks.
 */
export const computeSnapOnEdge = (
  hitPoint,
  edge,
  vertices,
  customPoints = [],
  snapThreshold = 0.08,
  allEdges = []
) => {
  const [u, v] = edge;
  const a = vertices[u];
  const b = vertices[v];
  if (!a || !b || !hitPoint) return { targets: [], activeTarget: null, t: 0.5 };

  const { t } = projectPointOntoSegment(hitPoint, a, b);
  const intersectionTargets = getEdgeIntersectionTargets(edge, vertices, allEdges);
  const rawDivisionTargets = getEdgeDivisionTargets(edge, vertices, customPoints);

  // If an intersection lies right on a division ratio (e.g., diagonals intersecting at midpoint),
  // expose the intersection instead so the resulting point belongs to both lines.
  const divisionTargets = rawDivisionTargets.filter(
    (div) => !intersectionTargets.some((it) => Math.abs(it.ratio - div.ratio) <= 0.025)
  );
  const targets = [...intersectionTargets, ...divisionTargets];

  let activeTarget = null;
  let bestIntDiff = Infinity;
  for (const target of intersectionTargets) {
    const diff = Math.abs(t - target.ratio);
    if (diff <= snapThreshold && diff < bestIntDiff) {
      bestIntDiff = diff;
      activeTarget = target;
    }
  }

  if (!activeTarget) {
    let bestDivDiff = Infinity;
    for (const target of divisionTargets) {
      const diff = Math.abs(t - target.ratio);
      if (diff <= snapThreshold && diff < bestDivDiff) {
        bestDivDiff = diff;
        activeTarget = target;
      }
    }
  }

  return { targets, activeTarget, t };
};

export const computeParallelogram4thPoint = (a, b, c) => {
  if (!a || !b || !c) return null;
  return new THREE.Vector3().copy(a).add(c).sub(b);
};

export const computeAngleBisectorPoint = (a, b, c) => {
  if (!a || !b || !c) return null;
  const ba = new THREE.Vector3().subVectors(a, b);
  const bc = new THREE.Vector3().subVectors(c, b);
  const lenA = ba.length();
  const lenC = bc.length();
  if (lenA < 1e-5 || lenC < 1e-5) return null;
  const t = lenA / (lenA + lenC);
  return new THREE.Vector3().lerpVectors(a, c, t);
};

/**
 * Compute 3D circumcenter and radius of triangle ABC.
 */
export const computeCircumcircle3D = (a, b, c) => {
  if (!a || !b || !c) return null;
  const ab = new THREE.Vector3().subVectors(b, a);
  const ac = new THREE.Vector3().subVectors(c, a);
  const abXac = new THREE.Vector3().crossVectors(ab, ac);
  const denom = 2 * abXac.lengthSq();
  if (denom < 1e-7) return null;

  const term1 = new THREE.Vector3().crossVectors(abXac, ab).multiplyScalar(ac.lengthSq());
  const term2 = new THREE.Vector3().crossVectors(ac, abXac).multiplyScalar(ab.lengthSq());
  const offset = term1.add(term2).divideScalar(denom);
  const center = new THREE.Vector3().copy(a).add(offset);
  return { center, radius: center.distanceTo(a) };
};

/**
 * Reflect point P across line AB in 3D: P' = 2H - P.
 */
export const computeReflectAcrossLine3D = (p, a, b) => {
  const h = projectPointOnLine3D(p, a, b);
  if (!h) return null;
  return {
    foot: h,
    reflected: new THREE.Vector3().copy(h).multiplyScalar(2).sub(p),
  };
};

/**
 * Reflect point P across center O in 3D: P' = 2O - P.
 */
export const computeReflectAcrossPoint3D = (p, o) => {
  if (!p || !o) return null;
  return new THREE.Vector3().copy(o).multiplyScalar(2).sub(p);
};

/**
 * Inversion of point P across circle (O, OR) in 3D.
 */
export const computeInvertAcrossCircle3D = (p, o, rPt) => {
  if (!p || !o || !rPt) return null;
  const r = o.distanceTo(rPt);
  const op = new THREE.Vector3().subVectors(p, o);
  const dSq = op.lengthSq();
  if (r < 1e-4 || dSq < 1e-5) return null;
  const k = (r * r) / dSq;
  return new THREE.Vector3().copy(o).addScaledVector(op, k);
};

/**
 * Rotate point P around center O by angleDeg (degrees) about a normal axis
 * (derived from O, P, refPt if given, else Y-up fallback).
 */
export const computeRotatePoint3D = (p, o, angleDeg, refPt = null) => {
  if (!p || !o) return null;
  const op = new THREE.Vector3().subVectors(p, o);
  if (op.lengthSq() < 1e-6) return o.clone();

  let axis = null;
  if (refPt) {
    const or = new THREE.Vector3().subVectors(refPt, o);
    const cross = new THREE.Vector3().crossVectors(op, or);
    if (cross.lengthSq() > 1e-6) axis = cross.normalize();
  }
  if (!axis) {
    const up = Math.abs(op.clone().normalize().y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    axis = new THREE.Vector3().crossVectors(op, up).normalize();
    // Keep axis generally pointing up/outward for intuitive CCW rotation
    if (axis.y < 0 && Math.abs(axis.y) > 0.2) axis.negate();
  }

  const rad = (angleDeg * Math.PI) / 180;
  return new THREE.Vector3().copy(o).add(op.clone().applyAxisAngle(axis, rad));
};

/**
 * Translate point P by vector AB: P' = P + (B - A).
 */
export const computeTranslatePoint3D = (p, a, b) => {
  if (!p || !a || !b) return null;
  return new THREE.Vector3().copy(p).add(b).sub(a);
};

/**
 * Homothety of point P with center O and ratio k: P' = O + k * (P - O).
 */
export const computeHomothetyPoint3D = (p, o, k) => {
  if (!p || !o || typeof k !== 'number' || Number.isNaN(k)) return null;
  return new THREE.Vector3().copy(o).addScaledVector(new THREE.Vector3().subVectors(p, o), k);
};

/**
 * Compute 3D polyline points and optional tick marks for an angle arc at vertex B between rays BA and BC.
 */
export const computeAngleArcPoints = (a, b, c, radiusScale = 1, segments = 24, tickCount = 0) => {
  if (!a || !b || !c) return null;
  const v1 = new THREE.Vector3().subVectors(a, b);
  const v2 = new THREE.Vector3().subVectors(c, b);
  const d1 = v1.length();
  const d2 = v2.length();
  if (d1 < 1e-4 || d2 < 1e-4) return null;

  const u1 = v1.clone().divideScalar(d1);
  const u2 = v2.clone().divideScalar(d2);
  const dot = Math.max(-1, Math.min(1, u1.dot(u2)));
  const angle = Math.acos(dot);
  if (angle < 1e-3 || Math.abs(angle - Math.PI) < 1e-3) return null;

  const normal = new THREE.Vector3().crossVectors(u1, u2);
  if (normal.lengthSq() < 1e-8) return null;
  normal.normalize();

  const r = Math.min(0.45, d1 * 0.28, d2 * 0.28) * radiusScale;
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const theta = (angle * i) / segments;
    const dir = u1.clone().applyAxisAngle(normal, theta);
    pts.push(new THREE.Vector3().copy(b).addScaledVector(dir, r));
  }
  const midDir = u1.clone().applyAxisAngle(normal, angle * 0.5);
  const labelPos = new THREE.Vector3().copy(b).addScaledVector(midDir, r + 0.16);

  const ticks = [];
  if (tickCount > 0) {
    const spread = tickCount === 2 ? Math.min(0.14, angle * 0.16) : 0;
    const angles = tickCount === 2 ? [angle * 0.5 - spread, angle * 0.5 + spread] : [angle * 0.5];
    for (const th of angles) {
      const dir = u1.clone().applyAxisAngle(normal, th);
      ticks.push([
        new THREE.Vector3().copy(b).addScaledVector(dir, Math.max(0.05, r - 0.08)),
        new THREE.Vector3().copy(b).addScaledVector(dir, r + 0.08),
      ]);
    }
  }

  return { pts, labelPos, ticks };
};

/**
 * Compute 3D points on a circle centered at O passing through A in plane (O, A, refPt).
 */
export const computeCirclePoints3D = (o, a, refPt, segments = 64) => {
  if (!o || !a) return null;
  const oa = new THREE.Vector3().subVectors(a, o);
  const radius = oa.length();
  if (radius < 1e-4) return null;

  const u = oa.clone().normalize();
  let normal = null;
  if (refPt) {
    const ob = new THREE.Vector3().subVectors(refPt, o);
    const cross = new THREE.Vector3().crossVectors(u, ob);
    if (cross.lengthSq() > 1e-6) {
      normal = cross.normalize();
    }
  }
  if (!normal) {
    const up = Math.abs(u.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    normal = new THREE.Vector3().crossVectors(u, up).normalize();
  }
  const v = new THREE.Vector3().crossVectors(normal, u).normalize();

  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const theta = (Math.PI * 2 * i) / segments;
    const pt = new THREE.Vector3()
      .copy(o)
      .addScaledVector(u, Math.cos(theta) * radius)
      .addScaledVector(v, Math.sin(theta) * radius);
    pts.push(pt);
  }
  return pts;
};
