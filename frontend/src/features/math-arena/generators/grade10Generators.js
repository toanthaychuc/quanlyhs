const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const PYTHAGOREAN_PAIRS = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
  [9, 12, 15],
];

function buildFadedQuestion({
  id,
  topicId,
  id6,
  stage,
  titlePrompt,
  templateStage1,
  slotsStage1,
  wordBank1,
  templateStage2,
  slotsStage2,
  wordBank2,
  shortAnswers,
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
      grade: 10,
      subject_code: 'H',
      chapter_num: 4,
      difficulty: s === 1 ? 'nhan_biet' : s === 2 ? 'thong_hieu' : 'van_dung',
      content_focus: s === 3 ? 'van_dung_nhanh' : 'ly_thuyet',
      generator_id: id.split('_').slice(0, 3).join('_'),
      xp_reward: s === 1 ? 10 : s === 2 ? 15 : 20,
      error_tags: errorTags,
    },
    socratic_hints: hints,
    solution: { text: solutionText, assets: [] },
    feedback: {
      correct_message: 'Công thức chuẩn xác! Phản xạ quá nhanh.',
      diagnostic_explanation: 'Kiểm tra lại dấu trừ khi lấy tọa độ sau trừ trước hoặc cộng bình phương.',
    },
  };

  if (s === 1) {
    return {
      ...common,
      type: 'drag_drop_slots',
      prompt: { text: `${titlePrompt} *(Bậc Tân binh: Điền các ô khuyết trọng yếu)*`, assets: [] },
      interaction_data: {
        mode: 'hybrid',
        renderer: 'mathlive',
        template: templateStage1,
        word_bank: wordBank1,
        keypad_mode: 'standard',
        slots: slotsStage1,
      },
    };
  }

  if (s === 2) {
    return {
      ...common,
      type: 'drag_drop_slots',
      prompt: { text: `${titlePrompt} *(Bậc Chiến binh: Tự lắp toàn bộ khung công thức)*`, assets: [] },
      interaction_data: {
        mode: 'type_input',
        renderer: 'mathlive',
        template: templateStage2,
        word_bank: wordBank2,
        keypad_mode: 'standard',
        slots: slotsStage2,
      },
    };
  }

  return {
    ...common,
    type: 'short_answer',
    prompt: { text: `${titlePrompt} *(Bậc Tinh anh: Tự tính đáp số)*`, assets: [] },
    interaction_data: {
      accepted_answers: shortAnswers,
      tolerance: 0,
      keypad_mode: 'standard',
    },
  };
}

export const GRADE_10_GENERATORS = [
  {
    id: 'g10_vector_coords',
    grade: 10,
    topicId: 'g10-b10',
    title: 'Tọa độ vectơ AB trong Oxy',
    generate(stage = 1) {
      const ax = randInt(-5, 5);
      const ay = randInt(-5, 5);
      const bx = randInt(-5, 5);
      const by = randInt(-5, 5);
      const dx = bx - ax;
      const dy = by - ay;
      const uid = `g10_vec_${Date.now()}_${randInt(10, 99)}`;
      if (stage === 3) {
        // Bậc Tinh anh hỏi tổng hoành + tung độ để nhập 1 số duy nhất
        const sum = dx + dy;
        return buildFadedQuestion({
          id: uid,
          topicId: 'g10-b10',
          id6: '0H4V4-1',
          stage: 3,
          titlePrompt: `Trong mặt phẳng $Oxy$, cho $A(${ax};\\; ${ay})$ và $B(${bx};\\; ${by})$. Gọi $\\overrightarrow{AB} = (a;\\; b)$. Tính $a + b$.`,
          shortAnswers: [String(sum)],
          hints: [
            'Tính $\\overrightarrow{AB} = (x_B - x_A;\\; y_B - y_A)$.',
            `Ta có $a = ${bx} - (${ax}) = ${dx}$ và $b = ${by} - (${ay}) = ${dy}$.`,
            `Cộng $a + b = ${dx} + (${dy})$.`,
          ],
          solutionText: `$\\overrightarrow{AB} = (${bx} - (${ax});\\; ${by} - (${ay})) = (${dx};\\; ${dy})$. Vậy $a + b = ${sum}$.`,
          errorTags: ['sai_dau'],
        });
      }

      return buildFadedQuestion({
        id: uid,
        topicId: 'g10-b10',
        id6: stage === 1 ? '0H4N4-1' : '0H4H4-1',
        stage,
        titlePrompt: `Trong mặt phẳng $Oxy$, xác định tọa độ vectơ $\\overrightarrow{AB}$ biết $A(${ax};\\; ${ay})$ và $B(${bx};\\; ${by})$.`,
        templateStage1: `\\overrightarrow{AB} = (${bx} - (${ax});\\; ${by} - \\placeholder[s1]{}) = (\\placeholder[s2]{};\\; \\placeholder[s3]{})`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(ay)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(dx)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(dy)], tolerance: 0 },
        ],
        wordBank1: [String(ay), String(-ay), String(dx), String(dy)],
        templateStage2: `\\overrightarrow{AB} = (\\placeholder[s1]{} - (${ax});\\; \\placeholder[s2]{} - (${ay})) = (\\placeholder[s3]{};\\; \\placeholder[s4]{})`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(bx)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(by)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(dx)], tolerance: 0 },
          { slot_id: 's4', input_mode: 'type_input', accepted_answers: [String(dy)], tolerance: 0 },
        ],
        wordBank2: [],
        shortAnswers: [String(dx)],
        hints: [
          'Công thức: $\\overrightarrow{AB} = (x_B - x_A;\\; y_B - y_A)$.',
          'Nhớ lấy tọa độ điểm cuối $B$ trừ điểm đầu $A$.',
          `Hoành độ: ${bx} - (${ax}) = ${dx}; tung độ: ${by} - (${ay}) = ${dy}.`,
        ],
        solutionText: `$\\overrightarrow{AB} = (${bx} - (${ax});\\; ${by} - (${ay})) = (${dx};\\; ${dy})$.`,
        errorTags: ['sai_dau'],
      });
    },
  },
  {
    id: 'g10_vector_length',
    grade: 10,
    topicId: 'g10-b10',
    title: 'Độ dài vectơ (Bộ ba Pitago)',
    generate(stage = 1) {
      const [a0, b0, c] = pick(PYTHAGOREAN_PAIRS);
      const sx = pick([1, -1]);
      const sy = pick([1, -1]);
      const x = a0 * sx;
      const y = b0 * sy;
      const uid = `g10_len_${Date.now()}_${randInt(10, 99)}`;

      return buildFadedQuestion({
        id: uid,
        topicId: 'g10-b10',
        id6: stage === 1 ? '0H4N4-2' : stage === 2 ? '0H4H4-2' : '0H4V4-2',
        stage,
        titlePrompt: `Tính độ dài vectơ $\\vec{u} = (${x};\\; ${y})$ trong mặt phẳng $Oxy$.`,
        templateStage1: `|\\vec{u}| = \\sqrt{(${x})^2 + (\\placeholder[s1]{})^2} = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(y)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(c)], tolerance: 0 },
        ],
        wordBank1: [String(y), String(-y), String(c), String(c * c)],
        templateStage2: `|\\vec{u}| = \\sqrt{(\\placeholder[s1]{})^2 + (\\placeholder[s2]{})^2} = \\placeholder[s3]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(x)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(y)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(c)], tolerance: 0 },
        ],
        wordBank2: [],
        shortAnswers: [String(c)],
        hints: [
          'Công thức: $|\\vec{u}| = \\sqrt{x^2 + y^2}$.',
          `Thay $x = ${x}, y = ${y}$: bình phương số âm luôn dương.`,
          `Ta có $\\sqrt{${x * x} + ${y * y}} = \\sqrt{${c * c}} = ${c}$.`,
        ],
        solutionText: `$|\\vec{u}| = \\sqrt{(${x})^2 + (${y})^2} = \\sqrt{${x * x} + ${y * y}} = ${c}$.`,
        errorTags: ['loi_tinh_toan'],
      });
    },
  },
  {
    id: 'g10_dot_product',
    grade: 10,
    topicId: 'g10-b11',
    title: 'Tích vô hướng hai vectơ',
    generate(stage = 1) {
      const x1 = randInt(-4, 5);
      const y1 = randInt(-4, 5);
      const x2 = randInt(-4, 5);
      const y2 = randInt(-4, 5);
      const ans = x1 * x2 + y1 * y2;
      const uid = `g10_dot_${Date.now()}_${randInt(10, 99)}`;

      return buildFadedQuestion({
        id: uid,
        topicId: 'g10-b11',
        id6: stage === 1 ? '0H4N5-1' : stage === 2 ? '0H4H5-1' : '0H4V5-1',
        stage,
        titlePrompt: `Tính tích vô hướng $\\vec{u} \\cdot \\vec{v}$ biết $\\vec{u} = (${x1};\\; ${y1})$ và $\\vec{v} = (${x2};\\; ${y2})$.`,
        templateStage1: `\\vec{u}\\cdot\\vec{v} = (${x1})\\cdot(${x2}) + (${y1})\\cdot(\\placeholder[s1]{}) = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(y2)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(ans)], tolerance: 0 },
        ],
        wordBank1: [String(y2), String(x2), String(ans)],
        templateStage2: `\\vec{u}\\cdot\\vec{v} = \\placeholder[s1]{}\\cdot(${x2}) + \\placeholder[s2]{}\\cdot(${y2}) = \\placeholder[s3]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(x1)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(y1)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(ans)], tolerance: 0 },
        ],
        wordBank2: [],
        shortAnswers: [String(ans)],
        hints: [
          'Công thức: $\\vec{u} \\cdot \\vec{v} = x_1 x_2 + y_1 y_2$.',
          'Nhân hoành với hoành, tung với tung rồi cộng lại.',
          `Tính: $(${x1})(${x2}) + (${y1})(${y2}) = ${x1 * x2} + (${y1 * y2})$.`,
        ],
        solutionText: `$\\vec{u} \\cdot \\vec{v} = (${x1})\\cdot(${x2}) + (${y1})\\cdot(${y2}) = ${ans}$.`,
        errorTags: ['sai_dau', 'loi_tinh_toan'],
      });
    },
  },
  {
    id: 'g10_midpoint_centroid',
    grade: 10,
    topicId: 'g10-b10',
    title: 'Trung điểm đoạn thẳng Oxy',
    generate(stage = 1) {
      const mx = randInt(-4, 6);
      const my = randInt(-4, 6);
      const dx = randInt(1, 5);
      const dy = randInt(1, 5);
      const ax = mx - dx;
      const ay = my - dy;
      const bx = mx + dx;
      const by = my + dy;
      const uid = `g10_mid_${Date.now()}_${randInt(10, 99)}`;

      return buildFadedQuestion({
        id: uid,
        topicId: 'g10-b10',
        id6: stage === 1 ? '0H4N4-3' : stage === 2 ? '0H4H4-3' : '0H4V4-3',
        stage,
        titlePrompt:
          stage === 3
            ? `Cho $A(${ax};\\; ${ay})$ và $B(${bx};\\; ${by})$. Gọi $I(x_I;\\; y_I)$ là trung điểm $AB$. Tính $x_I + y_I$.`
            : `Tìm tọa độ trung điểm $I$ của đoạn $AB$ với $A(${ax};\\; ${ay})$ và $B(${bx};\\; ${by})$.`,
        templateStage1: `I = \\left(\\frac{${ax} + ${bx}}{\\placeholder[s1]{}};\\; \\frac{${ay} + ${by}}{2}\\right) = (\\placeholder[s2]{};\\; \\placeholder[s3]{})`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: ['2'], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(mx)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(my)], tolerance: 0 },
        ],
        wordBank1: ['2', '3', String(mx), String(my)],
        templateStage2: `I = \\left(\\frac{\\placeholder[s1]{} + (${bx})}{2};\\; \\frac{\\placeholder[s2]{} + (${by})}{2}\\right) = (\\placeholder[s3]{};\\; \\placeholder[s4]{})`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(ax)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(ay)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(mx)], tolerance: 0 },
          { slot_id: 's4', input_mode: 'type_input', accepted_answers: [String(my)], tolerance: 0 },
        ],
        wordBank2: [],
        shortAnswers: [String(mx + my)],
        hints: [
          'Tọa độ trung điểm $I$ bằng trung bình cộng tọa độ $A$ và $B$.',
          'Nhớ chia cho $2$ (không nhầm sang trừ hoặc chia $3$ của trọng tâm).',
          `$x_I = \\frac{${ax} + (${bx})}{2} = ${mx}$; $y_I = \\frac{${ay} + (${by})}{2} = ${my}$.`,
        ],
        solutionText: `$I\\left(\\frac{${ax} + (${bx})}{2};\\; \\frac{${ay} + (${by})}{2}\\right) = (${mx};\\; ${my})$${
          stage === 3 ? ` $\\Rightarrow x_I + y_I = ${mx + my}$.` : '.'
        }`,
        errorTags: ['nham_cong_thuc'],
      });
    },
  },
  {
    id: 'g10_circle_combo',
    grade: 10,
    topicId: 'g10-b21',
    title: 'Bán kính đường tròn & Tổ hợp C(n, k)',
    generate(stage = 1) {
      const a = randInt(-4, 4);
      const b = randInt(-4, 4);
      const r = randInt(2, 7);
      const rhs = r * r;
      const uid = `g10_cir_${Date.now()}_${randInt(10, 99)}`;
      const eq = `(x ${a >= 0 ? `- ${a}` : `+ ${-a}`})^2 + (y ${b >= 0 ? `- ${b}` : `+ ${-b}`})^2 = ${rhs}`;

      return buildFadedQuestion({
        id: uid,
        topicId: 'g10-b21',
        id6: stage === 1 ? '0H7N3-1' : stage === 2 ? '0H7H3-1' : '0H7V3-1',
        stage,
        titlePrompt:
          stage === 3
            ? `Cho đường tròn $(C): ${eq}$. Tính bán kính $R$ của $(C)$.`
            : `Xác định tọa độ tâm $I$ và bán kính $R$ của đường tròn $(C): ${eq}$.`,
        templateStage1: `I = (${a};\\; \\placeholder[s1]{}),\\; R = \\sqrt{${rhs}} = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(b)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(r)], tolerance: 0 },
        ],
        wordBank1: [String(b), String(-b), String(r), String(rhs)],
        templateStage2: `I = (\\placeholder[s1]{};\\; \\placeholder[s2]{}),\\; R = \\placeholder[s3]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(a)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(b)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(r)], tolerance: 0 },
        ],
        wordBank2: [],
        shortAnswers: [String(r)],
        hints: [
          'Phương trình chính tắc $(x - a)^2 + (y - b)^2 = R^2$ có tâm $I(a; b)$.',
          'Nhớ lấy căn bậc hai vế phải để ra $R$, đừng giữ nguyên $R^2$.',
          `Tâm $I(${a}; ${b})$ và $R = \\sqrt{${rhs}} = ${r}$.`,
        ],
        solutionText: `Từ $(x - a)^2 + (y - b)^2 = R^2$ suy ra tâm $I(${a};\\; ${b})$ và $R = \\sqrt{${rhs}} = ${r}$.`,
        errorTags: ['sai_dau', 'nham_cong_thuc'],
      });
    },
  },
];
