export const CONSTRUCTION_3D_TOOL_META = {
  'move-point': {
    id: 'move-point',
    label: 'Chọn / Kéo di chuyển',
    shortDesc: 'Xoay, phóng to/thu nhỏ mô hình 3D hoặc kéo điểm khi bật Sửa điểm',
  },
  point: {
    id: 'point',
    label: 'Chấm điểm trên đường',
    shortDesc: 'Bấm trực tiếp lên cạnh hoặc đường thẳng để đặt điểm (bắt dính Giao điểm, Trung điểm, 1/3, 2/3, 1/4, 3/4)',
  },
  'point-on-object': {
    id: 'point-on-object',
    label: 'Điểm thuộc đối tượng',
    shortDesc: 'Bấm lên cạnh hoặc đường thẳng để gắn điểm (có bắt dính Giao điểm, Trung điểm, 1/3, 2/3, 1/4, 3/4)',
  },
  'point-on-line': {
    id: 'point-on-line',
    label: 'Điểm thuộc đường',
    shortDesc: 'Rê cạnh để bắt dính Trung điểm, 1/3, 2/3 (có Trung điểm sẽ mở thêm 1/4, 3/4) hoặc nhập tỉ lệ tùy ý',
  },
  midpoint: {
    id: 'midpoint',
    label: 'Trung điểm hoặc tâm',
    shortDesc: 'Bấm 1 cạnh hoặc 2 điểm bất kỳ để tạo ngay Trung điểm (mở khóa gợi ý 1/4 & 3/4)',
  },
  projection: {
    id: 'projection',
    label: 'Hình chiếu vuông góc',
    shortDesc: 'Chọn điểm P (1/3), rồi chọn 2 điểm A, B (2/3, 3/3) xác định đường thẳng chiếu',
  },
  intersection: {
    id: 'intersection',
    label: 'Giao điểm của 2 đối tượng',
    shortDesc: 'Chọn 2 điểm (A, B) cho đường thứ nhất và 2 điểm (C, D) cho đường thứ hai để tìm giao điểm',
  },
  'parallelogram-4th': {
    id: 'parallelogram-4th',
    label: 'Điểm t4 của hbh',
    shortDesc: 'Chọn 3 đỉnh A, B, C để dựng đỉnh D thứ 4 sao cho ABCD là hình bình hành',
  },
  'segment-2pt': {
    id: 'segment-2pt',
    label: 'Đoạn thẳng',
    shortDesc: 'Chọn 2 điểm (hoặc điểm gợi ý trên cạnh) để nối đoạn thẳng',
  },
  'line-2pt': {
    id: 'line-2pt',
    label: 'Đường thẳng',
    shortDesc: 'Chọn 2 điểm để dựng đường thẳng kéo dài qua hai phía',
  },
  'ray-2pt': {
    id: 'ray-2pt',
    label: 'Tia',
    shortDesc: 'Chọn điểm gốc và điểm định hướng để dựng tia',
  },
  'vector-2pt': {
    id: 'vector-2pt',
    label: 'Véc tơ qua 2 điểm',
    shortDesc: 'Chọn điểm đầu A và điểm cuối B để dựng véc tơ AB có mũi tên',
  },
  'perp-line': {
    id: 'perp-line',
    label: 'Đường vuông góc',
    shortDesc: 'Chọn điểm P (1/3), rồi chọn 2 điểm A, B (2/3, 3/3) của đường thẳng đích',
  },
  'perp-segment': {
    id: 'perp-segment',
    label: 'Đoạn vuông góc',
    shortDesc: 'Chọn điểm P (1/3), rồi chọn 2 điểm A, B (2/3, 3/3) của đoạn thẳng đích',
  },
  'perp-plane': {
    id: 'perp-plane',
    label: 'Đoạn vuông góc xuống mặt phẳng',
    shortDesc:
      'Chọn điểm P (1/4), rồi chọn 3 điểm A, B, C (2/4, 3/4, 4/4) của mặt phẳng đích để hạ PH ⊥ (ABC)',
  },
  'parallel-line': {
    id: 'parallel-line',
    label: 'Đường song song',
    shortDesc: 'Chọn điểm P (1/3), rồi chọn 2 điểm A, B (2/3, 3/3) của đường thẳng gốc',
  },
  'angle-bisector': {
    id: 'angle-bisector',
    label: 'Đường phân giác',
    shortDesc: 'Chọn 3 điểm A, đỉnh B, C để dựng tia phân giác của góc ABC',
  },
  'angle-bisector-segment': {
    id: 'angle-bisector-segment',
    label: 'Đoạn phân giác',
    shortDesc: 'Chọn 3 điểm A, đỉnh B, C để dựng đoạn phân giác BD (D ∈ AC)',
  },
  'plane-select': {
    id: 'plane-select',
    label: 'Chọn mặt phẳng',
    shortDesc:
      'Chọn 3 điểm bất kỳ để tô đậm mặt phẳng (tự mở rộng đa giác nếu chọn thêm điểm đồng phẳng; chọn điểm không đồng phẳng để chuyển sang mặt phẳng tiếp theo)',
  },
  'polygon-free': {
    id: 'polygon-free',
    label: 'Đa giác / Tam giác',
    shortDesc: 'Bấm các đỉnh đa giác (chạm lại đỉnh đầu để khép kín mặt phẳng tô màu)',
  },
  'circle-center-pt': {
    id: 'circle-center-pt',
    label: 'Đường tròn',
    shortDesc: 'Chọn tâm O, điểm A trên đường tròn và điểm B định hướng mặt phẳng (OAB)',
  },
  circumcircle: {
    id: 'circumcircle',
    label: 'Đường tròn qua 3 điểm',
    shortDesc: 'Chọn 3 đỉnh A, B, C để dựng đường tròn ngoại tiếp tam giác ABC trong không gian',
  },
  'angle-mark': {
    id: 'angle-mark',
    label: 'Góc đơn',
    shortDesc: 'Chọn 3 điểm A, đỉnh B, C để đánh dấu 1 cung góc α tại B',
  },
  'angle-double': {
    id: 'angle-double',
    label: 'Góc đôi',
    shortDesc: 'Chọn 3 điểm A, đỉnh B, C để đánh dấu góc 2 cung',
  },
  'equal-angle-mark': {
    id: 'equal-angle-mark',
    label: 'Góc đơn gạch',
    shortDesc: 'Chọn 3 điểm A, đỉnh B, C để đánh dấu góc bằng nhau (1 gạch)',
  },
  'angle-double-tick': {
    id: 'angle-double-tick',
    label: 'Góc đôi gạch',
    shortDesc: 'Chọn 3 điểm A, đỉnh B, C để đánh dấu góc bằng nhau (2 gạch)',
  },
  'right-angle-mark': {
    id: 'right-angle-mark',
    label: 'Góc vuông',
    shortDesc: 'Chọn 3 điểm A, đỉnh B, C để gắn ký hiệu góc vuông tại B',
  },
  'fixed-angle': {
    id: 'fixed-angle',
    label: 'Góc với độ lớn cho trước',
    shortDesc: 'Chọn điểm cạnh A và đỉnh B, sau đó nhập số đo góc (độ)',
  },
  'reflect-axis': {
    id: 'reflect-axis',
    label: 'Đối xứng qua đường thẳng',
    shortDesc: 'Chọn điểm P (1/3), rồi chọn 2 điểm A, B (2/3, 3/3) xác định trục đối xứng',
  },
  'reflect-center': {
    id: 'reflect-center',
    label: 'Đối xứng qua điểm',
    shortDesc: 'Chọn điểm P cần lấy đối xứng và tâm đối xứng O',
  },
  'reflect-circle': {
    id: 'reflect-circle',
    label: 'Đối xứng điểm qua đường tròn',
    shortDesc: 'Chọn điểm P, tâm đường tròn O và 1 điểm R trên đường tròn để dựng ảnh nghịch đảo',
  },
  'rotate-pt': {
    id: 'rotate-pt',
    label: 'Quay đối tượng quanh 1 điểm theo 1 góc cho trước',
    shortDesc: 'Chọn điểm P cần quay và tâm quay O, sau đó nhập góc quay (độ)',
  },
  'translate-vec': {
    id: 'translate-vec',
    label: 'Phép tịnh tiến',
    shortDesc: 'Chọn điểm gốc P (1/3), điểm đầu A (2/3) và điểm cuối B (3/3) của véc tơ tịnh tiến',
  },
  'homothety-pt': {
    id: 'homothety-pt',
    label: 'Phép vị tự',
    shortDesc: 'Chọn điểm P và tâm vị tự O, sau đó nhập tỉ số vị tự k (vd: 2, 1/2, -0.5)',
  },
  'text-with-number': {
    id: 'text-with-number',
    label: 'Chèn chữ',
    shortDesc: 'Chọn điểm hoặc cạnh để gắn nhãn ghi chú lên hình 3D',
  },
};

export const CHALKFLOW_3D_GROUPS = [
  {
    id: 'grp_select',
    label: 'Con trỏ',
    tools: ['move-point'],
  },
  {
    id: 'grp_point',
    label: 'Điểm & Giao điểm',
    tools: [
      'point',
      'point-on-object',
      'point-on-line',
      'midpoint',
      'projection',
      'intersection',
      'parallelogram-4th',
    ],
  },
  {
    id: 'grp_line',
    label: 'Đoạn & Đường thẳng',
    tools: ['segment-2pt', 'line-2pt', 'ray-2pt'],
  },
  {
    id: 'grp_rel_line',
    label: 'Vuông góc · Song song · Phân giác',
    tools: [
      'perp-line',
      'perp-segment',
      'perp-plane',
      'parallel-line',
      'angle-bisector',
      'angle-bisector-segment',
    ],
  },
  {
    id: 'grp_polygon',
    label: 'Chọn mặt phẳng',
    tools: ['plane-select'],
  },
  {
    id: 'grp_angle',
    label: 'Khai báo Góc',
    tools: [
      'angle-mark',
      'angle-double',
      'equal-angle-mark',
      'angle-double-tick',
      'right-angle-mark',
      'fixed-angle',
    ],
  },
  {
    id: 'grp_transform',
    label: 'Phép biến hình',
    tools: [
      'reflect-axis',
      'reflect-center',
      'reflect-circle',
      'rotate-pt',
      'translate-vec',
      'homothety-pt',
    ],
  },
];
