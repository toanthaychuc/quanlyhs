export const MOCK_SEED_QUESTIONS = [
  // 1. mcq (list) - Lớp 10
  {
    id: 'seed_g10_mcq_1',
    type: 'mcq',
    status: 'published',
    topic_id: 'g10-b1',
    stage: 1,
    metadata: {
      id6: '0D1N1-1',
      grade: 10,
      subject_code: 'D',
      chapter_num: 1,
      difficulty: 'nhan_biet',
      content_focus: 'ly_thuyet',
      xp_reward: 10,
      error_tags: ['bay_ly_thuyet'],
    },
    prompt: {
      text: 'Mệnh đề phủ định của mệnh đề $P: "\\forall x \\in \\mathbb{R},\\; x^2 + 1 > 0"$ là mệnh đề nào sau đây?',
      assets: [],
    },
    interaction_data: {
      layout: 'list',
      options: [
        { id: 'A', text: '$\\overline{P}: "\\exists x \\in \\mathbb{R},\\; x^2 + 1 \\le 0"$', is_true: true },
        { id: 'B', text: '$\\overline{P}: "\\forall x \\in \\mathbb{R},\\; x^2 + 1 \\le 0"$', is_true: false },
        { id: 'C', text: '$\\overline{P}: "\\exists x \\in \\mathbb{R},\\; x^2 + 1 < 0"$', is_true: false },
        { id: 'D', text: '$\\overline{P}: "\\forall x \\in \\mathbb{R},\\; x^2 + 1 < 0"$', is_true: false },
      ],
    },
    socratic_hints: [
      'Khi phủ định mệnh đề có ký hiệu với mọi ($\\forall$), ta đổi thành ký hiệu nào?',
      'Phủ định của dấu $>$ phải là $\\le$, không phải $<$.',
      'Đổi $\\forall \\to \\exists$ và $> \\to \\le$ trên biểu thức $x^2 + 1 > 0$.',
    ],
    solution: {
      text: 'Phủ định của $\\forall$ là $\\exists$, phủ định của $>$ là $\\le$. Do đó $\\overline{P}: "\\exists x \\in \\mathbb{R},\\; x^2 + 1 \\le 0"$.',
      assets: [],
    },
    feedback: {
      correct_message: 'Chuẩn xác! Bạn không bị bẫy đổi dấu $>$ thành $<$.',
      diagnostic_explanation: 'Nhiều bạn quên đổi $\\forall \\to \\exists$ hoặc đổi thiếu dấu bằng khi phủ định $>$.',
    },
  },
  // 2. short_answer - Lớp 10
  {
    id: 'seed_g10_short_1',
    type: 'short_answer',
    status: 'published',
    topic_id: 'g10-b10',
    stage: 3,
    metadata: {
      id6: '0H4V4-2',
      grade: 10,
      subject_code: 'H',
      chapter_num: 4,
      difficulty: 'van_dung',
      content_focus: 'van_dung_nhanh',
      xp_reward: 20,
      error_tags: ['loi_tinh_toan'],
    },
    prompt: {
      text: 'Trong mặt phẳng $Oxy$, cho $\\vec{u} = (3; -4)$. Tính độ dài $|\\vec{u}|$.',
      assets: [],
    },
    interaction_data: {
      accepted_answers: ['5'],
      tolerance: 0,
      keypad_mode: 'standard',
    },
    socratic_hints: [
      'Nhắc lại công thức độ dài vectơ $\\vec{u} = (x; y)$: $|\\vec{u}| = \\sqrt{x^2 + y^2}$.',
      'Thay $x = 3$ và $y = -4$: chú ý $(-4)^2 = 16$.',
      '$|\\vec{u}| = \\sqrt{9 + 16} = \\sqrt{25}$.',
    ],
    solution: {
      text: 'Ta có $|\\vec{u}| = \\sqrt{3^2 + (-4)^2} = \\sqrt{9 + 16} = 5$.',
      assets: [],
    },
    feedback: {
      correct_message: 'Tuyệt vời! Bộ ba Pitago $(3; 4; 5)$ quá quen thuộc.',
      diagnostic_explanation: 'Kiểm tra lại dấu khi bình phương số âm: $(-4)^2 = +16$.',
    },
  },
  // 3. swipe_true_false - Lớp 12 (chuẩn THPT 2025)
  {
    id: 'seed_g12_tf_1',
    type: 'swipe_true_false',
    status: 'published',
    topic_id: 'g12-b1',
    stage: 3,
    metadata: {
      id6: '2D1V1-3',
      grade: 12,
      subject_code: 'D',
      chapter_num: 1,
      difficulty: 'van_dung',
      content_focus: 'van_dung_nhanh',
      xp_reward: 20,
      error_tags: ['sai_dau', 'bay_ly_thuyet'],
    },
    prompt: {
      text: 'Quẹt Đúng hoặc Sai cho từng mệnh đề sau về tính đơn điệu và cực trị của $f(x)$.',
      shared_context: 'Cho hàm số $y = f(x)$ có đạo hàm $f\'(x) = x(x - 1)^2(x + 2)$ với mọi $x \\in \\mathbb{R}$.',
      assets: [],
    },
    interaction_data: {
      scoring_rule: 'thpt_2025',
      statements: [
        {
          stmt_id: 'a',
          text: 'Phương trình $f\'(x) = 0$ có đúng $3$ nghiệm phân biệt.',
          is_true: true,
          explanation: 'Các nghiệm của $f\'(x) = 0$ là $x = 0, x = 1, x = -2$.',
        },
        {
          stmt_id: 'b',
          text: 'Hàm số $y = f(x)$ có đúng $3$ điểm cực trị.',
          is_true: false,
          explanation: 'Nghiệm $x = 1$ là nghiệm bội chẵn $(x - 1)^2$ nên $f\'(x)$ không đổi dấu qua $x = 1$. Chỉ có $2$ cực trị.',
        },
        {
          stmt_id: 'c',
          text: 'Hàm số đạt cực tiểu tại $x = 0$.',
          is_true: true,
          explanation: 'Qua $x = 0$, $f\'(x)$ đổi dấu từ âm sang dương nên $x = 0$ là điểm cực tiểu.',
        },
        {
          stmt_id: 'd',
          text: 'Hàm số nghịch biến trên khoảng $(-2; 0)$.',
          is_true: true,
          explanation: 'Với $x \\in (-2; 0)$, $x < 0$, $(x-1)^2 > 0$, $x+2 > 0 \\Rightarrow f\'(x) < 0$.',
        },
      ],
    },
    socratic_hints: [
      'Xét bội của từng nghiệm phương trình $f\'(x) = 0$.',
      'Đạo hàm KHÔNG đổi dấu khi đi qua nghiệm bội chẵn $(x - 1)^2$.',
      'Lập nhanh trục xét dấu $f\'(x)$ qua $-2$ và $0$ (dấu ngoài cùng bên phải là $+$).',
    ],
    solution: {
      text: '$f\'(x) = 0 \\Leftrightarrow x \\in \\{-2; 0; 1\\}$, trong đó $x = 1$ là nghiệm kép. Do đó hàm số có $2$ cực trị: cực đại $x = -2$, cực tiểu $x = 0$ và nghịch biến trên $(-2; 0)$.',
      assets: [],
    },
    feedback: {
      correct_message: 'Bậc thầy xét dấu! Bạn đã tránh được bẫy nghiệm bội chẵn.',
      diagnostic_explanation: 'Nhớ rằng chỉ nghiệm bội lẻ mới làm $f\'(x)$ đổi dấu để sinh ra cực trị.',
    },
  },
  // 4. ordering_steps - Lớp 12
  {
    id: 'seed_g12_order_1',
    type: 'ordering_steps',
    status: 'published',
    topic_id: 'g12-b12',
    stage: 2,
    metadata: {
      id6: '2D4H2-1',
      grade: 12,
      subject_code: 'D',
      chapter_num: 4,
      difficulty: 'thong_hieu',
      content_focus: 'van_dung_nhanh',
      xp_reward: 15,
      error_tags: ['sai_can_tich_phan'],
    },
    prompt: {
      text: 'Sắp xếp đúng thứ tự 4 bước tính tích phân $I = \\int_0^1 2x\\,dx$.',
      assets: [],
    },
    interaction_data: {
      steps: [
        { id: 's3', content: 'Thay cận trên và cận dưới: $1^2 - 0^2$' },
        { id: 's1', content: 'Tìm một nguyên hàm của $2x$ là $F(x) = x^2$' },
        { id: 's4', content: 'Kết luận kết quả $I = 1$' },
        { id: 's2', content: 'Áp dụng công thức Newton-Leibniz: $I = \\left. x^2 \\right|_0^1$' },
      ],
      correct_order: ['s1', 's2', 's3', 's4'],
    },
    socratic_hints: [
      'Trước khi thay cận, ta phải tìm được nguyên hàm $F(x)$ trước.',
      'Sau khi viết ký hiệu cận $\\left. F(x) \\right|_a^b$, ta tính $F(b) - F(a)$.',
      'Thứ tự đúng: Tìm nguyên hàm $\\to$ Viết cận $\\to$ Thay $F(1) - F(0)$ $\\to$ Chốt kết quả.',
    ],
    solution: {
      text: '$I = \\int_0^1 2x\\,dx = \\left. x^2 \\right|_0^1 = 1^2 - 0^2 = 1$.',
      assets: [],
    },
    feedback: {
      correct_message: 'Trình tự giải tích phân hoàn hảo!',
      diagnostic_explanation: 'Luôn tìm nguyên hàm $F(x)$ rồi mới áp dụng $F(b) - F(a)$.',
    },
  },
  // 5. spot_the_mistake - Lớp 11
  {
    id: 'seed_g11_mistake_1',
    type: 'spot_the_mistake',
    status: 'published',
    topic_id: 'g11-b21',
    stage: 2,
    metadata: {
      id6: '1D6H4-2',
      grade: 11,
      subject_code: 'D',
      chapter_num: 6,
      difficulty: 'thong_hieu',
      content_focus: 'van_dung_nhanh',
      xp_reward: 15,
      error_tags: ['quen_dkxd', 'sai_chieu_bpt'],
    },
    prompt: {
      text: 'Xét lời giải bất phương trình $\\log_{\\frac{1}{2}}(x - 1) > -1$. **Bài giải này sai từ bước nào?**',
      assets: [],
    },
    interaction_data: {
      solution_lines: [
        { id: 'l1', content: 'Bước 1: Điều kiện xác định $x - 1 > 0 \\Leftrightarrow x > 1$.' },
        { id: 'l2', content: 'Bước 2: Bất phương trình $\\Leftrightarrow x - 1 > \\left(\\frac{1}{2}\\right)^{-1}$.' },
        { id: 'l3', content: 'Bước 3: Suy ra $x - 1 > 2 \\Leftrightarrow x > 3$.' },
        { id: 'l4', content: 'Bước 4: Vậy tập nghiệm là $S = (3; +\\infty)$.' },
      ],
      mistake_line_id: 'l2',
      corrected_line: 'Vì cơ số $\\frac{1}{2} \\in (0; 1)$ nên phải đổi chiều: $x - 1 < \\left(\\frac{1}{2}\\right)^{-1} = 2$.',
    },
    socratic_hints: [
      'Cơ số của lôgarit trong bài là bao nhiêu?',
      'Khi giải $\\log_a f(x) > b$ với $0 < a < 1$, chiều bất đẳng thức thay đổi thế nào?',
      'Kiểm tra kỹ Bước 2 xem đã đổi chiều $>$ thành $<$ chưa.',
    ],
    solution: {
      text: 'Do cơ số $a = \\frac{1}{2} < 1$, khi bỏ $\\log$ phải đổi chiều bất phương trình thành $x - 1 < 2 \\Leftrightarrow x < 3$. Kết hợp $x > 1$ được $S = (1; 3)$.',
      assets: [],
    },
    feedback: {
      correct_message: 'Mắt cú tinh tường! Bạn đã bắt trúng lỗi quên đổi chiều cơ số $< 1$.',
      diagnostic_explanation: 'Luôn kiểm tra cơ số $0 < a < 1$ trước khi khử $\\log_a$ hoặc $a^x$.',
    },
  },
  // 6. speed_match - Lớp 11
  {
    id: 'seed_g11_match_1',
    type: 'speed_match',
    status: 'published',
    topic_id: 'g11-b32',
    stage: 1,
    metadata: {
      id6: '1D9N2-1',
      grade: 11,
      subject_code: 'D',
      chapter_num: 9,
      difficulty: 'nhan_biet',
      content_focus: 'ly_thuyet',
      xp_reward: 10,
      error_tags: ['nham_cong_thuc'],
    },
    prompt: {
      text: 'Ghép nhanh mỗi hàm số ở cột trái với đạo hàm đúng ở cột phải.',
      assets: [],
    },
    interaction_data: {
      pairs: [
        { id: 'p1', left: '$(\\sin x)\'$', right: '$\\cos x$' },
        { id: 'p2', left: '$(\\cos x)\'$', right: '$-\\sin x$' },
        { id: 'p3', left: '$(e^x)\'$', right: '$e^x$' },
        { id: 'p4', left: '$(\\ln x)\'$', right: '$\\frac{1}{x}$' },
      ],
    },
    socratic_hints: [
      'Nhớ quy tắc chữ "c" (cos) khi lấy đạo hàm thường sinh ra dấu trừ.',
      'Hàm $e^x$ có đạo hàm là chính nó.',
      'Ghép từng cặp chắc chắn nhất trước như $e^x$ và $\\ln x$.',
    ],
    solution: {
      text: 'Bảng đạo hàm cơ bản: $(\\sin x)\' = \\cos x$, $(\\cos x)\' = -\\sin x$, $(e^x)\' = e^x$, $(\\ln x)\' = \\frac{1}{x}$.',
      assets: [],
    },
    feedback: {
      correct_message: 'Phản xạ bảng đạo hàm quá mượt!',
      diagnostic_explanation: 'Chú ý phân biệt $(\\sin x)\' = \\cos x$ và $(\\cos x)\' = -\\sin x$.',
    },
  },
  // 7. elimination_drill - Lớp 12
  {
    id: 'seed_g12_elim_1',
    type: 'elimination_drill',
    status: 'published',
    topic_id: 'g12-b11',
    stage: 2,
    metadata: {
      id6: '2D4H1-1',
      grade: 12,
      subject_code: 'D',
      chapter_num: 4,
      difficulty: 'thong_hieu',
      content_focus: 'van_dung_nhanh',
      xp_reward: 15,
      error_tags: ['quen_hang_so_c', 'sai_dau'],
    },
    prompt: {
      text: 'Trong 15 giây, gạch bỏ **2 đáp án chắc chắn sai** cho nguyên hàm $\\int \\cos(2x)\\,dx$.',
      assets: [],
    },
    interaction_data: {
      layout: 'text_list',
      time_limit_sec: 15,
      eliminate_count: 2,
      options: [
        { id: 'A', text: '$\\frac{1}{2}\\sin(2x) + C$', is_obviously_wrong: false, reason: 'Đáp án đúng.' },
        { id: 'B', text: '$-2\\sin(2x) + C$', is_obviously_wrong: true, reason: 'Vừa sai dấu vừa nhân $2$ thay vì chia $2$.' },
        { id: 'C', text: '$\\sin(2x)$', is_obviously_wrong: true, reason: 'Thiếu hằng số $+ C$ và thiếu hệ số $\\frac{1}{2}$.' },
        { id: 'D', text: '$-\\frac{1}{2}\\sin(2x) + C$', is_obviously_wrong: false, reason: 'Bẫy dấu (chỉ sai dấu trừ, không lộ liễu bằng B và C).' },
      ],
    },
    socratic_hints: [
      'Tìm đáp án thiếu hẳn $+ C$ hoặc nhân nhầm hệ số $2$ lên tử.',
      'Đạo hàm của $\\sin(2x)$ có hệ số $2$, nên nguyên hàm phải có $\\frac{1}{2}$.',
      'Loại ngay đáp án không có $+ C$ và đáp án có hệ số $-2$.',
    ],
    solution: {
      text: '$\\int \\cos(2x)\\,dx = \\frac{1}{2}\\sin(2x) + C$. Hai đáp án vô lý nhất là $-2\\sin(2x) + C$ và $\\sin(2x)$ (thiếu $+C$ và thiếu $\\frac{1}{2}$).',
      assets: [],
    },
    feedback: {
      correct_message: 'Loại nhiễu siêu nhanh! Kỹ năng phòng thi đỉnh cao.',
      diagnostic_explanation: 'Luôn kiểm tra $+C$ và hệ số $\\frac{1}{a}$ khi tìm nguyên hàm $f(ax+b)$.',
    },
  },
  // 8. drag_drop_slots (type_input + mathlive 2D) - Lớp 10
  {
    id: 'seed_g10_slots_1',
    type: 'drag_drop_slots',
    status: 'published',
    topic_id: 'g10-b10',
    stage: 1,
    metadata: {
      id6: '0H4N4-1',
      grade: 10,
      subject_code: 'H',
      chapter_num: 4,
      difficulty: 'nhan_biet',
      content_focus: 'ly_thuyet',
      xp_reward: 10,
      error_tags: ['sai_dau'],
    },
    prompt: {
      text: 'Điền trực tiếp vào các ô trống để hoàn thành tọa độ $\\overrightarrow{AB}$ với $A(2; 1)$ và $B(5; -3)$.',
      assets: [],
    },
    interaction_data: {
      mode: 'type_input',
      renderer: 'mathlive',
      template: '\\overrightarrow{AB} = (5 - 2;\\; -3 - \\placeholder[s1]{}) = (\\placeholder[s2]{};\\; \\placeholder[s3]{})',
      word_bank: ['1', '3', '-4', '-2'],
      keypad_mode: 'standard',
      slots: [
        { slot_id: 's1', input_mode: 'type_input', accepted_answers: ['1'], tolerance: 0 },
        { slot_id: 's2', input_mode: 'type_input', accepted_answers: ['3'], tolerance: 0 },
        { slot_id: 's3', input_mode: 'type_input', accepted_answers: ['-4'], tolerance: 0 },
      ],
    },
    socratic_hints: [
      'Công thức: $\\overrightarrow{AB} = (x_B - x_A;\\; y_B - y_A)$.',
      'Tung độ điểm $A$ là $y_A = 1$.',
      'Tính $5 - 2$ và $-3 - 1$.',
    ],
    solution: {
      text: '$\\overrightarrow{AB} = (5 - 2;\\; -3 - 1) = (3;\\; -4)$.',
      assets: [],
    },
    feedback: {
      correct_message: 'Chính xác từng ô! Bạn đã làm chủ công thức $\\overrightarrow{AB} = B - A$.',
      diagnostic_explanation: 'Nhớ lấy tọa độ điểm cuối $B$ trừ điểm đầu $A$.',
    },
  },
  // 9. bucket_sorting - Lớp 10
  {
    id: 'seed_g10_bucket_1',
    type: 'bucket_sorting',
    status: 'published',
    topic_id: 'g10-b2',
    stage: 1,
    metadata: {
      id6: '0D1N2-1',
      grade: 10,
      subject_code: 'D',
      chapter_num: 1,
      difficulty: 'nhan_biet',
      content_focus: 'ly_thuyet',
      xp_reward: 10,
      error_tags: ['bay_ly_thuyet'],
    },
    prompt: {
      text: 'Phân loại các số sau vào đúng tập hợp số chứa chúng (hoặc giỏ phù hợp nhất).',
      assets: [],
    },
    interaction_data: {
      buckets: [
        { id: 'b_n', label: 'Số tự nhiên ($\\mathbb{N}$)' },
        { id: 'b_z_neg', label: 'Số nguyên âm ($\\mathbb{Z}^-$)' },
        { id: 'b_irr', label: 'Số vô tỉ ($\\mathbb{I}$)' },
      ],
      items: [
        { id: 'i1', content: '$0$', correct_bucket_id: 'b_n' },
        { id: 'i2', content: '$-5$', correct_bucket_id: 'b_z_neg' },
        { id: 'i3', content: '$\\sqrt{2}$', correct_bucket_id: 'b_irr' },
        { id: 'i4', content: '$7$', correct_bucket_id: 'b_n' },
      ],
    },
    socratic_hints: [
      'Số $0$ thuộc tập số tự nhiên $\\mathbb{N}$.',
      'Căn bậc hai của số không chính phương là số vô tỉ.',
      'Số nguyên âm có dấu trừ phía trước và không có phần thập phân.',
    ],
    solution: {
      text: '$0, 7 \\in \\mathbb{N}$; $-5 \\in \\mathbb{Z}^-$; $\\sqrt{2}$ là số vô tỉ.',
      assets: [],
    },
    feedback: {
      correct_message: 'Phân loại tập hợp số chuẩn không cần chỉnh!',
      diagnostic_explanation: 'Lưu ý: trong chương trình phổ thông Việt Nam, $0 \\in \\mathbb{N}$.',
    },
  },
  // 10. counterexample_hunter - Lớp 12
  {
    id: 'seed_g12_counter_1',
    type: 'counterexample_hunter',
    status: 'published',
    topic_id: 'g12-b1',
    stage: 3,
    metadata: {
      id6: '2D1V2-1',
      grade: 12,
      subject_code: 'D',
      chapter_num: 1,
      difficulty: 'van_dung',
      content_focus: 'ly_thuyet',
      xp_reward: 20,
      error_tags: ['bay_ly_thuyet'],
    },
    prompt: {
      text: 'Chọn **1 phản ví dụ** để chứng tỏ mệnh đề sau là SAI:',
      assets: [],
    },
    interaction_data: {
      false_claim: 'Nếu $f\'(x_0) = 0$ thì $x_0$ chắc chắn là một điểm cực trị của hàm số $y = f(x)$.',
      candidates: [
        { id: 'c1', content: '$f(x) = x^2$ tại $x_0 = 0$', is_counterexample: false },
        { id: 'c2', content: '$f(x) = x^3$ tại $x_0 = 0$', is_counterexample: true },
        { id: 'c3', content: '$f(x) = |x|$ tại $x_0 = 0$', is_counterexample: false },
        { id: 'c4', content: '$f(x) = \\cos x$ tại $x_0 = 0$', is_counterexample: false },
      ],
    },
    socratic_hints: [
      'Cần tìm hàm số có $f\'(0) = 0$ nhưng đạo hàm KHÔNG đổi dấu khi qua $0$.',
      'Xét đạo hàm của $f(x) = x^3$: $f\'(x) = 3x^2 \\ge 0$ với mọi $x$.',
      'Hàm $y = x^3$ đồng biến trên $\\mathbb{R}$ nên không có cực trị tại $x_0 = 0$.',
    ],
    solution: {
      text: 'Với $f(x) = x^3$, ta có $f\'(x) = 3x^2 \\Rightarrow f\'(0) = 0$, nhưng $f\'(x) \\ge 0\\; \\forall x \\in \\mathbb{R}$ nên hàm số không đổi dấu và không có cực trị tại $x_0 = 0$.',
      assets: [],
    },
    feedback: {
      correct_message: 'Chuẩn xác! $y = x^3$ là phản ví dụ kinh điển nhất.',
      diagnostic_explanation: '$f\'(x_0) = 0$ chỉ là điều kiện cần, chưa đủ để có cực trị.',
    },
  },
  // 11. scaffolded_word_problem - Lớp 12
  {
    id: 'seed_g12_word_1',
    type: 'scaffolded_word_problem',
    status: 'published',
    topic_id: 'g12-b5',
    stage: 3,
    metadata: {
      id6: '2D1V5-1',
      grade: 12,
      subject_code: 'D',
      chapter_num: 1,
      difficulty: 'van_dung',
      content_focus: 'toan_thuc_te',
      xp_reward: 25,
      error_tags: ['loi_tinh_toan'],
    },
    prompt: {
      text: 'Giải bài toán tối ưu thực tế theo 3 bước: Một người có $40\\text{ m}$ lưới rào thành một khu vườn hình chữ nhật sát một bức tường (chỉ cần rào 3 cạnh). Diện tích lớn nhất của khu vườn là bao nhiêu $\\text{m}^2$?',
      assets: [],
    },
    interaction_data: {
      sub_steps: [
        {
          step_type: 'mcq',
          question: 'Bước 1 (Đọc hiểu): Gọi $x\\,(\\text{m})$ là độ dài cạnh vuông góc với tường. Chiều dài cạnh song song với tường là:',
          options: ['$40 - x$', '$40 - 2x$', '$20 - x$', '$40 + 2x$'],
          correct_index: 1,
        },
        {
          step_type: 'mcq',
          question: 'Bước 2 (Mô hình hóa): Hàm diện tích $S(x)$ cần tìm cực đại trên $(0; 20)$ là:',
          options: ['$S(x) = x(40 - x)$', '$S(x) = 2x(40 - 2x)$', '$S(x) = x(40 - 2x)$', '$S(x) = x^2(40 - 2x)$'],
          correct_index: 2,
        },
        {
          step_type: 'numeric_input',
          question: 'Bước 3 (Chốt đáp số): Nhập giá trị diện tích lớn nhất $S_{\\max}$ (đơn vị $\\text{m}^2$):',
          correct_answer: '200',
          tolerance: 0,
          keypad_mode: 'standard',
        },
      ],
    },
    socratic_hints: [
      'Có 2 cạnh vuông góc với tường đều dài $x$, nên tổng độ dài lưới còn lại cho cạnh kia là $40 - 2x$.',
      'Diện tích $S(x) = x(40 - 2x) = -2x^2 + 40x$.',
      'Đỉnh parabol hoặc $S\'(x) = -4x + 40 = 0 \\Rightarrow x = 10 \\Rightarrow S(10) = 10 \\cdot 20$.',
    ],
    solution: {
      text: 'Đặt cạnh vuông góc tường là $x$ ($0 < x < 20$), cạnh còn lại là $40 - 2x$. Khi đó $S(x) = x(40 - 2x) = -2(x - 10)^2 + 200 \\le 200\\,\\text{m}^2$, đạt tại $x = 10$.',
      assets: [],
    },
    feedback: {
      correct_message: 'Mô hình hóa thực tế 3 nấc xuất sắc!',
      diagnostic_explanation: 'Kiểm tra lại có 2 cạnh bên bằng $x$ và 1 cạnh đáy $40 - 2x$ (vì cạnh còn lại sát tường).',
    },
  },
  // 12. noise_filter_sufficiency - Lớp 12
  {
    id: 'seed_g12_noise_1',
    type: 'noise_filter_sufficiency',
    status: 'published',
    topic_id: 'g12-b14',
    stage: 2,
    metadata: {
      id6: '2H5H1-1',
      grade: 12,
      subject_code: 'H',
      chapter_num: 5,
      difficulty: 'thong_hieu',
      content_focus: 'toan_thuc_te',
      xp_reward: 15,
      error_tags: ['nham_he_so_goc'],
    },
    prompt: {
      text: 'Chạm chọn **đúng các dữ kiện thực sự cần thiết** để tính khoảng cách từ điểm $M(1; 2; 3)$ đến mặt phẳng $(P): 2x - 2y + z - 5 = 0$.',
      assets: [],
    },
    interaction_data: {
      mode: 'noise_filter',
      segments: [
        { id: 'seg1', text: 'Tọa độ điểm $M(1; 2; 3)$', is_essential: true },
        { id: 'seg2', text: 'Mặt phẳng $(P)$ được sơn màu xanh lam', is_essential: false },
        { id: 'seg3', text: 'Phương trình $(P): 2x - 2y + z - 5 = 0$', is_essential: true },
        { id: 'seg4', text: 'Góc tọa độ $O$ nằm cách $A(10;0;0)$ một đoạn $10$', is_essential: false },
      ],
    },
    socratic_hints: [
      'Công thức $d(M, (P)) = \\frac{|Ax_M + By_M + Cz_M + D|}{\\sqrt{A^2 + B^2 + C^2}}$ chỉ cần những gì?',
      'Chỉ cần tọa độ điểm $M$ và phương trình mặt phẳng $(P)$.',
      'Loại bỏ các thông tin gây nhiễu về màu sắc và điểm $A$.',
    ],
    solution: {
      text: 'Để tính $d(M, (P))$ chỉ cần tọa độ $M(1; 2; 3)$ và phương trình mặt phẳng $(P): 2x - 2y + z - 5 = 0$.',
      assets: [],
    },
    feedback: {
      correct_message: 'Lọc nhiễu siêu chuẩn! Không bị dữ kiện thừa đánh lạc hướng.',
      diagnostic_explanation: 'Công thức khoảng cách chỉ phụ thuộc điểm $M$ và mặt phẳng $(P)$.',
    },
  },
];
