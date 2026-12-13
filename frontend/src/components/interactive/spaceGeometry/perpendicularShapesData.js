import * as THREE from 'three';

export const PERPENDICULAR_SHAPE_CATEGORIES = [
  {
    id: 'quad',
    name: 'Khối chóp tứ giác S.ABCD',
    icon: '🔷',
    subgroups: [
      {
        id: 'quad_sa',
        name: 'Cạnh bên SA vuông góc với đáy',
        items: [
          { id: 'quad_sa_parallelogram', name: 'Đáy là hình bình hành' },
          { id: 'quad_sa_square', name: 'Đáy là hình vuông' },
          { id: 'quad_sa_rectangle', name: 'Đáy là hình chữ nhật' },
          { id: 'quad_sa_rhombus', name: 'Đáy là hình thoi' },
          { id: 'quad_sa_arbitrary', name: 'Đáy là tứ giác bất kì' },
          {
            id: 'quad_sa_trapezoid_group',
            name: 'Đáy là hình thang',
            items: [
              { id: 'quad_sa_trapezoid', name: 'Hình thang thường' },
              { id: 'quad_sa_trapezoid_2', name: 'Hình thang có AB = 2CD' },
            ]
          }
        ]
      },
      {
        id: 'quad_sab',
        name: 'Mặt bên (SAB) vuông góc với đáy',
        items: [
          { id: 'quad_sab_parallelogram', name: 'Đáy là hình bình hành' },
          { id: 'quad_sab_square', name: 'Đáy là hình vuông' },
          { id: 'quad_sab_rectangle', name: 'Đáy là hình chữ nhật' },
          { id: 'quad_sab_rhombus', name: 'Đáy là hình thoi' },
          { id: 'quad_sab_arbitrary', name: 'Đáy là tứ giác bất kì' },
          {
            id: 'quad_sab_trapezoid_group',
            name: 'Đáy là hình thang',
            items: [
              { id: 'quad_sab_trapezoid', name: 'Hình thang thường' },
              { id: 'quad_sab_trapezoid_2', name: 'Hình thang có AB = 2CD' },
            ]
          }
        ]
      }
    ],
    items: [
      { id: 'quad_regular', name: 'Khối chóp tứ giác đều' }
    ]
  },
  {
    id: 'tri',
    name: 'Khối chóp tam giác S.ABC',
    icon: '🔺',
    subgroups: [
      {
        id: 'tri_sa',
        name: 'Cạnh bên SA vuông góc với đáy',
        items: [
          { id: 'tri_sa_general', name: 'Đáy là tam giác thường' },
          { id: 'tri_sa_equilateral', name: 'Đáy là tam giác đều' },
          {
            id: 'tri_sa_right',
            name: 'Đáy là tam giác vuông',
            items: [
              { id: 'tri_sa_right_a', name: 'Vuông tại A' },
              { id: 'tri_sa_right_b', name: 'Vuông tại B' },
              { id: 'tri_sa_right_c', name: 'Vuông tại C' },
            ]
          },
          {
            id: 'tri_sa_right_isos',
            name: 'Đáy là tam giác vuông cân',
            items: [
              { id: 'tri_sa_right_isos_a', name: 'Vuông cân tại A' },
              { id: 'tri_sa_right_isos_b', name: 'Vuông cân tại B' },
              { id: 'tri_sa_right_isos_c', name: 'Vuông cân tại C' },
            ]
          },
          {
            id: 'tri_sa_isos',
            name: 'Đáy là tam giác cân',
            items: [
              { id: 'tri_sa_isos_a', name: 'Cân tại A' },
              { id: 'tri_sa_isos_b', name: 'Cân tại B' },
              { id: 'tri_sa_isos_c', name: 'Cân tại C' },
            ]
          }
        ]
      },
      {
        id: 'tri_sab',
        name: 'Mặt bên (SAB) vuông góc với đáy',
        items: [
          { id: 'tri_sab_general', name: 'Đáy là tam giác thường' },
          { id: 'tri_sab_equilateral', name: 'Đáy là tam giác đều' },
          {
            id: 'tri_sab_right',
            name: 'Đáy là tam giác vuông',
            items: [
              { id: 'tri_sab_right_a', name: 'Vuông tại A' },
              { id: 'tri_sab_right_b', name: 'Vuông tại B' },
              { id: 'tri_sab_right_c', name: 'Vuông tại C' },
            ]
          },
          {
            id: 'tri_sab_right_isos',
            name: 'Đáy là tam giác vuông cân',
            items: [
              { id: 'tri_sab_right_isos_a', name: 'Vuông cân tại A' },
              { id: 'tri_sab_right_isos_b', name: 'Vuông cân tại B' },
              { id: 'tri_sab_right_isos_c', name: 'Vuông cân tại C' },
            ]
          },
          {
            id: 'tri_sab_isos',
            name: 'Đáy là tam giác cân',
            items: [
              { id: 'tri_sab_isos_a', name: 'Cân tại A' },
              { id: 'tri_sab_isos_b', name: 'Cân tại B' },
              { id: 'tri_sab_isos_c', name: 'Cân tại C' },
            ]
          }
        ]
      }
    ],
    items: [
      { id: 'tri_regular', name: 'Khối chóp tam giác đều' }
    ]
  },
  {
    id: 'tetra',
    name: 'Khối tứ diện ABCD',
    icon: '🔶',
    subgroups: [
      {
        id: 'tetra_ab',
        name: 'Cạnh bên AB vuông góc với đáy',
        items: [
          { id: 'tetra_ab_general', name: 'Đáy là tam giác thường' },
          { id: 'tetra_ab_equilateral', name: 'Đáy là tam giác đều' },
          {
            id: 'tetra_ab_right',
            name: 'Đáy là tam giác vuông',
            items: [
              { id: 'tetra_ab_right_b', name: 'Vuông tại B' },
              { id: 'tetra_ab_right_c', name: 'Vuông tại C' },
              { id: 'tetra_ab_right_d', name: 'Vuông tại D' },
            ]
          },
          {
            id: 'tetra_ab_right_isos',
            name: 'Đáy là tam giác vuông cân',
            items: [
              { id: 'tetra_ab_right_isos_b', name: 'Vuông cân tại B' },
              { id: 'tetra_ab_right_isos_c', name: 'Vuông cân tại C' },
              { id: 'tetra_ab_right_isos_d', name: 'Vuông cân tại D' },
            ]
          },
          {
            id: 'tetra_ab_isos',
            name: 'Đáy là tam giác cân',
            items: [
              { id: 'tetra_ab_isos_b', name: 'Cân tại B' },
              { id: 'tetra_ab_isos_c', name: 'Cân tại C' },
              { id: 'tetra_ab_isos_d', name: 'Cân tại D' },
            ]
          }
        ]
      },
      {
        id: 'tetra_abc',
        name: 'Mặt bên (ABC) vuông góc với đáy',
        items: [
          { id: 'tetra_abc_general', name: 'Đáy là tam giác thường' },
          { id: 'tetra_abc_equilateral', name: 'Đáy là tam giác đều' },
          {
            id: 'tetra_abc_right',
            name: 'Đáy là tam giác vuông',
            items: [
              { id: 'tetra_abc_right_b', name: 'Vuông tại B' },
              { id: 'tetra_abc_right_c', name: 'Vuông tại C' },
              { id: 'tetra_abc_right_d', name: 'Vuông tại D' },
            ]
          },
          {
            id: 'tetra_abc_right_isos',
            name: 'Đáy là tam giác vuông cân',
            items: [
              { id: 'tetra_abc_right_isos_b', name: 'Vuông cân tại B' },
              { id: 'tetra_abc_right_isos_c', name: 'Vuông cân tại C' },
              { id: 'tetra_abc_right_isos_d', name: 'Vuông cân tại D' },
            ]
          },
          {
            id: 'tetra_abc_isos',
            name: 'Đáy là tam giác cân',
            items: [
              { id: 'tetra_abc_isos_b', name: 'Cân tại B' },
              { id: 'tetra_abc_isos_c', name: 'Cân tại C' },
              { id: 'tetra_abc_isos_d', name: 'Cân tại D' },
            ]
          }
        ]
      }
    ],
    items: [
      { id: 'tetra_regular', name: 'Tứ diện đều' },
      { id: 'tetra_right', name: 'Tứ diện vuông (O.ABC)' }
    ]
  },
  {
    id: 'prism_right',
    name: 'Khối lăng trụ đứng',
    icon: '🏛️',
    subgroups: [
      {
        id: 'prism_right_quad',
        name: 'Tùy chọn đáy là tứ giác',
        items: [
          { id: 'prism_r_square', name: 'Đáy là hình vuông' },
          { id: 'prism_r_rect', name: 'Đáy là hình chữ nhật' },
          { id: 'prism_r_para', name: 'Đáy là hình bình hành' },
          { id: 'prism_r_rhom', name: 'Đáy là hình thoi' },
          { id: 'prism_r_trap', name: 'Đáy là hình thang' }
        ]
      },
      {
        id: 'prism_right_tri',
        name: 'Tùy chọn đáy là tam giác',
        items: [
          {
            id: 'prism_r_t_right',
            name: 'Đáy là tam giác vuông',
            items: [
              { id: 'prism_r_t_right_a', name: 'Vuông tại A' },
              { id: 'prism_r_t_right_b', name: 'Vuông tại B' },
              { id: 'prism_r_t_right_c', name: 'Vuông tại C' },
            ]
          },
          {
            id: 'prism_r_t_right_isos',
            name: 'Đáy là tam giác vuông cân',
            items: [
              { id: 'prism_r_t_right_isos_a', name: 'Vuông cân tại A' },
              { id: 'prism_r_t_right_isos_b', name: 'Vuông cân tại B' },
              { id: 'prism_r_t_right_isos_c', name: 'Vuông cân tại C' },
            ]
          },
          {
            id: 'prism_r_t_isos',
            name: 'Đáy là tam giác cân',
            items: [
              { id: 'prism_r_t_isos_a', name: 'Cân tại A' },
              { id: 'prism_r_t_isos_b', name: 'Cân tại B' },
              { id: 'prism_r_t_isos_c', name: 'Cân tại C' },
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'prism_oblique',
    name: 'Khối lăng trụ xiên',
    icon: '📐',
    subgroups: [
      {
        id: 'prism_oblique_quad',
        name: 'Tùy chọn đáy là tứ giác',
        items: [
          { id: 'prism_o_square', name: 'Đáy là hình vuông' },
          { id: 'prism_o_rect', name: 'Đáy là hình chữ nhật' },
          { id: 'prism_o_para', name: 'Đáy là hình bình hành' },
          { id: 'prism_o_rhom', name: 'Đáy là hình thoi' },
          { id: 'prism_o_trap', name: 'Đáy là hình thang' }
        ]
      },
      {
        id: 'prism_oblique_tri',
        name: 'Tùy chọn đáy là tam giác',
        items: [
          {
            id: 'prism_o_t_right',
            name: 'Đáy là tam giác vuông',
            items: [
              { id: 'prism_o_t_right_a', name: 'Vuông tại A' },
              { id: 'prism_o_t_right_b', name: 'Vuông tại B' },
              { id: 'prism_o_t_right_c', name: 'Vuông tại C' },
            ]
          },
          {
            id: 'prism_o_t_right_isos',
            name: 'Đáy là tam giác vuông cân',
            items: [
              { id: 'prism_o_t_right_isos_a', name: 'Vuông cân tại A' },
              { id: 'prism_o_t_right_isos_b', name: 'Vuông cân tại B' },
              { id: 'prism_o_t_right_isos_c', name: 'Vuông cân tại C' },
            ]
          },
          {
            id: 'prism_o_t_isos',
            name: 'Đáy là tam giác cân',
            items: [
              { id: 'prism_o_t_isos_a', name: 'Cân tại A' },
              { id: 'prism_o_t_isos_b', name: 'Cân tại B' },
              { id: 'prism_o_t_isos_c', name: 'Cân tại C' },
            ]
          }
        ]
      }
    ]
  }
];

export const PERPENDICULAR_SHAPES = {
  quad_sa_parallelogram: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình bình hành',
    name: 'S.ABCD (Đáy là hình bình hành)',
    vertices: {
      "S": new THREE.Vector3(-1.5, 2.5, -1),
      "A": new THREE.Vector3(-1.5, -1, -1),
      "B": new THREE.Vector3(2.5, -1, -1),
      "D": new THREE.Vector3(-2.5, -1, 1.5),
      "C": new THREE.Vector3(1.5, -1, 1.5),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'D']],
    labels: ['S', 'A', 'B', 'C', 'D']
  },
  quad_sa_square: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình vuông',
    name: 'S.ABCD (Đáy là hình vuông)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(2, 0, 0),
      "D": new THREE.Vector3(0, 0, 2),
      "C": new THREE.Vector3(2, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'D']],
    labels: ['S', 'A', 'B', 'C', 'D']
  },
  quad_sa_rectangle: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình chữ nhật',
    name: 'S.ABCD (Đáy là hình chữ nhật)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(0, 0, 2),
      "C": new THREE.Vector3(3, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'D']],
    labels: ['S', 'A', 'B', 'C', 'D']
  },
  quad_sa_rhombus: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình thoi',
    name: 'S.ABCD (Đáy là hình thoi)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(2, 0, 0),
      "D": new THREE.Vector3(1, 0, 1.732),
      "C": new THREE.Vector3(3, 0, 1.732),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'D']],
    labels: ['S', 'A', 'B', 'C', 'D']
  },
  quad_sa_arbitrary: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là tứ giác bất kì',
    name: 'S.ABCD (Đáy là tứ giác bất kì)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(1, 0, 3),
      "C": new THREE.Vector3(4, 0, 1),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'D']],
    labels: ['S', 'A', 'B', 'C', 'D']
  },
  quad_sa_trapezoid: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình thang',
    name: 'S.ABCD (Đáy là hình thang)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(4, 0, 0),
      "D": new THREE.Vector3(1, 0, 2),
      "C": new THREE.Vector3(2.5, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'D']],
    labels: ['S', 'A', 'B', 'C', 'D']
  },
  quad_sa_trapezoid_2: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình thang có AB = 2CD',
    name: 'S.ABCD (Đáy là hình thang có AB = 2CD)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(4, 0, 0),
      "D": new THREE.Vector3(1, 0, 2),
      "C": new THREE.Vector3(3, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'D']],
    labels: ['S', 'A', 'B', 'C', 'D']
  },
  quad_sab_parallelogram: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình bình hành',
    name: 'S.ABCD (Đáy là hình bình hành)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "D": new THREE.Vector3(-0.5, 0, 2),
      "C": new THREE.Vector3(2.5, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'D', 'H']
  },
  quad_sab_square: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình vuông',
    name: 'S.ABCD (Đáy là hình vuông)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "D": new THREE.Vector3(-1.5, 0, 3),
      "C": new THREE.Vector3(1.5, 0, 3),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'D', 'H']
  },
  quad_sab_rectangle: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình chữ nhật',
    name: 'S.ABCD (Đáy là hình chữ nhật)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "D": new THREE.Vector3(-1.5, 0, 2),
      "C": new THREE.Vector3(1.5, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'D', 'H']
  },
  quad_sab_rhombus: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình thoi',
    name: 'S.ABCD (Đáy là hình thoi)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "D": new THREE.Vector3(-0.5, 0, 2.8),
      "C": new THREE.Vector3(2.5, 0, 2.8),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'D', 'H']
  },
  quad_sab_arbitrary: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là tứ giác bất kì',
    name: 'S.ABCD (Đáy là tứ giác bất kì)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(2, 0, 0),
      "H": new THREE.Vector3(0.25, 0.0, 0.0),
      "D": new THREE.Vector3(-1, 0, 2),
      "C": new THREE.Vector3(3, 0, 1.5),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'D', 'H']
  },
  quad_sab_trapezoid: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình thang',
    name: 'S.ABCD (Đáy là hình thang)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(2.5, 0, 0),
      "H": new THREE.Vector3(0.5, 0.0, 0.0),
      "D": new THREE.Vector3(-0.5, 0, 2),
      "C": new THREE.Vector3(1.5, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'D', 'H']
  },
  quad_sab_trapezoid_2: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Đáy là hình thang có AB = 2CD',
    name: 'S.ABCD (Đáy là hình thang có AB = 2CD)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-2, 0, 0),
      "B": new THREE.Vector3(2, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "D": new THREE.Vector3(-1, 0, 2),
      "C": new THREE.Vector3(1, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'D', 'H']
  },
  quad_regular: {
    categoryName: 'Chóp tứ giác S.ABCD',
    subName: 'Khối chóp tứ giác đều',
    name: 'Khối chóp tứ giác đều',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, -1.5),
      "B": new THREE.Vector3(1.5, 0, -1.5),
      "C": new THREE.Vector3(1.5, 0, 1.5),
      "O": new THREE.Vector3(0.0, 0.0, 0.0),
      "D": new THREE.Vector3(-1.5, 0, 1.5),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','D'], ['S','D','A'], ['A','B','C','D']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['S','D'], ['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A', 'C'], ['B', 'D'], ['S', 'O']],
    rightAngles: [['S', 'O', 'A'], ['S', 'O', 'B']],
    labels: ['S', 'A', 'B', 'C', 'D', 'O']
  },
  tri_sa_general: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác thường',
    name: 'S.ABC (Đáy là tam giác thường)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(1, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sa_equilateral: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác đều',
    name: 'S.ABC (Đáy là tam giác đều)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 2.598),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sa_right_a: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông tại A',
    name: 'S.ABC (Đáy là tam giác vuông tại A)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(0, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sa_right_b: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông tại B',
    name: 'S.ABC (Đáy là tam giác vuông tại B)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(3, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sa_right_c: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông tại C',
    name: 'S.ABC (Đáy là tam giác vuông tại C)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 1.5),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sa_right_isos_a: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông cân tại A',
    name: 'S.ABC (Đáy là tam giác vuông cân tại A)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(0, 0, 3),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C'], ['B', 'A', 'C']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sa_right_isos_b: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông cân tại B',
    name: 'S.ABC (Đáy là tam giác vuông cân tại B)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(3, 0, 3),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C'], ['A', 'B', 'C']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sa_right_isos_c: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông cân tại C',
    name: 'S.ABC (Đáy là tam giác vuông cân tại C)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 1.5),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C'], ['A', 'C', 'B']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sa_isos_a: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác cân tại A',
    name: 'S.ABC (Đáy là tam giác cân tại A)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(2, 0, 2),
      "C": new THREE.Vector3(-2, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sa_isos_b: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác cân tại B',
    name: 'S.ABC (Đáy là tam giác cân tại B)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(3, 0, 3),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sa_isos_c: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác cân tại C',
    name: 'S.ABC (Đáy là tam giác cân tại C)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(4, 0, 0),
      "C": new THREE.Vector3(2, 0, 3),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    rightAngles: [['S', 'A', 'B'], ['S', 'A', 'C']],
    labels: ['S', 'A', 'B', 'C']
  },
  tri_sab_general: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác thường',
    name: 'S.ABC (Đáy là tam giác thường)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(0.5, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_sab_equilateral: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác đều',
    name: 'S.ABC (Đáy là tam giác đều)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(0, 0, 2.598),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_sab_right_a: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông tại A',
    name: 'S.ABC (Đáy là tam giác vuông tại A)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(-1.5, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_sab_right_b: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông tại B',
    name: 'S.ABC (Đáy là tam giác vuông tại B)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(1.5, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_sab_right_c: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông tại C',
    name: 'S.ABC (Đáy là tam giác vuông tại C)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(0, 0, 1.5),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_sab_right_isos_a: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông cân tại A',
    name: 'S.ABC (Đáy là tam giác vuông cân tại A)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(-1.5, 0, 3),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B'], ['B', 'A', 'C']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_sab_right_isos_b: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông cân tại B',
    name: 'S.ABC (Đáy là tam giác vuông cân tại B)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(1.5, 0, 3),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B'], ['A', 'B', 'C']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_sab_right_isos_c: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác vuông cân tại C',
    name: 'S.ABC (Đáy là tam giác vuông cân tại C)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(0, 0, 1.5),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B'], ['A', 'C', 'B']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_sab_isos_a: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác cân tại A',
    name: 'S.ABC (Đáy là tam giác cân tại A)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(0, 0, 2.598),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_sab_isos_b: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác cân tại B',
    name: 'S.ABC (Đáy là tam giác cân tại B)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(0, 0, 2.598),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_sab_isos_c: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Đáy là tam giác cân tại C',
    name: 'S.ABC (Đáy là tam giác cân tại C)',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(-1.5, 0, 0),
      "B": new THREE.Vector3(1.5, 0, 0),
      "H": new THREE.Vector3(0.0, 0.0, 0.0),
      "C": new THREE.Vector3(0, 0, 2),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A'], ['S', 'H']],
    rightAngles: [['S', 'H', 'A'], ['S', 'H', 'B']],
    labels: ['S', 'A', 'B', 'C', 'H']
  },
  tri_regular: {
    categoryName: 'Chóp tam giác S.ABC',
    subName: 'Khối chóp tam giác đều',
    name: 'Khối chóp tam giác đều',
    vertices: {
      "S": new THREE.Vector3(0, 3, 0),
      "A": new THREE.Vector3(0, 0, 1.732),
      "B": new THREE.Vector3(-1.5, 0, -0.866),
      "C": new THREE.Vector3(1.5, 0, -0.866),
    },
    faces: [['S','A','B'], ['S','B','C'], ['S','C','A'], ['A','B','C']],
    edges: [['S','A'], ['S','B'], ['S','C'], ['A','B'], ['B','C'], ['C','A']],
    labels: ['S', 'A', 'B', 'C']
  },
  tetra_ab_general: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác thường',
    name: 'ABCD (Đáy là tam giác thường)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(1, 0, 2),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_ab_equilateral: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác đều',
    name: 'ABCD (Đáy là tam giác đều)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(1.5, 0, 2.598),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_ab_right_b: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông tại B',
    name: 'ABCD (Đáy là tam giác vuông tại B)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(0, 0, 2),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_ab_right_c: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông tại C',
    name: 'ABCD (Đáy là tam giác vuông tại C)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(3, 0, 2),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_ab_right_d: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông tại D',
    name: 'ABCD (Đáy là tam giác vuông tại D)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(1.5, 0, 1.5),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_ab_right_isos_b: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông cân tại B',
    name: 'ABCD (Đáy là tam giác vuông cân tại B)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(0, 0, 3),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    rightAngles: [['A', 'B', 'C'], ['A', 'B', 'D'], ['C', 'B', 'D']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_ab_right_isos_c: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông cân tại C',
    name: 'ABCD (Đáy là tam giác vuông cân tại C)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(3, 0, 3),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    rightAngles: [['A', 'B', 'C'], ['A', 'B', 'D'], ['B', 'C', 'D']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_ab_right_isos_d: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông cân tại D',
    name: 'ABCD (Đáy là tam giác vuông cân tại D)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(1.5, 0, 1.5),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    rightAngles: [['A', 'B', 'C'], ['A', 'B', 'D'], ['B', 'D', 'C']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_ab_isos_b: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác cân tại B',
    name: 'ABCD (Đáy là tam giác cân tại B)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(2, 0, 2),
      "D": new THREE.Vector3(-2, 0, 2),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_ab_isos_c: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác cân tại C',
    name: 'ABCD (Đáy là tam giác cân tại C)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(3, 0, 3),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_ab_isos_d: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác cân tại D',
    name: 'ABCD (Đáy là tam giác cân tại D)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(0, 0, 0),
      "C": new THREE.Vector3(4, 0, 0),
      "D": new THREE.Vector3(2, 0, 3),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_general: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác thường',
    name: 'ABCD (Đáy là tam giác thường)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(0.5, 0, 2),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_equilateral: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác đều',
    name: 'ABCD (Đáy là tam giác đều)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(0, 0, 2.598),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_right_b: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông tại B',
    name: 'ABCD (Đáy là tam giác vuông tại B)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(-1.5, 0, 2),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_right_c: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông tại C',
    name: 'ABCD (Đáy là tam giác vuông tại C)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(1.5, 0, 2),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_right_d: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông tại D',
    name: 'ABCD (Đáy là tam giác vuông tại D)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(0, 0, 1.5),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_right_isos_b: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông cân tại B',
    name: 'ABCD (Đáy là tam giác vuông cân tại B)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(-1.5, 0, 3),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    rightAngles: [['C', 'B', 'D']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_right_isos_c: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông cân tại C',
    name: 'ABCD (Đáy là tam giác vuông cân tại C)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(1.5, 0, 3),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    rightAngles: [['B', 'C', 'D']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_right_isos_d: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác vuông cân tại D',
    name: 'ABCD (Đáy là tam giác vuông cân tại D)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(0, 0, 1.5),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    rightAngles: [['B', 'D', 'C']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_isos_b: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác cân tại B',
    name: 'ABCD (Đáy là tam giác cân tại B)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(0, 0, 2.598),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_isos_c: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác cân tại C',
    name: 'ABCD (Đáy là tam giác cân tại C)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(0, 0, 2.598),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_abc_isos_d: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Đáy là tam giác cân tại D',
    name: 'ABCD (Đáy là tam giác cân tại D)',
    vertices: {
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(-1.5, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 0),
      "D": new THREE.Vector3(0, 0, 2),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_regular: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Tứ diện đều',
    name: 'Tứ diện đều',
    vertices: {
      "A": new THREE.Vector3(0, 2.45, 0),
      "B": new THREE.Vector3(0, 0, 1.732),
      "C": new THREE.Vector3(-1.5, 0, -0.866),
      "D": new THREE.Vector3(1.5, 0, -0.866),
    },
    faces: [['A','B','C'], ['A','C','D'], ['A','D','B'], ['B','C','D']],
    edges: [['A','B'], ['A','C'], ['A','D'], ['B','C'], ['C','D'], ['D','B']],
    labels: ['A', 'B', 'C', 'D']
  },
  tetra_right: {
    categoryName: 'Tứ diện ABCD',
    subName: 'Tứ diện vuông (O.ABC)',
    name: 'Tứ diện vuông (O.ABC)',
    vertices: {
      "O": new THREE.Vector3(0, 0, 0),
      "A": new THREE.Vector3(0, 3, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(0, 0, 3),
    },
    faces: [['O','A','B'], ['O','B','C'], ['O','C','A'], ['A','B','C']],
    edges: [['O','A'], ['O','B'], ['O','C'], ['A','B'], ['B','C'], ['C','A']],
    labels: ['O', 'A', 'B', 'C']
  },
  prism_r_square: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là hình vuông',
    name: 'Lăng trụ đứng (Đáy là hình vuông)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(2, 0, 0),
      "D": new THREE.Vector3(0, 0, 2),
      "C": new THREE.Vector3(2, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(2, 3, 0),
      "D'": new THREE.Vector3(0, 3, 2),
      "C'": new THREE.Vector3(2, 3, 2),
    },
    faces: [['A', 'B', 'C', 'D'], ['A\'', 'B\'', 'C\'', 'D\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'D', 'D\'', 'C\''], ['D', 'A', 'A\'', 'D\'']],
    edges: [['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','D\''], ['D\'','A\''], ['A','A\''], ['B','B\''], ['C','C\''], ['D','D\'']],
    labels: ['A', 'B', 'C', 'D', 'A\'', 'B\'', 'C\'', 'D\'']
  },
  prism_r_rect: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là hình chữ nhật',
    name: 'Lăng trụ đứng (Đáy là hình chữ nhật)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(0, 0, 2),
      "C": new THREE.Vector3(3, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "D'": new THREE.Vector3(0, 3, 2),
      "C'": new THREE.Vector3(3, 3, 2),
    },
    faces: [['A', 'B', 'C', 'D'], ['A\'', 'B\'', 'C\'', 'D\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'D', 'D\'', 'C\''], ['D', 'A', 'A\'', 'D\'']],
    edges: [['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','D\''], ['D\'','A\''], ['A','A\''], ['B','B\''], ['C','C\''], ['D','D\'']],
    labels: ['A', 'B', 'C', 'D', 'A\'', 'B\'', 'C\'', 'D\'']
  },
  prism_r_para: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là hình bình hành',
    name: 'Lăng trụ đứng (Đáy là hình bình hành)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "D": new THREE.Vector3(1, 0, 2),
      "C": new THREE.Vector3(4, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "D'": new THREE.Vector3(1, 3, 2),
      "C'": new THREE.Vector3(4, 3, 2),
    },
    faces: [['A', 'B', 'C', 'D'], ['A\'', 'B\'', 'C\'', 'D\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'D', 'D\'', 'C\''], ['D', 'A', 'A\'', 'D\'']],
    edges: [['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','D\''], ['D\'','A\''], ['A','A\''], ['B','B\''], ['C','C\''], ['D','D\'']],
    labels: ['A', 'B', 'C', 'D', 'A\'', 'B\'', 'C\'', 'D\'']
  },
  prism_r_rhom: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là hình thoi',
    name: 'Lăng trụ đứng (Đáy là hình thoi)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(2, 0, 0),
      "D": new THREE.Vector3(1, 0, 1.732),
      "C": new THREE.Vector3(3, 0, 1.732),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(2, 3, 0),
      "D'": new THREE.Vector3(1, 3, 1.732),
      "C'": new THREE.Vector3(3, 3, 1.732),
    },
    faces: [['A', 'B', 'C', 'D'], ['A\'', 'B\'', 'C\'', 'D\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'D', 'D\'', 'C\''], ['D', 'A', 'A\'', 'D\'']],
    edges: [['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','D\''], ['D\'','A\''], ['A','A\''], ['B','B\''], ['C','C\''], ['D','D\'']],
    labels: ['A', 'B', 'C', 'D', 'A\'', 'B\'', 'C\'', 'D\'']
  },
  prism_r_trap: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là hình thang',
    name: 'Lăng trụ đứng (Đáy là hình thang)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(4, 0, 0),
      "D": new THREE.Vector3(1, 0, 2),
      "C": new THREE.Vector3(3, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(4, 3, 0),
      "D'": new THREE.Vector3(1, 3, 2),
      "C'": new THREE.Vector3(3, 3, 2),
    },
    faces: [['A', 'B', 'C', 'D'], ['A\'', 'B\'', 'C\'', 'D\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'D', 'D\'', 'C\''], ['D', 'A', 'A\'', 'D\'']],
    edges: [['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','D\''], ['D\'','A\''], ['A','A\''], ['B','B\''], ['C','C\''], ['D','D\'']],
    labels: ['A', 'B', 'C', 'D', 'A\'', 'B\'', 'C\'', 'D\'']
  },
  prism_r_t_right_a: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là tam giác vuông tại A',
    name: 'Lăng trụ đứng (Đáy là tam giác vuông tại A)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(0, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(0, 3, 2),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_r_t_right_b: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là tam giác vuông tại B',
    name: 'Lăng trụ đứng (Đáy là tam giác vuông tại B)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(3, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(3, 3, 2),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_r_t_right_c: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là tam giác vuông tại C',
    name: 'Lăng trụ đứng (Đáy là tam giác vuông tại C)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 1.5),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(1.5, 3, 1.5),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_r_t_right_isos_a: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là tam giác vuông cân tại A',
    name: 'Lăng trụ đứng (Đáy là tam giác vuông cân tại A)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(0, 0, 3),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(0, 3, 3),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    rightAngles: [['B', 'A', 'C']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_r_t_right_isos_b: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là tam giác vuông cân tại B',
    name: 'Lăng trụ đứng (Đáy là tam giác vuông cân tại B)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(3, 0, 3),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(3, 3, 3),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    rightAngles: [['A', 'B', 'C']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_r_t_right_isos_c: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là tam giác vuông cân tại C',
    name: 'Lăng trụ đứng (Đáy là tam giác vuông cân tại C)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(1.5, 0, 1.5),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(1.5, 3, 1.5),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    rightAngles: [['A', 'C', 'B']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_r_t_isos_a: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là tam giác cân tại A',
    name: 'Lăng trụ đứng (Đáy là tam giác cân tại A)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(2, 0, 2),
      "C": new THREE.Vector3(-2, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(2, 3, 2),
      "C'": new THREE.Vector3(-2, 3, 2),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_r_t_isos_b: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là tam giác cân tại B',
    name: 'Lăng trụ đứng (Đáy là tam giác cân tại B)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(3, 0, 0),
      "C": new THREE.Vector3(3, 0, 3),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(3, 3, 3),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_r_t_isos_c: {
    categoryName: 'Lăng trụ đứng',
    subName: 'Đáy là tam giác cân tại C',
    name: 'Lăng trụ đứng (Đáy là tam giác cân tại C)',
    vertices: {
      "A": new THREE.Vector3(0, 0, 0),
      "B": new THREE.Vector3(4, 0, 0),
      "C": new THREE.Vector3(2, 0, 3),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(4, 3, 0),
      "C'": new THREE.Vector3(2, 3, 3),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_o_square: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là hình vuông',
    name: 'Lăng trụ xiên (Đáy là hình vuông)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(1, 0, -1),
      "D": new THREE.Vector3(-1, 0, 1),
      "C": new THREE.Vector3(1, 0, 1),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(2, 3, 0),
      "D'": new THREE.Vector3(0, 3, 2),
      "C'": new THREE.Vector3(2, 3, 2),
    },
    faces: [['A', 'B', 'C', 'D'], ['A\'', 'B\'', 'C\'', 'D\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'D', 'D\'', 'C\''], ['D', 'A', 'A\'', 'D\'']],
    edges: [['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','D\''], ['D\'','A\''], ['A','A\''], ['B','B\''], ['C','C\''], ['D','D\'']],
    labels: ['A', 'B', 'C', 'D', 'A\'', 'B\'', 'C\'', 'D\'']
  },
  prism_o_rect: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là hình chữ nhật',
    name: 'Lăng trụ xiên (Đáy là hình chữ nhật)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(2, 0, -1),
      "D": new THREE.Vector3(-1, 0, 1),
      "C": new THREE.Vector3(2, 0, 1),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "D'": new THREE.Vector3(0, 3, 2),
      "C'": new THREE.Vector3(3, 3, 2),
    },
    faces: [['A', 'B', 'C', 'D'], ['A\'', 'B\'', 'C\'', 'D\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'D', 'D\'', 'C\''], ['D', 'A', 'A\'', 'D\'']],
    edges: [['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','D\''], ['D\'','A\''], ['A','A\''], ['B','B\''], ['C','C\''], ['D','D\'']],
    labels: ['A', 'B', 'C', 'D', 'A\'', 'B\'', 'C\'', 'D\'']
  },
  prism_o_para: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là hình bình hành',
    name: 'Lăng trụ xiên (Đáy là hình bình hành)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(2, 0, -1),
      "D": new THREE.Vector3(0, 0, 1),
      "C": new THREE.Vector3(3, 0, 1),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "D'": new THREE.Vector3(1, 3, 2),
      "C'": new THREE.Vector3(4, 3, 2),
    },
    faces: [['A', 'B', 'C', 'D'], ['A\'', 'B\'', 'C\'', 'D\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'D', 'D\'', 'C\''], ['D', 'A', 'A\'', 'D\'']],
    edges: [['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','D\''], ['D\'','A\''], ['A','A\''], ['B','B\''], ['C','C\''], ['D','D\'']],
    labels: ['A', 'B', 'C', 'D', 'A\'', 'B\'', 'C\'', 'D\'']
  },
  prism_o_rhom: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là hình thoi',
    name: 'Lăng trụ xiên (Đáy là hình thoi)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(1, 0, -1),
      "D": new THREE.Vector3(0, 0, 0.732),
      "C": new THREE.Vector3(2, 0, 0.732),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(2, 3, 0),
      "D'": new THREE.Vector3(1, 3, 1.732),
      "C'": new THREE.Vector3(3, 3, 1.732),
    },
    faces: [['A', 'B', 'C', 'D'], ['A\'', 'B\'', 'C\'', 'D\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'D', 'D\'', 'C\''], ['D', 'A', 'A\'', 'D\'']],
    edges: [['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','D\''], ['D\'','A\''], ['A','A\''], ['B','B\''], ['C','C\''], ['D','D\'']],
    labels: ['A', 'B', 'C', 'D', 'A\'', 'B\'', 'C\'', 'D\'']
  },
  prism_o_trap: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là hình thang',
    name: 'Lăng trụ xiên (Đáy là hình thang)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(3, 0, -1),
      "D": new THREE.Vector3(0, 0, 1),
      "C": new THREE.Vector3(2, 0, 1),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(4, 3, 0),
      "D'": new THREE.Vector3(1, 3, 2),
      "C'": new THREE.Vector3(3, 3, 2),
    },
    faces: [['A', 'B', 'C', 'D'], ['A\'', 'B\'', 'C\'', 'D\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'D', 'D\'', 'C\''], ['D', 'A', 'A\'', 'D\'']],
    edges: [['A','B'], ['B','C'], ['C','D'], ['D','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','D\''], ['D\'','A\''], ['A','A\''], ['B','B\''], ['C','C\''], ['D','D\'']],
    labels: ['A', 'B', 'C', 'D', 'A\'', 'B\'', 'C\'', 'D\'']
  },
  prism_o_t_right_a: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là tam giác vuông tại A',
    name: 'Lăng trụ xiên (Đáy là tam giác vuông tại A)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(2, 0, -1),
      "C": new THREE.Vector3(-1, 0, 1),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(0, 3, 2),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_o_t_right_b: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là tam giác vuông tại B',
    name: 'Lăng trụ xiên (Đáy là tam giác vuông tại B)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(2, 0, -1),
      "C": new THREE.Vector3(2, 0, 1),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(3, 3, 2),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_o_t_right_c: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là tam giác vuông tại C',
    name: 'Lăng trụ xiên (Đáy là tam giác vuông tại C)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(2, 0, -1),
      "C": new THREE.Vector3(0.5, 0, 0.5),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(1.5, 3, 1.5),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_o_t_right_isos_a: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là tam giác vuông cân tại A',
    name: 'Lăng trụ xiên (Đáy là tam giác vuông cân tại A)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(2, 0, -1),
      "C": new THREE.Vector3(-1, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(0, 3, 3),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    rightAngles: [['B', 'A', 'C']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_o_t_right_isos_b: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là tam giác vuông cân tại B',
    name: 'Lăng trụ xiên (Đáy là tam giác vuông cân tại B)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(2, 0, -1),
      "C": new THREE.Vector3(2, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(3, 3, 3),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    rightAngles: [['A', 'B', 'C']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_o_t_right_isos_c: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là tam giác vuông cân tại C',
    name: 'Lăng trụ xiên (Đáy là tam giác vuông cân tại C)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(2, 0, -1),
      "C": new THREE.Vector3(0.5, 0, 0.5),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(1.5, 3, 1.5),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    rightAngles: [['A', 'C', 'B']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_o_t_isos_a: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là tam giác cân tại A',
    name: 'Lăng trụ xiên (Đáy là tam giác cân tại A)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(1, 0, 1),
      "C": new THREE.Vector3(-3, 0, 1),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(2, 3, 2),
      "C'": new THREE.Vector3(-2, 3, 2),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_o_t_isos_b: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là tam giác cân tại B',
    name: 'Lăng trụ xiên (Đáy là tam giác cân tại B)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(2, 0, -1),
      "C": new THREE.Vector3(2, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(3, 3, 0),
      "C'": new THREE.Vector3(3, 3, 3),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  },
  prism_o_t_isos_c: {
    categoryName: 'Lăng trụ xiên',
    subName: 'Đáy là tam giác cân tại C',
    name: 'Lăng trụ xiên (Đáy là tam giác cân tại C)',
    vertices: {
      "A": new THREE.Vector3(-1, 0, -1),
      "B": new THREE.Vector3(3, 0, -1),
      "C": new THREE.Vector3(1, 0, 2),
      "A'": new THREE.Vector3(0, 3, 0),
      "B'": new THREE.Vector3(4, 3, 0),
      "C'": new THREE.Vector3(2, 3, 3),
    },
    faces: [['A', 'B', 'C'], ['A\'', 'B\'', 'C\''], ['A', 'B', 'B\'', 'A\''], ['B', 'C', 'C\'', 'B\''], ['C', 'A', 'A\'', 'C\'']],
    edges: [['A','B'], ['B','C'], ['C','A'], ['A\'','B\''], ['B\'','C\''], ['C\'','A\''], ['A','A\''], ['B','B\''], ['C','C\'']],
    labels: ['A', 'B', 'C', 'A\'', 'B\'', 'C\'']
  }
};

// Legacy aliases so old state / bookmarks do not break
PERPENDICULAR_SHAPES.parallelogramPyramid = PERPENDICULAR_SHAPES.quad_parallelogram;
PERPENDICULAR_SHAPES.quadrilateralPyramid = PERPENDICULAR_SHAPES.quad_arbitrary;
PERPENDICULAR_SHAPES.trapezoidPyramid = PERPENDICULAR_SHAPES.quad_trapezoid;
PERPENDICULAR_SHAPES.rectanglePyramid = PERPENDICULAR_SHAPES.quad_rectangle;
PERPENDICULAR_SHAPES.tetrahedron = PERPENDICULAR_SHAPES.tetra_general;
PERPENDICULAR_SHAPES.triangularPyramid = PERPENDICULAR_SHAPES.tri_general;

export const getInitialPerpConstructions = (shapeId) => {
  if (shapeId === 'tetra_regular') {
    return {
      customPoints: [
        { label: 'M', edge: ['C', 'D'], ratio: 0.5 },
        { label: 'G', edge: ['B', 'M'], ratio: 2 / 3 },
      ],
      connections: [['B', 'M'], ['A', 'G']],
      customRightAngles: [['A', 'G', 'B']],
    };
  }
  if (shapeId === 'tri_regular') {
    return {
      customPoints: [
        { label: 'M', edge: ['B', 'C'], ratio: 0.5 },
        { label: 'G', edge: ['A', 'M'], ratio: 2 / 3 },
      ],
      connections: [['A', 'M'], ['S', 'G']],
      customRightAngles: [['S', 'G', 'A']],
    };
  }
  return {
    customPoints: [],
    connections: [],
    customRightAngles: [],
  };
};
