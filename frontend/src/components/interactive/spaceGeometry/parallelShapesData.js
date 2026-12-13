import * as THREE from 'three';

export const PARALLEL_SHAPE_CATEGORIES = [
  {
    id: 'quad',
    name: 'Chóp tứ giác S.ABCD',
    icon: '🔷',
    items: [
      { id: 'quad_parallelogram', name: 'Đáy là hình bình hành' },
      { id: 'quad_rectangle', name: 'Đáy là hình chữ nhật' },
      { id: 'quad_square', name: 'Đáy là hình vuông' },
      { id: 'quad_rhombus', name: 'Đáy là hình thoi' },
      { id: 'quad_arbitrary', name: 'Đáy là tứ giác bất kì' },
      { id: 'quad_trapezoid', name: 'Đáy là hình thang thường' },
      { id: 'quad_trapezoid_ab_2cd', name: 'Đáy là hình thang có AB=2CD' },
    ]
  },
  {
    id: 'tri',
    name: 'Chóp tam giác S.ABC',
    icon: '🔺',
    items: [
      { id: 'tri_general', name: 'Đáy là tam giác thường' },
      {
        id: 'tri_right',
        name: 'Đáy là tam giác vuông',
        items: [
          { id: 'tri_right_a', name: 'Vuông tại A' },
          { id: 'tri_right_b', name: 'Vuông tại B' },
          { id: 'tri_right_c', name: 'Vuông tại C' },
        ]
      },
      {
        id: 'tri_right_isos',
        name: 'Đáy là tam giác vuông cân',
        items: [
          { id: 'tri_right_isos_a', name: 'Vuông cân tại A' },
          { id: 'tri_right_isos_b', name: 'Vuông cân tại B' },
          { id: 'tri_right_isos_c', name: 'Vuông cân tại C' },
        ]
      },
      { id: 'tri_equilateral', name: 'Đáy là tam giác đều' },
      {
        id: 'tri_isosceles',
        name: 'Đáy là tam giác cân',
        items: [
          { id: 'tri_isosceles_a', name: 'Cân tại A' },
          { id: 'tri_isosceles_b', name: 'Cân tại B' },
          { id: 'tri_isosceles_c', name: 'Cân tại C' },
        ]
      },
    ]
  },
  {
    id: 'tetra',
    name: 'Tứ diện ABCD',
    icon: '🔶',
    items: [
      { id: 'tetra_general', name: 'Đáy BCD là tam giác thường' },
      {
        id: 'tetra_right',
        name: 'Đáy BCD là tam giác vuông',
        items: [
          { id: 'tetra_right_b', name: 'Vuông tại B' },
          { id: 'tetra_right_c', name: 'Vuông tại C' },
          { id: 'tetra_right_d', name: 'Vuông tại D' },
        ]
      },
      {
        id: 'tetra_right_isos',
        name: 'Đáy BCD là tam giác vuông cân',
        items: [
          { id: 'tetra_right_isos_b', name: 'Vuông cân tại B' },
          { id: 'tetra_right_isos_c', name: 'Vuông cân tại C' },
          { id: 'tetra_right_isos_d', name: 'Vuông cân tại D' },
        ]
      },
      { id: 'tetra_equilateral', name: 'Đáy BCD là tam giác đều' },
      {
        id: 'tetra_isosceles',
        name: 'Đáy BCD là tam giác cân',
        items: [
          { id: 'tetra_isosceles_b', name: 'Cân tại B' },
          { id: 'tetra_isosceles_c', name: 'Cân tại C' },
          { id: 'tetra_isosceles_d', name: 'Cân tại D' },
        ]
      },
    ]
  },
  {
    id: 'prism_right',
    name: 'Lăng trụ đứng',
    icon: '🏛️',
    items: [
      { id: 'prism_right_square', name: 'Đáy là hình vuông' },
      { id: 'prism_right_rectangle', name: 'Đáy là hình chữ nhật' },
      { id: 'prism_right_parallelogram', name: 'Đáy là hình bình hành' },
      { id: 'prism_right_rhombus', name: 'Đáy là hình thoi' },
      { id: 'prism_right_trapezoid', name: 'Đáy là hình thang' },
      {
        id: 'prism_right_tri_right',
        name: 'Đáy là tam giác vuông',
        items: [
          { id: 'prism_right_tri_right_a', name: 'Vuông tại A' },
          { id: 'prism_right_tri_right_b', name: 'Vuông tại B' },
          { id: 'prism_right_tri_right_c', name: 'Vuông tại C' },
        ]
      },
      {
        id: 'prism_right_tri_right_isos',
        name: 'Đáy là tam giác vuông cân',
        items: [
          { id: 'prism_right_tri_right_isos_a', name: 'Vuông cân tại A' },
          { id: 'prism_right_tri_right_isos_b', name: 'Vuông cân tại B' },
          { id: 'prism_right_tri_right_isos_c', name: 'Vuông cân tại C' },
        ]
      },
      {
        id: 'prism_right_tri_isosceles',
        name: 'Đáy là tam giác cân',
        items: [
          { id: 'prism_right_tri_isosceles_a', name: 'Cân tại A' },
          { id: 'prism_right_tri_isosceles_b', name: 'Cân tại B' },
          { id: 'prism_right_tri_isosceles_c', name: 'Cân tại C' },
        ]
      },
    ]
  },
  {
    id: 'prism_oblique',
    name: 'Lăng trụ xiên',
    icon: '📐',
    items: [
      { id: 'prism_oblique_square', name: 'Đáy là hình vuông' },
      { id: 'prism_oblique_rectangle', name: 'Đáy là hình chữ nhật' },
      { id: 'prism_oblique_parallelogram', name: 'Đáy là hình bình hành' },
      { id: 'prism_oblique_rhombus', name: 'Đáy là hình thoi' },
      { id: 'prism_oblique_trapezoid', name: 'Đáy là hình thang' },
      {
        id: 'prism_oblique_tri_right',
        name: 'Đáy là tam giác vuông',
        items: [
          { id: 'prism_oblique_tri_right_a', name: 'Vuông tại A' },
          { id: 'prism_oblique_tri_right_b', name: 'Vuông tại B' },
          { id: 'prism_oblique_tri_right_c', name: 'Vuông tại C' },
        ]
      },
      {
        id: 'prism_oblique_tri_right_isos',
        name: 'Đáy là tam giác vuông cân',
        items: [
          { id: 'prism_oblique_tri_right_isos_a', name: 'Vuông cân tại A' },
          { id: 'prism_oblique_tri_right_isos_b', name: 'Vuông cân tại B' },
          { id: 'prism_oblique_tri_right_isos_c', name: 'Vuông cân tại C' },
        ]
      },
      {
        id: 'prism_oblique_tri_isosceles',
        name: 'Đáy là tam giác cân',
        items: [
          { id: 'prism_oblique_tri_isosceles_a', name: 'Cân tại A' },
          { id: 'prism_oblique_tri_isosceles_b', name: 'Cân tại B' },
          { id: 'prism_oblique_tri_isosceles_c', name: 'Cân tại C' },
        ]
      },
    ]
  }
];

const QUAD_FACES = [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']];
const QUAD_EDGES = [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A']];
const QUAD_LABELS = ['S', 'A', 'B', 'C', 'D'];

const TRI_FACES = [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']];
const TRI_EDGES = [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']];
const TRI_LABELS = ['S', 'A', 'B', 'C'];

const TETRA_FACES = [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']];
const TETRA_EDGES = [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']];
const TETRA_LABELS = ['A', 'B', 'C', 'D'];

// Prism Geometry constants
const PRISM_QUAD_FACES = [
  ['A', 'B', 'C', 'D'],
  ["A'", "B'", "C'", "D'"],
  ['A', 'B', "B'", "A'"],
  ['B', 'C', "C'", "B'"],
  ['C', 'D', "D'", "C'"],
  ['D', 'A', "A'", "D'"]
];
const PRISM_QUAD_EDGES = [
  ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'],
  ["A'", "B'"], ["B'", "C'"], ["C'", "D'"], ["D'", "A'"],
  ['A', "A'"], ['B', "B'"], ['C', "C'"], ['D', "D'"]
];
const PRISM_QUAD_LABELS = ['A', 'B', 'C', 'D', "A'", "B'", "C'", "D'"];

const PRISM_TRI_FACES = [
  ['A', 'B', 'C'],
  ["A'", "B'", "C'"],
  ['A', 'B', "B'", "A'"],
  ['B', 'C', "C'", "B'"],
  ['C', 'A', "A'", "C'"]
];
const PRISM_TRI_EDGES = [
  ['A', 'B'], ['B', 'C'], ['C', 'A'],
  ["A'", "B'"], ["B'", "C'"], ["C'", "A'"],
  ['A', "A'"], ['B', "B'"], ['C', "C'"]
];
const PRISM_TRI_LABELS = ['A', 'B', 'C', "A'", "B'", "C'"];

const PRISM_BASES = {
  square: {
    A: new THREE.Vector3(-1.5, -1, -1.5),
    B: new THREE.Vector3(1.5, -1, -1.5),
    C: new THREE.Vector3(1.5, -1, 1.5),
    D: new THREE.Vector3(-1.5, -1, 1.5),
  },
  rectangle: {
    A: new THREE.Vector3(-1.8, -1, -1),
    B: new THREE.Vector3(1.8, -1, -1),
    C: new THREE.Vector3(1.8, -1, 1.5),
    D: new THREE.Vector3(-1.8, -1, 1.5),
  },
  parallelogram: {
    A: new THREE.Vector3(-1.5, -1, -1),
    B: new THREE.Vector3(2.5, -1, -1),
    C: new THREE.Vector3(1.5, -1, 1.5),
    D: new THREE.Vector3(-2.5, -1, 1.5),
  },
  rhombus: {
    A: new THREE.Vector3(-1.2, -1, -1),
    B: new THREE.Vector3(2.0, -1, -1),
    C: new THREE.Vector3(-0.12, -1, 1.4),
    D: new THREE.Vector3(-3.32, -1, 1.4),
  },
  trapezoid: {
    A: new THREE.Vector3(-1.5, -1, -1),
    B: new THREE.Vector3(2.5, -1, -1),
    C: new THREE.Vector3(1.0, -1, 1.5),
    D: new THREE.Vector3(-1.6, -1, 1.5),
  },
  tri_right_a: {
    A: new THREE.Vector3(-1.2, -1, -1),
    B: new THREE.Vector3(2.0, -1, -1),
    C: new THREE.Vector3(-1.2, -1, 1.6),
  },
  tri_right_b: {
    A: new THREE.Vector3(-2.0, -1, -1),
    B: new THREE.Vector3(1.5, -1, -1),
    C: new THREE.Vector3(1.5, -1, 1.6),
  },
  tri_right_c: {
    A: new THREE.Vector3(-1.8, -1, -0.5),
    B: new THREE.Vector3(2.0, -1, -0.3),
    C: new THREE.Vector3(0, -1, 1.5),
  },
  tri_right_isos_a: {
    A: new THREE.Vector3(-1.2, -1, -1),
    B: new THREE.Vector3(2.0, -1, -1),
    C: new THREE.Vector3(-1.2, -1, 2.2),
  },
  tri_right_isos_b: {
    A: new THREE.Vector3(-2.0, -1, -1),
    B: new THREE.Vector3(1.5, -1, -1),
    C: new THREE.Vector3(1.5, -1, 2.5),
  },
  tri_right_isos_c: {
    A: new THREE.Vector3(-1.5, -1, -0.5),
    B: new THREE.Vector3(1.5, -1, -0.5),
    C: new THREE.Vector3(0, -1, 1.0),
  },
  tri_isosceles_a: {
    A: new THREE.Vector3(-1.5, -1, -1),
    B: new THREE.Vector3(2.0, -1, -1),
    C: new THREE.Vector3(0.95, -1, 1.5),
  },
  tri_isosceles_b: {
    A: new THREE.Vector3(-2.0, -1, -0.5),
    B: new THREE.Vector3(1.5, -1, -1),
    C: new THREE.Vector3(0.2, -1, 1.5),
  },
  tri_isosceles_c: {
    A: new THREE.Vector3(-1.8, -1, -0.8),
    B: new THREE.Vector3(1.8, -1, -0.8),
    C: new THREE.Vector3(0, -1, 1.6),
  }
};

const SHIFT_RIGHT_PRISM = new THREE.Vector3(0, 2.6, 0);
const SHIFT_OBLIQUE_PRISM = new THREE.Vector3(0.7, 2.5, 0.4);

const makePrism = (categoryName, subName, name, baseVerts, shift) => {
  const isQuad = Object.keys(baseVerts).length === 4;
  const vertices = {};
  for (const [k, v] of Object.entries(baseVerts)) {
    vertices[k] = v.clone();
    vertices[k + "'"] = new THREE.Vector3(v.x + shift.x, v.y + shift.y, v.z + shift.z);
  }
  return {
    categoryName,
    subName,
    name,
    vertices,
    faces: isQuad ? PRISM_QUAD_FACES : PRISM_TRI_FACES,
    edges: isQuad ? PRISM_QUAD_EDGES : PRISM_TRI_EDGES,
    labels: isQuad ? PRISM_QUAD_LABELS : PRISM_TRI_LABELS
  };
};

export const PARALLEL_SHAPES = {
  // 1. Chóp tứ giác S.ABCD
  quad_parallelogram: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình bình hành',
    name: 'Chóp S.ABCD (đáy hình bình hành)',
    vertices: {
      S: new THREE.Vector3(-0.5, 2.5, 0),
      A: new THREE.Vector3(-1.5, -1, -1),
      B: new THREE.Vector3(2.5, -1, -1),
      C: new THREE.Vector3(1.5, -1, 1.5),
      D: new THREE.Vector3(-2.5, -1, 1.5),
    },
    faces: QUAD_FACES,
    edges: QUAD_EDGES,
    labels: QUAD_LABELS
  },
  quad_rectangle: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình chữ nhật',
    name: 'Chóp S.ABCD (đáy hình chữ nhật)',
    vertices: {
      S: new THREE.Vector3(-0.6, 2.5, -0.6),
      A: new THREE.Vector3(-1.8, -1, -1),
      B: new THREE.Vector3(1.8, -1, -1),
      C: new THREE.Vector3(1.8, -1, 1.5),
      D: new THREE.Vector3(-1.8, -1, 1.5),
    },
    faces: QUAD_FACES,
    edges: QUAD_EDGES,
    labels: QUAD_LABELS
  },
  quad_square: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình vuông',
    name: 'Chóp S.ABCD (đáy hình vuông)',
    vertices: {
      S: new THREE.Vector3(-0.5, 2.6, -0.5),
      A: new THREE.Vector3(-1.5, -1, -1.5),
      B: new THREE.Vector3(1.5, -1, -1.5),
      C: new THREE.Vector3(1.5, -1, 1.5),
      D: new THREE.Vector3(-1.5, -1, 1.5),
    },
    faces: QUAD_FACES,
    edges: QUAD_EDGES,
    labels: QUAD_LABELS
  },
  quad_rhombus: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình thoi',
    name: 'Chóp S.ABCD (đáy hình thoi)',
    vertices: {
      S: new THREE.Vector3(-0.6, 2.5, -0.6),
      A: new THREE.Vector3(-1.2, -1, -1),
      B: new THREE.Vector3(2.0, -1, -1),
      C: new THREE.Vector3(-0.12, -1, 1.4),
      D: new THREE.Vector3(-3.32, -1, 1.4),
    },
    faces: QUAD_FACES,
    edges: QUAD_EDGES,
    labels: QUAD_LABELS
  },
  quad_arbitrary: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là tứ giác bất kì',
    name: 'Chóp S.ABCD (đáy tứ giác bất kì)',
    vertices: {
      S: new THREE.Vector3(-0.4, 2.8, -0.4),
      A: new THREE.Vector3(-2.0, -1, -1.2),
      B: new THREE.Vector3(2.6, -1, -0.8),
      C: new THREE.Vector3(1.8, -1, 1.6),
      D: new THREE.Vector3(-2.2, -1, 1.2),
    },
    faces: QUAD_FACES,
    edges: QUAD_EDGES,
    labels: QUAD_LABELS
  },
  quad_trapezoid: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình thang thường',
    name: 'Chóp S.ABCD (đáy hình thang thường)',
    vertices: {
      S: new THREE.Vector3(-0.5, 2.6, -0.6),
      A: new THREE.Vector3(-1.5, -1, -1),
      B: new THREE.Vector3(2.5, -1, -1),
      C: new THREE.Vector3(1.0, -1, 1.5),
      D: new THREE.Vector3(-1.6, -1, 1.5),
    },
    faces: QUAD_FACES,
    edges: QUAD_EDGES,
    labels: QUAD_LABELS
  },
  quad_trapezoid_ab_2cd: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình thang có AB=2CD',
    name: 'Chóp S.ABCD (đáy hình thang AB=2CD)',
    vertices: {
      S: new THREE.Vector3(-0.6, 2.6, -0.6),
      A: new THREE.Vector3(-2.0, -1, -1),
      B: new THREE.Vector3(2.0, -1, -1),
      C: new THREE.Vector3(0.5, -1, 1.5),
      D: new THREE.Vector3(-1.5, -1, 1.5),
    },
    faces: QUAD_FACES,
    edges: QUAD_EDGES,
    labels: QUAD_LABELS
  },

  // 2. Chóp tam giác S.ABC
  tri_general: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác thường',
    name: 'Chóp S.ABC (đáy tam giác thường)',
    vertices: {
      S: new THREE.Vector3(-0.5, 2.6, -0.4),
      A: new THREE.Vector3(-1.6, -1, -1),
      B: new THREE.Vector3(2.2, -1, -0.8),
      C: new THREE.Vector3(0.2, -1, 1.5),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },
  tri_right_a: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông tại A',
    name: 'Chóp S.ABC (đáy vuông tại A)',
    vertices: {
      S: new THREE.Vector3(-0.5, 2.6, -0.3),
      A: new THREE.Vector3(-1.2, -1, -1),
      B: new THREE.Vector3(2.0, -1, -1),
      C: new THREE.Vector3(-1.2, -1, 1.6),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },
  tri_right_b: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông tại B',
    name: 'Chóp S.ABC (đáy vuông tại B)',
    vertices: {
      S: new THREE.Vector3(-0.6, 2.6, -0.4),
      A: new THREE.Vector3(-2.0, -1, -1),
      B: new THREE.Vector3(1.5, -1, -1),
      C: new THREE.Vector3(1.5, -1, 1.6),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },
  tri_right_c: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông tại C',
    name: 'Chóp S.ABC (đáy vuông tại C)',
    vertices: {
      S: new THREE.Vector3(-0.5, 2.6, -0.4),
      A: new THREE.Vector3(-1.8, -1, -0.5),
      B: new THREE.Vector3(2.0, -1, -0.3),
      C: new THREE.Vector3(0, -1, 1.5),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },
  tri_right_isos_a: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông cân tại A',
    name: 'Chóp S.ABC (đáy vuông cân tại A)',
    vertices: {
      S: new THREE.Vector3(-0.5, 2.6, -0.3),
      A: new THREE.Vector3(-1.2, -1, -1),
      B: new THREE.Vector3(2.0, -1, -1),
      C: new THREE.Vector3(-1.2, -1, 2.2),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },
  tri_right_isos_b: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông cân tại B',
    name: 'Chóp S.ABC (đáy vuông cân tại B)',
    vertices: {
      S: new THREE.Vector3(-0.6, 2.6, -0.4),
      A: new THREE.Vector3(-2.0, -1, -1),
      B: new THREE.Vector3(1.5, -1, -1),
      C: new THREE.Vector3(1.5, -1, 2.5),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },
  tri_right_isos_c: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông cân tại C',
    name: 'Chóp S.ABC (đáy vuông cân tại C)',
    vertices: {
      S: new THREE.Vector3(-0.5, 2.6, -0.4),
      A: new THREE.Vector3(-1.5, -1, -0.5),
      B: new THREE.Vector3(1.5, -1, -0.5),
      C: new THREE.Vector3(0, -1, 1.0),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },
  tri_equilateral: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác đều',
    name: 'Chóp S.ABC (đáy tam giác đều)',
    vertices: {
      S: new THREE.Vector3(-0.5, 2.6, -0.3),
      A: new THREE.Vector3(-1.8, -1, -1),
      B: new THREE.Vector3(1.8, -1, -1),
      C: new THREE.Vector3(0, -1, 2.12),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },
  tri_isosceles_a: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác cân tại A',
    name: 'Chóp S.ABC (đáy cân tại A)',
    vertices: {
      S: new THREE.Vector3(-0.6, 2.6, -0.4),
      A: new THREE.Vector3(-1.5, -1, -1),
      B: new THREE.Vector3(2.0, -1, -1),
      C: new THREE.Vector3(0.95, -1, 1.5),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },
  tri_isosceles_b: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác cân tại B',
    name: 'Chóp S.ABC (đáy cân tại B)',
    vertices: {
      S: new THREE.Vector3(-0.6, 2.6, -0.4),
      A: new THREE.Vector3(-1.5, -1, -1),
      B: new THREE.Vector3(2.0, -1, -1),
      C: new THREE.Vector3(-0.45, -1, 1.5),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },
  tri_isosceles_c: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác cân tại C',
    name: 'Chóp S.ABC (đáy cân tại C)',
    vertices: {
      S: new THREE.Vector3(-0.5, 2.6, -0.4),
      A: new THREE.Vector3(-1.8, -1, -1),
      B: new THREE.Vector3(1.8, -1, -1),
      C: new THREE.Vector3(0, -1, 1.6),
    },
    faces: TRI_FACES,
    edges: TRI_EDGES,
    labels: TRI_LABELS
  },

  // 3. Tứ diện ABCD (đáy BCD)
  tetra_general: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác thường',
    name: 'Tứ diện ABCD (đáy BCD thường)',
    vertices: {
      A: new THREE.Vector3(-0.5, 2.6, -0.4),
      B: new THREE.Vector3(-1.6, -1, -1),
      C: new THREE.Vector3(2.2, -1, -0.8),
      D: new THREE.Vector3(0.2, -1, 1.5),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },
  tetra_right_b: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác vuông tại B',
    name: 'Tứ diện ABCD (đáy BCD vuông tại B)',
    vertices: {
      A: new THREE.Vector3(-0.5, 2.6, -0.3),
      B: new THREE.Vector3(-1.2, -1, -1),
      C: new THREE.Vector3(2.0, -1, -1),
      D: new THREE.Vector3(-1.2, -1, 1.6),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },
  tetra_right_c: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác vuông tại C',
    name: 'Tứ diện ABCD (đáy BCD vuông tại C)',
    vertices: {
      A: new THREE.Vector3(-0.5, 2.6, -0.3),
      B: new THREE.Vector3(-2.0, -1, -1),
      C: new THREE.Vector3(1.5, -1, -1),
      D: new THREE.Vector3(1.5, -1, 1.6),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },
  tetra_right_d: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác vuông tại D',
    name: 'Tứ diện ABCD (đáy BCD vuông tại D)',
    vertices: {
      A: new THREE.Vector3(-0.5, 2.6, -0.4),
      B: new THREE.Vector3(-1.8, -1, -0.5),
      C: new THREE.Vector3(2.0, -1, -0.3),
      D: new THREE.Vector3(0, -1, 1.5),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },
  tetra_right_isos_b: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác vuông cân tại B',
    name: 'Tứ diện ABCD (đáy BCD vuông cân tại B)',
    vertices: {
      A: new THREE.Vector3(-0.5, 2.6, -0.3),
      B: new THREE.Vector3(-1.2, -1, -1),
      C: new THREE.Vector3(2.0, -1, -1),
      D: new THREE.Vector3(-1.2, -1, 2.2),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },
  tetra_right_isos_c: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác vuông cân tại C',
    name: 'Tứ diện ABCD (đáy BCD vuông cân tại C)',
    vertices: {
      A: new THREE.Vector3(-0.5, 2.6, -0.3),
      B: new THREE.Vector3(-2.0, -1, -1),
      C: new THREE.Vector3(1.5, -1, -1),
      D: new THREE.Vector3(1.5, -1, 2.5),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },
  tetra_right_isos_d: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác vuông cân tại D',
    name: 'Tứ diện ABCD (đáy BCD vuông cân tại D)',
    vertices: {
      A: new THREE.Vector3(-0.5, 2.6, -0.4),
      B: new THREE.Vector3(-1.5, -1, -0.5),
      C: new THREE.Vector3(1.5, -1, -0.5),
      D: new THREE.Vector3(0, -1, 1.0),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },
  tetra_equilateral: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác đều',
    name: 'Tứ diện ABCD (đáy BCD đều)',
    vertices: {
      A: new THREE.Vector3(-0.5, 2.6, -0.3),
      B: new THREE.Vector3(-1.8, -1, -1),
      C: new THREE.Vector3(1.8, -1, -1),
      D: new THREE.Vector3(0, -1, 2.12),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },
  tetra_isosceles_b: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác cân tại B',
    name: 'Tứ diện ABCD (đáy BCD cân tại B)',
    vertices: {
      A: new THREE.Vector3(-0.6, 2.6, -0.4),
      B: new THREE.Vector3(-1.5, -1, -1),
      C: new THREE.Vector3(2.0, -1, -1),
      D: new THREE.Vector3(0.95, -1, 1.5),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },
  tetra_isosceles_c: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác cân tại C',
    name: 'Tứ diện ABCD (đáy BCD cân tại C)',
    vertices: {
      A: new THREE.Vector3(-0.6, 2.6, -0.4),
      B: new THREE.Vector3(-1.5, -1, -1),
      C: new THREE.Vector3(2.0, -1, -1),
      D: new THREE.Vector3(-0.45, -1, 1.5),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },
  tetra_isosceles_d: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy BCD là tam giác cân tại D',
    name: 'Tứ diện ABCD (đáy BCD cân tại D)',
    vertices: {
      A: new THREE.Vector3(-0.5, 2.6, -0.4),
      B: new THREE.Vector3(-1.8, -1, -1),
      C: new THREE.Vector3(1.8, -1, -1),
      D: new THREE.Vector3(0, -1, 1.6),
    },
    faces: TETRA_FACES,
    edges: TETRA_EDGES,
    labels: TETRA_LABELS
  },

  // 4. Lăng trụ đứng
  prism_right_square: makePrism('Lăng trụ đứng', 'Đáy là hình vuông', 'Lăng trụ đứng (đáy hình vuông)', PRISM_BASES.square, SHIFT_RIGHT_PRISM),
  prism_right_rectangle: makePrism('Lăng trụ đứng', 'Đáy là hình chữ nhật', 'Lăng trụ đứng (đáy hình chữ nhật)', PRISM_BASES.rectangle, SHIFT_RIGHT_PRISM),
  prism_right_parallelogram: makePrism('Lăng trụ đứng', 'Đáy là hình bình hành', 'Lăng trụ đứng (đáy hình bình hành)', PRISM_BASES.parallelogram, SHIFT_RIGHT_PRISM),
  prism_right_rhombus: makePrism('Lăng trụ đứng', 'Đáy là hình thoi', 'Lăng trụ đứng (đáy hình thoi)', PRISM_BASES.rhombus, SHIFT_RIGHT_PRISM),
  prism_right_trapezoid: makePrism('Lăng trụ đứng', 'Đáy là hình thang', 'Lăng trụ đứng (đáy hình thang)', PRISM_BASES.trapezoid, SHIFT_RIGHT_PRISM),
  prism_right_tri_right_a: makePrism('Lăng trụ đứng', 'Đáy là tam giác vuông tại A', 'Lăng trụ đứng (đáy vuông tại A)', PRISM_BASES.tri_right_a, SHIFT_RIGHT_PRISM),
  prism_right_tri_right_b: makePrism('Lăng trụ đứng', 'Đáy là tam giác vuông tại B', 'Lăng trụ đứng (đáy vuông tại B)', PRISM_BASES.tri_right_b, SHIFT_RIGHT_PRISM),
  prism_right_tri_right_c: makePrism('Lăng trụ đứng', 'Đáy là tam giác vuông tại C', 'Lăng trụ đứng (đáy vuông tại C)', PRISM_BASES.tri_right_c, SHIFT_RIGHT_PRISM),
  prism_right_tri_right_isos_a: makePrism('Lăng trụ đứng', 'Đáy là tam giác vuông cân tại A', 'Lăng trụ đứng (đáy vuông cân tại A)', PRISM_BASES.tri_right_isos_a, SHIFT_RIGHT_PRISM),
  prism_right_tri_right_isos_b: makePrism('Lăng trụ đứng', 'Đáy là tam giác vuông cân tại B', 'Lăng trụ đứng (đáy vuông cân tại B)', PRISM_BASES.tri_right_isos_b, SHIFT_RIGHT_PRISM),
  prism_right_tri_right_isos_c: makePrism('Lăng trụ đứng', 'Đáy là tam giác vuông cân tại C', 'Lăng trụ đứng (đáy vuông cân tại C)', PRISM_BASES.tri_right_isos_c, SHIFT_RIGHT_PRISM),
  prism_right_tri_isosceles_a: makePrism('Lăng trụ đứng', 'Đáy là tam giác cân tại A', 'Lăng trụ đứng (đáy cân tại A)', PRISM_BASES.tri_isosceles_a, SHIFT_RIGHT_PRISM),
  prism_right_tri_isosceles_b: makePrism('Lăng trụ đứng', 'Đáy là tam giác cân tại B', 'Lăng trụ đứng (đáy cân tại B)', PRISM_BASES.tri_isosceles_b, SHIFT_RIGHT_PRISM),
  prism_right_tri_isosceles_c: makePrism('Lăng trụ đứng', 'Đáy là tam giác cân tại C', 'Lăng trụ đứng (đáy cân tại C)', PRISM_BASES.tri_isosceles_c, SHIFT_RIGHT_PRISM),

  // 5. Lăng trụ xiên
  prism_oblique_square: makePrism('Lăng trụ xiên', 'Đáy là hình vuông', 'Lăng trụ xiên (đáy hình vuông)', PRISM_BASES.square, SHIFT_OBLIQUE_PRISM),
  prism_oblique_rectangle: makePrism('Lăng trụ xiên', 'Đáy là hình chữ nhật', 'Lăng trụ xiên (đáy hình chữ nhật)', PRISM_BASES.rectangle, SHIFT_OBLIQUE_PRISM),
  prism_oblique_parallelogram: makePrism('Lăng trụ xiên', 'Đáy là hình bình hành', 'Lăng trụ xiên (đáy hình bình hành)', PRISM_BASES.parallelogram, SHIFT_OBLIQUE_PRISM),
  prism_oblique_rhombus: makePrism('Lăng trụ xiên', 'Đáy là hình thoi', 'Lăng trụ xiên (đáy hình thoi)', PRISM_BASES.rhombus, SHIFT_OBLIQUE_PRISM),
  prism_oblique_trapezoid: makePrism('Lăng trụ xiên', 'Đáy là hình thang', 'Lăng trụ xiên (đáy hình thang)', PRISM_BASES.trapezoid, SHIFT_OBLIQUE_PRISM),
  prism_oblique_tri_right_a: makePrism('Lăng trụ xiên', 'Đáy là tam giác vuông tại A', 'Lăng trụ xiên (đáy vuông tại A)', PRISM_BASES.tri_right_a, SHIFT_OBLIQUE_PRISM),
  prism_oblique_tri_right_b: makePrism('Lăng trụ xiên', 'Đáy là tam giác vuông tại B', 'Lăng trụ xiên (đáy vuông tại B)', PRISM_BASES.tri_right_b, SHIFT_OBLIQUE_PRISM),
  prism_oblique_tri_right_c: makePrism('Lăng trụ xiên', 'Đáy là tam giác vuông tại C', 'Lăng trụ xiên (đáy vuông tại C)', PRISM_BASES.tri_right_c, SHIFT_OBLIQUE_PRISM),
  prism_oblique_tri_right_isos_a: makePrism('Lăng trụ xiên', 'Đáy là tam giác vuông cân tại A', 'Lăng trụ xiên (đáy vuông cân tại A)', PRISM_BASES.tri_right_isos_a, SHIFT_OBLIQUE_PRISM),
  prism_oblique_tri_right_isos_b: makePrism('Lăng trụ xiên', 'Đáy là tam giác vuông cân tại B', 'Lăng trụ xiên (đáy vuông cân tại B)', PRISM_BASES.tri_right_isos_b, SHIFT_OBLIQUE_PRISM),
  prism_oblique_tri_right_isos_c: makePrism('Lăng trụ xiên', 'Đáy là tam giác vuông cân tại C', 'Lăng trụ xiên (đáy vuông cân tại C)', PRISM_BASES.tri_right_isos_c, SHIFT_OBLIQUE_PRISM),
  prism_oblique_tri_isosceles_a: makePrism('Lăng trụ xiên', 'Đáy là tam giác cân tại A', 'Lăng trụ xiên (đáy cân tại A)', PRISM_BASES.tri_isosceles_a, SHIFT_OBLIQUE_PRISM),
  prism_oblique_tri_isosceles_b: makePrism('Lăng trụ xiên', 'Đáy là tam giác cân tại B', 'Lăng trụ xiên (đáy cân tại B)', PRISM_BASES.tri_isosceles_b, SHIFT_OBLIQUE_PRISM),
  prism_oblique_tri_isosceles_c: makePrism('Lăng trụ xiên', 'Đáy là tam giác cân tại C', 'Lăng trụ xiên (đáy cân tại C)', PRISM_BASES.tri_isosceles_c, SHIFT_OBLIQUE_PRISM)
};

// Legacy aliases so old state / bookmarks do not break
PARALLEL_SHAPES.parallelogramPyramid = PARALLEL_SHAPES.quad_parallelogram;
PARALLEL_SHAPES.quadrilateralPyramid = PARALLEL_SHAPES.quad_arbitrary;
PARALLEL_SHAPES.trapezoidPyramid = PARALLEL_SHAPES.quad_trapezoid;
PARALLEL_SHAPES.rectanglePyramid = PARALLEL_SHAPES.quad_rectangle;
PARALLEL_SHAPES.tetrahedron = PARALLEL_SHAPES.tetra_general;
PARALLEL_SHAPES.triangularPyramid = PARALLEL_SHAPES.tri_general;
