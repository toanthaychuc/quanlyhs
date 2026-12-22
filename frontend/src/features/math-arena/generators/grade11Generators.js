const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function makeStageQuestion({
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
      grade: 11,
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
      correct_message: 'Chính xác! Ghi nhớ công thức lớp 11 rất vững.',
      diagnostic_explanation: 'Kiểm tra lại hệ số mũ hoặc quy tắc tính số hạng tổng quát.',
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

export const GRADE_11_GENERATORS = [
  {
    id: 'g11_trig_values',
    grade: 11,
    topicId: 'g11-b2',
    title: 'Công thức nhân đôi sin(2α) & cos(2α)',
    generate(stage = 1) {
      // Bộ ba Pitago chuẩn (3,4,5) hoặc (5,12,13)
      const cases = [
        { sinNum: 3, cosNum: 4, den: 5 },
        { sinNum: 4, cosNum: 3, den: 5 },
        { sinNum: 5, cosNum: 12, den: 13 },
      ];
      const c = pick(cases);
      const sin2Num = 2 * c.sinNum * c.cosNum;
      const sin2Den = c.den * c.den;
      const uid = `g11_trig_${Date.now()}_${randInt(10, 99)}`;
      const decimalAns = (sin2Num / sin2Den).toFixed(2).replace(/\.?0+$/, '');

      return makeStageQuestion({
        id: uid,
        topicId: 'g11-b2',
        id6: stage === 1 ? '1D1N2-1' : stage === 2 ? '1D1H2-1' : '1D1V2-1',
        chapterNum: 1,
        stage,
        titlePrompt: `Cho $\\sin\\alpha = \\frac{${c.sinNum}}{${c.den}}$ và $\\cos\\alpha = \\frac{${c.cosNum}}{${c.den}}$. Tính $\\sin(2\\alpha)$.`,
        templateStage1: `\\sin(2\\alpha) = 2\\cdot\\frac{${c.sinNum}}{${c.den}}\\cdot\\frac{\\placeholder[s1]{}}{${c.den}} = \\frac{\\placeholder[s2]{}}{${sin2Den}}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(c.cosNum)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(sin2Num)], tolerance: 0 },
        ],
        wordBank1: [String(c.cosNum), String(c.sinNum), String(sin2Num)],
        templateStage2: `\\sin(2\\alpha) = \\placeholder[s1]{}\\cdot\\sin\\alpha\\cos\\alpha = \\frac{\\placeholder[s2]{}}{\\placeholder[s3]{}}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: ['2'], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(sin2Num)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(sin2Den)], tolerance: 0 },
        ],
        shortAnswers: [`${sin2Num}/${sin2Den}`, decimalAns],
        keypadMode: 'extended',
        hints: [
          'Công thức nhân đôi: $\\sin(2\\alpha) = 2\\sin\\alpha\\cos\\alpha$.',
          `Thay trực tiếp $\\sin\\alpha = \\frac{${c.sinNum}}{${c.den}}$ và $\\cos\\alpha = \\frac{${c.cosNum}}{${c.den}}$.`,
          `Tử số là $2 \\cdot ${c.sinNum} \\cdot ${c.cosNum} = ${sin2Num}$, mẫu số là ${c.den}^2 = ${sin2Den}.`,
        ],
        solutionText: `$\\sin(2\\alpha) = 2\\sin\\alpha\\cos\\alpha = 2 \\cdot \\frac{${c.sinNum}}{${c.den}} \\cdot \\frac{${c.cosNum}}{${c.den}} = \\frac{${sin2Num}}{${sin2Den}}$.`,
      });
    },
  },
  {
    id: 'g11_sequence_csc_csn',
    grade: 11,
    topicId: 'g11-b6',
    title: 'Số hạng tổng quát Cấp số cộng u_n',
    generate(stage = 1) {
      const u1 = randInt(-3, 7);
      const d = randInt(2, 6);
      const n = randInt(5, 12);
      const un = u1 + (n - 1) * d;
      const uid = `g11_csc_${Date.now()}_${randInt(10, 99)}`;

      return makeStageQuestion({
        id: uid,
        topicId: 'g11-b6',
        id6: stage === 1 ? '1D2N2-1' : stage === 2 ? '1D2H2-1' : '1D2V2-1',
        chapterNum: 2,
        stage,
        titlePrompt: `Cho cấp số cộng $(u_n)$ có $u_1 = ${u1}$ và công sai $d = ${d}$. Tính $u_{${n}}$.`,
        templateStage1: `u_{${n}} = ${u1} + (${n} - \\placeholder[s1]{})\\cdot ${d} = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: ['1'], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(un)], tolerance: 0 },
        ],
        wordBank1: ['1', String(n), String(un)],
        templateStage2: `u_{${n}} = \\placeholder[s1]{} + \\placeholder[s2]{}\\cdot\\placeholder[s3]{} = \\placeholder[s4]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(u1)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(n - 1)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(d)], tolerance: 0 },
          { slot_id: 's4', input_mode: 'type_input', accepted_answers: [String(un)], tolerance: 0 },
        ],
        shortAnswers: [String(un)],
        hints: [
          'Công thức số hạng tổng quát cấp số cộng: $u_n = u_1 + (n - 1)d$.',
          `Lưu ý hệ số của $d$ là $(n - 1) = ${n - 1}$, không phải ${n}.`,
          `$u_{${n}} = ${u1} + ${n - 1} \\cdot ${d} = ${un}$.`,
        ],
        solutionText: `$u_{${n}} = u_1 + (${n} - 1)d = ${u1} + ${n - 1}\\cdot ${d} = ${un}$.`,
      });
    },
  },
  {
    id: 'g11_exp_log',
    grade: 11,
    topicId: 'g11-b19',
    title: 'Biến đổi log_{a^α}(a^β)',
    generate(stage = 1) {
      const a = pick([2, 3, 5]);
      const alpha = pick([2, 3, 4]);
      const k = randInt(2, 5);
      const beta = alpha * k;
      const uid = `g11_log_${Date.now()}_${randInt(10, 99)}`;

      return makeStageQuestion({
        id: uid,
        topicId: 'g11-b19',
        id6: stage === 1 ? '1D6N2-1' : stage === 2 ? '1D6H2-1' : '1D6V2-1',
        chapterNum: 6,
        stage,
        titlePrompt: `Tính giá trị biểu thức $P = \\log_{${a}^{${alpha}}} ${a}^{${beta}}$.`,
        templateStage1: `P = \\frac{${beta}}{\\placeholder[s1]{}}\\log_{${a}} ${a} = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(alpha)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(k)], tolerance: 0 },
        ],
        wordBank1: [String(alpha), String(beta), String(k)],
        templateStage2: `P = \\frac{\\placeholder[s1]{}}{\\placeholder[s2]{}} = \\placeholder[s3]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(beta)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(alpha)], tolerance: 0 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(k)], tolerance: 0 },
        ],
        shortAnswers: [String(k)],
        hints: [
          'Công thức hạ mũ: $\\log_{a^\\alpha} b^\\beta = \\frac{\\beta}{\\alpha} \\log_a b$.',
          'Mũ ở cơ số đưa ra ngoài thì nằm ở mẫu, mũ ở biểu thức nằm ở tử.',
          `Tính $\\frac{${beta}}{${alpha}} \\cdot 1 = ${k}$.`,
        ],
        solutionText: `$P = \\log_{${a}^{${alpha}}} ${a}^{${beta}} = \\frac{${beta}}{${alpha}}\\log_{${a}} ${a} = ${k}$.`,
      });
    },
  },
  {
    id: 'g11_derivative_basic',
    grade: 11,
    topicId: 'g11-b32',
    title: 'Đạo hàm tại một điểm f\'(x_0)',
    generate(stage = 1) {
      const a = randInt(2, 5);
      const n = pick([2, 3]);
      const b = randInt(-6, 6);
      const x0 = randInt(1, 3);
      const derivCoeff = a * n;
      const derivVal = derivCoeff * Math.pow(x0, n - 1) + b;
      const bSign = b >= 0 ? `+ ${b}x` : `- ${-b}x`;
      const uid = `g11_drv_${Date.now()}_${randInt(10, 99)}`;

      return makeStageQuestion({
        id: uid,
        topicId: 'g11-b32',
        id6: stage === 1 ? '1D9N2-2' : stage === 2 ? '1D9H2-2' : '1D9V2-2',
        chapterNum: 9,
        stage,
        titlePrompt: `Cho hàm số $f(x) = ${a}x^{${n}} ${bSign}$. Tính $f'(${x0})$.`,
        templateStage1: `f'(${x0}) = \\placeholder[s1]{}\\cdot (${x0})^{${n - 1}} + (${b}) = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(derivCoeff)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(derivVal)], tolerance: 0 },
        ],
        wordBank1: [String(derivCoeff), String(a), String(derivVal)],
        templateStage2: `f'(x) = \\placeholder[s1]{}x^{${n - 1}} + (${b}) \\Rightarrow f'(${x0}) = \\placeholder[s2]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(derivCoeff)], tolerance: 0 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(derivVal)], tolerance: 0 },
        ],
        shortAnswers: [String(derivVal)],
        hints: [
          'Nhắc lại: $(x^n)\' = n x^{n-1}$ và $(bx)\' = b$.',
          `Đạo hàm $f'(x) = ${derivCoeff}x^{${n - 1}} + (${b})$.`,
          `Thay $x = ${x0}$ vào $f'(x)$.`,
        ],
        solutionText: `Ta có $f'(x) = ${derivCoeff}x^{${n - 1}} + (${b}) \\Rightarrow f'(${x0}) = ${derivVal}$.`,
        errorTags: ['loi_tinh_toan'],
      });
    },
  },
  {
    id: 'g11_probability_rules',
    grade: 11,
    topicId: 'g11-b30',
    title: 'Quy tắc cộng xác suất P(A ∪ B)',
    generate(stage = 1) {
      const pa = pick([0.4, 0.5, 0.6]);
      const pb = pick([0.3, 0.4, 0.5]);
      const pab = pick([0.1, 0.2]);
      const pUnion = Number((pa + pb - pab).toFixed(2));
      const uid = `g11_prob_${Date.now()}_${randInt(10, 99)}`;
      const strUnionDot = String(pUnion);
      const strUnionComma = strUnionDot.replace('.', ',');

      return makeStageQuestion({
        id: uid,
        topicId: 'g11-b30',
        id6: stage === 1 ? '1D8N2-1' : stage === 2 ? '1D8H2-1' : '1D8V2-1',
        chapterNum: 8,
        stage,
        titlePrompt: `Cho hai biến cố $A, B$ có $P(A) = ${String(pa).replace('.', ',')}$, $P(B) = ${String(pb).replace('.', ',')}$, $P(AB) = ${String(pab).replace('.', ',')}$. Tính $P(A \\cup B)$.`,
        templateStage1: `P(A \\cup B) = ${pa} + ${pb} - \\placeholder[s1]{} = \\placeholder[s2]{}`,
        slotsStage1: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(pab)], tolerance: 0.001 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [strUnionDot, strUnionComma], tolerance: 0.001 },
        ],
        wordBank1: [String(pab), strUnionComma],
        templateStage2: `P(A \\cup B) = \\placeholder[s1]{} + \\placeholder[s2]{} - \\placeholder[s3]{} = \\placeholder[s4]{}`,
        slotsStage2: [
          { slot_id: 's1', input_mode: 'type_input', accepted_answers: [String(pa)], tolerance: 0.001 },
          { slot_id: 's2', input_mode: 'type_input', accepted_answers: [String(pb)], tolerance: 0.001 },
          { slot_id: 's3', input_mode: 'type_input', accepted_answers: [String(pab)], tolerance: 0.001 },
          { slot_id: 's4', input_mode: 'type_input', accepted_answers: [strUnionDot, strUnionComma], tolerance: 0.001 },
        ],
        shortAnswers: [strUnionDot, strUnionComma],
        hints: [
          'Công thức cộng xác suất: $P(A \\cup B) = P(A) + P(B) - P(AB)$.',
          'Đừng quên trừ phần giao $P(AB)$ để tránh đếm lặp.',
          `Tính: ${pa} + ${pb} - ${pab} = ${strUnionComma}.`,
        ],
        solutionText: `$P(A \\cup B) = P(A) + P(B) - P(AB) = ${pa} + ${pb} - ${pab} = ${strUnionComma}$.`,
      });
    },
  },
];
