const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const OXYZ_NORMALS = [
  [1, 2, 2, 3],
  [2, -2, 1, 3],
  [2, 3, 6, 7],
  [1, -4, 8, 9],
];

function makeG12Question({
  id,
  topicId,
  id6,
  chapterNum,
  subjectCode = 'D',
  stage,
  titlePrompt,
  templateStage1,
  slotsStage1,
  wordBank1 = [],
  templateStage2,
  slotsStage2,
  shortAnswers,
  keypadMode = 'standard',
  hints,
  solutionText,
  errorTags = ['nham_cong_thuc'],
}) {
  const s = Math.min(3, Math.max(1, Number(stage) || 1));
  const common = {
    id,
    status: 'published',
    topic_id: topicId,
    stage: s,
    metadata: {
      id6,
      grade: 12,
      subject_code: subjectCode,
      chapter_num: chapterNum,
      difficulty: s === 1 ? 'nhan_biet' : s === 2 ? 'thong_hieu' : 'van_dung',
      content_focus: s === 3 ? 'van_dung_nhanh' : 'ly_thuyet',
      generator_id: id.split('_').slice(0, 3).join('_'),
      xp_reward: s === 1 ? 10 : s === 2 ? 15 : 20,
      error_tags: errorTags,
    },
    socratic_hints: hints,
    solution: { text: solutionText, assets: [] },
    feedback: {
      correct_message: 'Xuất sắc! Chuẩn xác kiến thức trọng tâm lớp 12.',
      diagnostic_explanation: 'Rà lại dấu hoặc công thức gốc một lần nữa nhé.',
    },
  };

  if (s === 1) {
    return {
      ...common,
      type: 'drag_drop_slots',
      prompt: { text: `${titlePrompt} *(Bậc Tân binh)*`, assets: [] },
      interaction_data: {
        mode: wordBank1.length > 0 ? 'hybrid' : 'type_input',
        renderer: 'mathlive',
        template: templateStage1,
        word_bank: wordBank1,
        keypad_mode: keypadMode,
        slots: slotsStage1,
      },
    };
  }

  if (s === 2) {
    return {
      ...common,
      type: 'drag_drop_slots',
      prompt: { text: `${titlePrompt} *(Bậc Chiến binh)*`, assets: [] },
      interaction_data: {
        mode: 'type_input',
        renderer: 'mathlive',
        template: templateStage2,
        word_bank: [],
        keypad_mode: keypadMode,
        slots: slotsStage2,
      },
    };
  }

  return {
    ...common,
    type: 'short_answer',
    prompt: { text: `${titlePrompt} *(Bậc Tinh anh)*`, assets: [] },
    interaction_data: {
      accepted_answers: shortAnswers,
      tolerance: 0.001,
      keypad_mode: keypadMode,
    },
  };
}

export const GRADE_12_GENERATORS = [
  {
    id: 'g12_oxyz_vector',
    grade: 12,
    topicId: 'g12-b8',
    title: 'Biểu thức tọa độ Oxyz (Độ dài |2u - v|)',
    generate(stage = 1) {
      // Sinh u, v sao cho 2u - v tạo thành bộ đẹp
      const [rx, ry, rz, norm] = pick(OXYZ_NORMALS);
      const vx = randInt(-2, 3);
      const vy = randInt(-2, 3);
      const vz = randInt(-2, 3);
      // 2u = r + v -> chọn r + v chẵn nếu cần, hoặc tính u + v cho đơn giản: |u + v|
      const ux = randInt(-3, 4);
      const uy = randInt(-3, 4);
      const uz = randInt(-3, 4);
      const sx = rx - ux;
      const sy = ry - uy;
      const sz = rz - uz;
      const uid = `g12_oxyz_${Date.now()}_${randInt(10, 99)}`;

      return makeG12Question({
        id: uid,
        topicId: 'g12-b8',
        id6: stage === 1 ? '2H2N3-1' : stage === 2 ? '2H2H3-1' : '2H2V3-1',
        chapterNum: 2,
        subjectCode: 'H',
        stage,
        titlePrompt: `Trong không gian $Oxyz$, cho $\\vec{u} = (${ux};\\; ${uy};\\; ${uz})$ và $\\vec{v} = (${sx};\\; ${sy};\\; ${sz})$. Tính độ dài $|\\vec{u} + \\vec{v}|$.`,
        templateStage1: `\\vec{u}+\\vec{v} = (${rx};\\; ${ry};\\; \\placeholder[s1]{}) \\Rightarrow |\\vec{u}+\\vec{v}| = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(rz)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(norm)], tolerance: 0 },
        ],
        wordBank1: [String(rz), String(norm), String(vx), String(vy), String(vz)].slice(0, 4),
        templateStage2: `|\\vec{u}+\\vec{v}| = \\sqrt{(\\placeholder[s1]{})^2 + (\\placeholder[s2]{})^2 + (\\placeholder[s3]{})^2} = \\placeholder[s4]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(rx)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(ry)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(rz)], tolerance: 0 },
          { slot_id: 's4', input_mode: 'type_input', accepted_answers: [String(norm)], tolerance: 0 },
        ],
        shortAnswers: [String(norm)],
        hints: [
          'Cộng từng tọa độ tương ứng để tìm $\\vec{u} + \\vec{v}$.',
          `Ta có $\\vec{u} + \\vec{v} = (${rx};\\; ${ry};\\; ${rz})$.`,
          `Tính $\\sqrt{(${rx})^2 + (${ry})^2 + (${rz})^2} = ${norm}$.`,
        ],
        solutionText: `$\\vec{u} + \\vec{v} = (${rx};\\; ${ry};\\; ${rz}) \\Rightarrow |\\vec{u} + \\vec{v}| = \\sqrt{${rx * rx} + ${ry * ry} + ${rz * rz}} = ${norm}$.`,
      });
    },
  },
  {
    id: 'g12_plane_distance',
    grade: 12,
    topicId: 'g12-b14',
    title: 'Khoảng cách từ điểm đến mặt phẳng Oxyz',
    generate(stage = 1) {
      const [A, B, C, norm] = pick(OXYZ_NORMALS);
      const x0 = randInt(1, 3);
      const y0 = randInt(-2, 2);
      const z0 = randInt(0, 3);
      const k = randInt(1, 4);
      const D = k * norm - (A * x0 + B * y0 + C * z0);
      const numVal = Math.abs(A * x0 + B * y0 + C * z0 + D);
      const eq = `${A}x ${B >= 0 ? `+ ${B}y` : `- ${-B}y`} ${C >= 0 ? `+ ${C}z` : `- ${-C}z`} ${D >= 0 ? `+ ${D}` : `- ${-D}`} = 0`;
      const uid = `g12_dist_${Date.now()}_${randInt(10, 99)}`;

      return makeG12Question({
        id: uid,
        topicId: 'g12-b14',
        id6: stage === 1 ? '2H5N1-2' : stage === 2 ? '2H5H1-2' : '2H5V1-2',
        chapterNum: 5,
        subjectCode: 'H',
        stage,
        titlePrompt: `Tính khoảng cách từ điểm $M(${x0};\\; ${y0};\\; ${z0})$ đến mặt phẳng $(P): ${eq}$.`,
        templateStage1: `d(M, (P)) = \\frac{${numVal}}{\\sqrt{${A}^2 + (${B})^2 + (\\placeholder[s1]{})^2}} = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(C)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(k)], tolerance: 0 },
        ],
        wordBank1: [String(C), String(norm), String(k)],
        templateStage2: `d(M, (P)) = \\frac{\\placeholder[s1]{}}{\\placeholder[s2]{}} = \\placeholder[s3]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(numVal)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(norm)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(k)], tolerance: 0 },
        ],
        shortAnswers: [String(k)],
        hints: [
          'Công thức: $d(M,(P)) = \\frac{|Ax_0 + By_0 + Cz_0 + D|}{\\sqrt{A^2 + B^2 + C^2}}$.',
          `Thay tọa độ $M$ lên tử được $|${A * x0 + B * y0 + C * z0 + D}| = ${numVal}$.`,
          `Mẫu số $\\sqrt{${A * A + B * B + C * C}} = ${norm} \\Rightarrow d = \\frac{${numVal}}{${norm}} = ${k}$.`,
        ],
        solutionText: `$d(M, (P)) = \\frac{|${A}\\cdot(${x0}) + (${B})\\cdot(${y0}) + (${C})\\cdot(${z0}) + (${D})|}{\\sqrt{${A}^2 + (${B})^2 + (${C})^2}} = \\frac{${numVal}}{${norm}} = ${k}$.`,
        errorTags: ['nham_he_so_goc', 'loi_tinh_toan'],
      });
    },
  },
  {
    id: 'g12_sphere_equation',
    grade: 12,
    topicId: 'g12-b17',
    title: 'Tâm và Bán kính mặt cầu Oxyz',
    generate(stage = 1) {
      const a = randInt(-3, 3);
      const b = randInt(-3, 3);
      const c = randInt(-3, 3);
      const r = randInt(2, 6);
      const d = a * a + b * b + c * c - r * r;
      const eq = `x^2 + y^2 + z^2 ${-2 * a >= 0 ? `+ ${-2 * a}x` : `- ${2 * a}x`} ${-2 * b >= 0 ? `+ ${-2 * b}y` : `- ${2 * b}y`} ${-2 * c >= 0 ? `+ ${-2 * c}z` : `- ${2 * c}z`} ${d >= 0 ? `+ ${d}` : `- ${-d}`} = 0`;
      const uid = `g12_sph_${Date.now()}_${randInt(10, 99)}`;

      return makeG12Question({
        id: uid,
        topicId: 'g12-b17',
        id6: stage === 1 ? '2H5N4-1' : stage === 2 ? '2H5H4-1' : '2H5V4-1',
        chapterNum: 5,
        subjectCode: 'H',
        stage,
        titlePrompt:
          stage === 3
            ? `Tính bán kính $R$ của mặt cầu $(S): ${eq}$.`
            : `Tìm tâm $I(a;\\; b;\\; c)$ và bán kính $R$ của mặt cầu $(S): ${eq}$.`,
        templateStage1: `I = (${a};\\; ${b};\\; \\placeholder[s1]{}),\\; R = \\sqrt{${a * a + b * b + c * c} - (${d})} = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(c)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(r)], tolerance: 0 },
        ],
        wordBank1: [String(c), String(-c), String(r)],
        templateStage2: `I = (\\placeholder[s1]{};\\; \\placeholder[s2]{};\\; \\placeholder[s3]{}),\\; R = \\placeholder[s4]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(a)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(b)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(c)], tolerance: 0 },
          { slot_id: 's4', input_mode: 'type_input', accepted_answers: [String(r)], tolerance: 0 },
        ],
        shortAnswers: [String(r)],
        hints: [
          'Chia hệ số của $x, y, z$ cho $-2$ để lấy tọa độ tâm $I(a; b; c)$.',
          'Công thức bán kính: $R = \\sqrt{a^2 + b^2 + c^2 - d}$.',
          `Tâm $I(${a}; ${b}; ${c})$, $R = \\sqrt{${r * r}} = ${r}$.`,
        ],
        solutionText: `Tâm $I(${a};\\; ${b};\\; ${c})$ và $R = \\sqrt{(${a})^2 + (${b})^2 + (${c})^2 - (${d})} = ${r}$.`,
        errorTags: ['sai_dau', 'nham_cong_thuc'],
      });
    },
  },
  {
    id: 'g12_integral_basic',
    grade: 12,
    topicId: 'g12-b12',
    title: 'Tích phân đa thức F(b) - F(a)',
    generate(stage = 1) {
      const n = pick([1, 2, 3]);
      const k = randInt(1, 3);
      const coeff = k * (n + 1); // đảm bảo nguyên hàm có hệ số nguyên k*x^(n+1)
      const a = randInt(0, 1);
      const b = a + randInt(1, 2);
      const Fb = k * Math.pow(b, n + 1);
      const Fa = k * Math.pow(a, n + 1);
      const ans = Fb - Fa;
      const uid = `g12_int_${Date.now()}_${randInt(10, 99)}`;

      return makeG12Question({
        id: uid,
        topicId: 'g12-b12',
        id6: stage === 1 ? '2D4N2-1' : stage === 2 ? '2D4H2-1' : '2D4V2-1',
        chapterNum: 4,
        stage,
        titlePrompt: `Tính tích phân $I = \\int_{${a}}^{${b}} ${coeff}x^{${n}}\\,dx$.`,
        templateStage1: `I = \\left. ${k}x^{${n + 1}} \\right|_{${a}}^{${b}} = ${Fb} - \\placeholder[s1]{} = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(Fa)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(ans)], tolerance: 0 },
        ],
        wordBank1: [String(Fa), String(Fb), String(ans)],
        templateStage2: `I = \\left. \\placeholder[s1]{}x^{\\placeholder[s2]{}} \\right|_{${a}}^{${b}} = \\placeholder[s3]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(k)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(n + 1)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(ans)], tolerance: 0 },
        ],
        shortAnswers: [String(ans)],
        hints: [
          'Nguyên hàm của $x^n$ là $\\frac{x^{n+1}}{n+1}$.',
          `Một nguyên hàm của $${coeff}x^{${n}}$ là $F(x) = ${k}x^{${n + 1}}$.`,
          `Tính $F(${b}) - F(${a}) = ${Fb} - ${Fa} = ${ans}$.`,
        ],
        solutionText: `$I = \\left. ${k}x^{${n + 1}} \\right|_{${a}}^{${b}} = ${Fb} - ${Fa} = ${ans}$.`,
        errorTags: ['sai_can_tich_phan'],
      });
    },
  },
  {
    id: 'g12_bayes_conditional',
    grade: 12,
    topicId: 'g12-b18',
    title: 'Xác suất có điều kiện P(A|B)',
    generate(stage = 1) {
      const pairs = [
        { pAB: 0.15, pB: 0.5, ans: 0.3 },
        { pAB: 0.24, pB: 0.6, ans: 0.4 },
        { pAB: 0.18, pB: 0.3, ans: 0.6 },
        { pAB: 0.2, pB: 0.4, ans: 0.5 },
        { pAB: 0.28, pB: 0.4, ans: 0.7 },
      ];
      const item = pick(pairs);
      const ansDot = String(item.ans);
      const ansComma = ansDot.replace('.', ',');
      const pABComma = String(item.pAB).replace('.', ',');
      const pBComma = String(item.pB).replace('.', ',');
      const uid = `g12_cond_${Date.now()}_${randInt(10, 99)}`;

      return makeG12Question({
        id: uid,
        topicId: 'g12-b18',
        id6: stage === 1 ? '2D6N1-1' : stage === 2 ? '2D6H1-1' : '2D6V1-1',
        chapterNum: 6,
        stage,
        titlePrompt: `Cho hai biến cố $A, B$ với $P(B) = ${pBComma}$ và $P(A \\cap B) = ${pABComma}$. Tính xác suất có điều kiện $P(A|B)$.`,
        templateStage1: `P(A|B) = \\frac{${item.pAB}}{\\placeholder[s1]{}} = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(item.pB), pBComma], tolerance: 0.001 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [ansDot, ansComma], tolerance: 0.001 },
        ],
        wordBank1: [pBComma, pABComma, ansComma],
        templateStage2: `P(A|B) = \\frac{\\placeholder[s1]{}}{\\placeholder[s2]{}} = \\placeholder[s3]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(item.pAB), pABComma], tolerance: 0.001 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(item.pB), pBComma], tolerance: 0.001 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [ansDot, ansComma], tolerance: 0.001 },
        ],
        shortAnswers: [ansDot, ansComma],
        hints: [
          'Công thức xác suất có điều kiện: $P(A|B) = \\frac{P(A \\cap B)}{P(B)}$.',
          'Biến cố điều kiện $B$ luôn nằm ở mẫu số.',
          `Tính $\\frac{${item.pAB}}{${item.pB}} = ${ansComma}$.`,
        ],
        solutionText: `$P(A|B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{${pABComma}}{${pBComma}} = ${ansComma}$.`,
        errorTags: ['nham_xac_suat_co_dk'],
      });
    },
  },
];
