/**
 * Logic thuần cho trình soạn thảo LaTeX chuẩn TeXstudio:
 * - Gợi ý lệnh LaTeX / ex_test / TikZ / Lý thuyết & môi trường \begin{...}...\end{...} (IntelliSense)
 * - Tự động đọc lệnh & môi trường tùy biến từ Preamble của giáo viên
 * - Tab-stops nhảy qua từng ô tham số { }, đồng bộ sửa \begin{...} <-> \end{...}
 * - Toàn bộ phím tắt TeXstudio, tự đóng cặp ngoặc/toán, bọc vùng chọn, Enter thông minh
 */

export const CATEGORY_LABELS = {
  exam: { label: 'Đề thi', cls: 'exam' },
  formula: { label: 'Công thức', cls: 'formula' },
  math: { label: 'Toán', cls: 'math' },
  env: { label: 'Môi trường', cls: 'env' },
  symbol: { label: 'Kí hiệu', cls: 'symbol' },
  text: { label: 'Văn bản', cls: 'text' },
  tikz: { label: 'TikZ', cls: 'tikz' },
  greek: { label: 'Hy Lạp', cls: 'greek' },
  doc: { label: 'Preamble / Bài', cls: 'doc' },
};

export const TEX_ENVIRONMENTS = [
  // Đề thi (ex_test)
  { name: 'ex', detail: 'Câu hỏi trắc nghiệm / trả lời ngắn (ex_test)', body: '\t$1\n\t\\choice\n\t{$2}\n\t{$3}\n\t{$4}\n\t{$5}\n\t\\loigiai{\n\t\t$0\n\t}', category: 'exam', priority: 100 },
  { name: 'bt', detail: 'Câu hỏi bài tập tự luận (ex_test)', body: '\t$1\n\t\\loigiai{\n\t\t$0\n\t}', category: 'exam', priority: 98 },
  { name: 'chc', detail: 'Ý con trong câu chuỗi (cauchc)', body: '\t$1\n\t\\choice\n\t{$2}\n\t{$3}\n\t{$4}\n\t{$5}\n\t\\loigiai{\n\t\t$0\n\t}', category: 'exam', priority: 92 },
  { name: 'itemchoice', detail: 'Lời giải chi tiết 4 ý Đúng/Sai', body: '\t\\itemch $1\n\t\\itemch $2\n\t\\itemch $3\n\t\\itemch $4', category: 'exam', priority: 95 },

  // Lý thuyết / Tra công thức
  { name: 'dn', detail: 'Khung Định nghĩa (Tra công thức)', body: '\t$1', category: 'formula', priority: 98 },
  { name: 'dl', detail: 'Khung Định lý (Tra công thức)', body: '\t$1', category: 'formula', priority: 97 },
  { name: 'tc', detail: 'Khung Tính chất (xanh ngọc)', body: '\t$1', category: 'formula', priority: 96 },
  { name: 'luuy', detail: 'Khung Lưu ý quan trọng (vàng)', body: '\t$1', category: 'formula', priority: 95 },
  { name: 'chuy', detail: 'Khung Chú ý (vàng)', body: '\t$1', category: 'formula', priority: 94 },
  { name: 'nx', detail: 'Khung Nhận xét (xanh dương)', body: '\t$1', category: 'formula', priority: 93 },
  { name: 'box', detail: 'Khung đóng hộp công thức nổi bật', body: '\t$1', category: 'formula', priority: 92 },

  // Toán học
  { name: 'cases', detail: 'Hệ phương trình / hàm rẽ nhánh dấu {', body: '\t$1 \\\\\n\t$2', category: 'math', priority: 95 },
  { name: 'dcases', detail: 'Hệ phương trình / hàm rẽ nhánh cỡ lớn (mathtools)', body: '\t$1 \\\\\n\t$2', category: 'math', priority: 84 },
  { name: 'rcases', detail: 'Hệ phương trình ngoặc nhọn bên phải', body: '\t$1 \\\\\n\t$2', category: 'math', priority: 74 },
  { name: 'aligned', detail: 'Biến đổi nhiều dòng căn dấu =', body: '\t$1 &= $2 \\\\\n\t   &= $0', category: 'math', priority: 94 },
  { name: 'align*', detail: 'Môi trường căn chỉnh công thức (không đánh số)', body: '\t$1 &= $2 \\\\\n\t   &= $0', category: 'math', priority: 88 },
  { name: 'align', detail: 'Môi trường căn chỉnh công thức (có đánh số)', body: '\t$1 &= $2 \\\\\n\t   &= $0', category: 'math', priority: 86 },
  { name: 'eqnarray*', detail: 'Biến đổi phương trình nhiều dòng', body: '\t$1 &=& $2 \\\\\n\t   &=& $0', category: 'math', priority: 82 },
  { name: 'equation*', detail: 'Công thức toán một dòng không đánh số', body: '\t$1', category: 'math', priority: 76 },
  { name: 'equation', detail: 'Công thức toán một dòng có đánh số', body: '\t$1', category: 'math', priority: 75 },
  { name: 'gather*', detail: 'Nhiều dòng công thức căn giữa', body: '\t$1 \\\\\n\t$2', category: 'math', priority: 76 },
  { name: 'split', detail: 'Ngắt dòng công thức bên trong equation', body: '\t$1 &= $2 \\\\\n\t   &= $0', category: 'math', priority: 76 },
  { name: 'array', detail: 'Mảng toán học / bảng xét dấu', body: '\t$1', category: 'math', priority: 82 },
  { name: 'matrix', detail: 'Ma trận không ngoặc', body: '\t$1 & $2 \\\\\n\t$3 & $4', category: 'math', priority: 74 },
  { name: 'pmatrix', detail: 'Ma trận ngoặc tròn ( )', body: '\t$1 & $2 \\\\\n\t$3 & $4', category: 'math', priority: 80 },
  { name: 'bmatrix', detail: 'Ma trận ngoặc vuông [ ]', body: '\t$1 & $2 \\\\\n\t$3 & $4', category: 'math', priority: 79 },
  { name: 'vmatrix', detail: 'Định thức | |', body: '\t$1 & $2 \\\\\n\t$3 & $4', category: 'math', priority: 78 },

  // Văn bản & TikZ
  { name: 'enumerate', detail: 'Danh sách đánh số 1, 2, 3...', body: '\t\\item $1\n\t\\item $2', category: 'text', priority: 88 },
  { name: 'itemize', detail: 'Danh sách gạch đầu dòng', body: '\t\\item $1\n\t\\item $2', category: 'text', priority: 87 },
  { name: 'center', detail: 'Căn giữa nội dung / hình vẽ', body: '\t$1', category: 'text', priority: 85 },
  { name: 'tikzpicture', detail: 'Khung vẽ hình TikZ', body: '\t$1', category: 'tikz', priority: 93 },
  { name: 'scope', detail: 'Nhóm đối tượng TikZ dùng chung thuộc tính', body: '\t$1', category: 'tikz', priority: 78 },
  { name: 'tabular', detail: 'Bảng dữ liệu (VD: |c|c|c|)', body: '\t\\hline\n\t$1 \\\\\n\t\\hline', category: 'text', priority: 84 },
  { name: 'multicols', detail: 'Chia nhiều cột', body: '\t$1', category: 'text', priority: 72 },
];

export const TEX_COMMANDS = [
  // --- EXAM / EX_TEST ---
  { label: '\\begin{ex}...\\end{ex}', filterKey: 'begin', snippet: '\\begin{$1}\n\t$2\n\\end{$1}$0', detail: 'Mở/đóng môi trường bất kỳ', category: 'env', priority: 99 },
  { label: '\\choice', filterKey: 'choice', snippet: '\\choice\n\t{$1}\n\t{$2}\n\t{$3}\n\t{$4}$0', detail: '4 phương án trắc nghiệm (đặt \\True trước đáp án đúng)', category: 'exam', priority: 100 },
  { label: '\\choiceTF', filterKey: 'choiceTF', snippet: '\\choiceTF\n\t{$1}\n\t{$2}\n\t{$3}\n\t{$4}$0', detail: '4 mệnh đề Đúng/Sai (đặt \\True trước mệnh đề đúng)', category: 'exam', priority: 99 },
  { label: '\\True', filterKey: 'True', snippet: '\\True $0', detail: 'Đánh dấu đáp án / mệnh đề đúng', category: 'exam', priority: 100 },
  { label: '\\shortans{}', filterKey: 'shortans', snippet: '\\shortans{$1}$0', detail: 'Đáp án câu trả lời ngắn', category: 'exam', priority: 98 },
  { label: '\\loigiai{}', filterKey: 'loigiai', snippet: '\\loigiai{\n\t$1\n}$0', detail: 'Khối lời giải chi tiết của câu hỏi', category: 'exam', priority: 100 },
  { label: '\\itemch', filterKey: 'itemch', snippet: '\\itemch $0', detail: 'Mục giải thích cho từng ý Đúng/Sai', category: 'exam', priority: 94 },
  { label: '\\immini{}{}', filterKey: 'immini', snippet: '\\immini{\n\t$1\n}{\n\t$2\n}$0', detail: 'Đặt chữ bên trái, hình TikZ bên phải', category: 'exam', priority: 96 },
  { label: '\\imminiL{}{}', filterKey: 'imminiL', snippet: '\\imminiL{\n\t$1\n}{\n\t$2\n}$0', detail: 'Đặt hình TikZ bên trái, chữ bên phải', category: 'exam', priority: 86 },
  { label: '\\caulc', filterKey: 'caulc', snippet: '\\caulc', detail: 'Tiêu đề Phần I (Trắc nghiệm nhiều lựa chọn)', category: 'exam', priority: 88 },
  { label: '\\cauds', filterKey: 'cauds', snippet: '\\cauds', detail: 'Tiêu đề Phần II (Trắc nghiệm Đúng/Sai)', category: 'exam', priority: 88 },
  { label: '\\caukq', filterKey: 'caukq', snippet: '\\caukq', detail: 'Tiêu đề Phần III (Trả lời ngắn)', category: 'exam', priority: 88 },
  { label: '\\cautl', filterKey: 'cautl', snippet: '\\cautl', detail: 'Tiêu đề Phần IV (Tự luận)', category: 'exam', priority: 88 },
  { label: '\\haicot{}{}', filterKey: 'haicot', snippet: '\\haicot{$1}{$2}$0', detail: 'Chia 2 cột song song', category: 'exam', priority: 84 },
  { label: '\\bacot{}{}{}', filterKey: 'bacot', snippet: '\\bacot{$1}{$2}{$3}$0', detail: 'Chia 3 cột song song', category: 'exam', priority: 82 },
  { label: '\\boncot{}{}{}{}', filterKey: 'boncot', snippet: '\\boncot{$1}{$2}{$3}{$4}$0', detail: 'Chia 4 cột song song', category: 'exam', priority: 80 },

  // --- CÔNG THỨC / LÝ THUYẾT ---
  { label: '\\section{}', filterKey: 'section', snippet: '\\section{$1}$0', detail: 'Tiêu đề chương / phần lớn', category: 'formula', priority: 96 },
  { label: '\\subsection{}', filterKey: 'subsection', snippet: '\\subsection{$1}$0', detail: 'Tiêu đề mục (I, II, III...)', category: 'formula', priority: 98 },
  { label: '\\subsubsection{}', filterKey: 'subsubsection', snippet: '\\subsubsection{$1}$0', detail: 'Tiêu đề mục con (1, 2, 3...)', category: 'formula', priority: 95 },
  { label: '\\fbox{}', filterKey: 'fbox', snippet: '\\fbox{$1}$0', detail: 'Đóng khung công thức quan trọng', category: 'formula', priority: 94 },

  // --- HỆ ĐIỀU KIỆN & TOÁN ---
  { label: '\\heva{}', filterKey: 'heva', snippet: '\\heva{&$1 \\\\ &$2}$0', detail: 'Hệ điều kiện "và" (ngoặc nhọn {)', category: 'math', priority: 98 },
  { label: '\\hoac{}', filterKey: 'hoac', snippet: '\\hoac{&$1 \\\\ &$2}$0', detail: 'Hệ điều kiện "hoặc" (ngoặc vuông [)', category: 'math', priority: 98 },
  { label: '\\dfrac{}{}', filterKey: 'dfrac', snippet: '\\dfrac{$1}{$2}$0', detail: 'Phân số cỡ lớn (chuẩn LaTeX 2.0)', category: 'math', priority: 100 },
  { label: '\\frac{}{}', filterKey: 'frac', snippet: '\\frac{$1}{$2}$0', detail: 'Phân số thường', category: 'math', priority: 85 },
  { label: '\\sqrt{}', filterKey: 'sqrt', snippet: '\\sqrt{$1}$0', detail: 'Căn bậc hai', category: 'math', priority: 99 },
  { label: '\\sqrt[]{}', filterKey: 'sqrtn', snippet: '\\sqrt[$1]{$2}$0', detail: 'Căn bậc n', category: 'math', priority: 92 },
  { label: '\\int\\limits_{}^{}', filterKey: 'int', snippet: '\\int\\limits_{$1}^{$2} $3 \\,\\mathrm{d}x$0', detail: 'Tích phân xác định có cận', category: 'math', priority: 98 },
  { label: '\\lim\\limits_{}', filterKey: 'lim', snippet: '\\lim\\limits_{$1 \\to $2} $0', detail: 'Giới hạn hàm số / dãy số', category: 'math', priority: 97 },
  { label: '\\sum\\limits_{}^{}', filterKey: 'sum', snippet: '\\sum\\limits_{$1}^{$2} $0', detail: 'Tổng Sigma có cận trên/dưới', category: 'math', priority: 92 },
  { label: '\\prod\\limits_{}^{}', filterKey: 'prod', snippet: '\\prod\\limits_{$1}^{$2} $0', detail: 'Tích Pi có cận trên/dưới', category: 'math', priority: 82 },
  { label: '\\mathrm{d}x', filterKey: 'dx', snippet: '\\mathrm{d}x', detail: 'Vi phân dx in đứng (chuẩn 2.0)', category: 'math', priority: 88 },
  { label: '\\mathrm{e}', filterKey: 'ee', snippet: '\\mathrm{e}', detail: 'Cơ số e in đứng (chuẩn 2.0)', category: 'math', priority: 86 },
  { label: '\\log_{}', filterKey: 'log', snippet: '\\log_{$1} $0', detail: 'Lôgarit cơ số a', category: 'math', priority: 94 },
  { label: '\\ln', filterKey: 'ln', snippet: '\\ln $0', detail: 'Lôgarit tự nhiên ln', category: 'math', priority: 92 },
  { label: '\\sin', filterKey: 'sin', snippet: '\\sin $0', detail: 'Hàm sin', category: 'math', priority: 92 },
  { label: '\\cos', filterKey: 'cos', snippet: '\\cos $0', detail: 'Hàm cos', category: 'math', priority: 92 },
  { label: '\\tan', filterKey: 'tan', snippet: '\\tan $0', detail: 'Hàm tan', category: 'math', priority: 90 },
  { label: '\\cot', filterKey: 'cot', snippet: '\\cot $0', detail: 'Hàm cot', category: 'math', priority: 88 },
  { label: '\\max', filterKey: 'max', snippet: '\\max $0', detail: 'Giá trị lớn nhất max', category: 'math', priority: 84 },
  { label: '\\min', filterKey: 'min', snippet: '\\min $0', detail: 'Giá trị nhỏ nhất min', category: 'math', priority: 84 },

  // --- HÌNH HỌC, VECTƠ, GÓC ---
  { label: '\\overrightarrow{}', filterKey: 'overrightarrow', snippet: '\\overrightarrow{$1}$0', detail: 'Vectơ AB (mũi tên dài chuẩn 2.0)', category: 'math', priority: 98 },
  { label: '\\vv{}', filterKey: 'vv', snippet: '\\vv{$1}$0', detail: 'Vectơ (lệnh tắt app)', category: 'math', priority: 94 },
  { label: '\\vec{}', filterKey: 'vec', snippet: '\\vec{$1}$0', detail: 'Vectơ 1 chữ cái', category: 'math', priority: 90 },
  { label: '\\widehat{}', filterKey: 'widehat', snippet: '\\widehat{$1}$0', detail: 'Kí hiệu góc (chuẩn 2.0)', category: 'math', priority: 97 },
  { label: '\\overline{}', filterKey: 'overline', snippet: '\\overline{$1}$0', detail: 'Số phức liên hợp / biến cố đối', category: 'math', priority: 94 },
  { label: '\\triangle', filterKey: 'triangle', snippet: '\\triangle $0', detail: 'Kí hiệu tam giác △', category: 'symbol', priority: 94 },
  { label: '\\perp', filterKey: 'perp', snippet: '\\perp ', detail: 'Vuông góc ⊥', category: 'symbol', priority: 95 },
  { label: '\\parallel', filterKey: 'parallel', snippet: '\\parallel ', detail: 'Song song ∥', category: 'symbol', priority: 94 },
  { label: '^\\circ', filterKey: 'circ', snippet: '^\\circ', detail: 'Kí hiệu độ °', category: 'symbol', priority: 92 },
  { label: '\\angle', filterKey: 'angle', snippet: '\\angle ', detail: 'Kí hiệu góc ∠', category: 'symbol', priority: 84 },
  { label: '\\sim', filterKey: 'sim', snippet: '\\sim ', detail: 'Đồng dạng ~', category: 'symbol', priority: 82 },

  // --- TẬP HỢP, LOGIC, SO SÁNH ---
  { label: '\\mathbb{R}', filterKey: 'mathbbR', snippet: '\\mathbb{R}', detail: 'Tập số thực ℝ', category: 'symbol', priority: 96 },
  { label: '\\mathbb{N}', filterKey: 'mathbbN', snippet: '\\mathbb{N}', detail: 'Tập số tự nhiên ℕ', category: 'symbol', priority: 88 },
  { label: '\\mathbb{Z}', filterKey: 'mathbbZ', snippet: '\\mathbb{Z}', detail: 'Tập số nguyên ℤ', category: 'symbol', priority: 88 },
  { label: '\\mathbb{Q}', filterKey: 'mathbbQ', snippet: '\\mathbb{Q}', detail: 'Tập số hữu tỉ ℚ', category: 'symbol', priority: 84 },
  { label: '\\mathbb{C}', filterKey: 'mathbbC', snippet: '\\mathbb{C}', detail: 'Tập số phức ℂ', category: 'symbol', priority: 84 },
  { label: '\\mathbb{}', filterKey: 'mathbb', snippet: '\\mathbb{$1}$0', detail: 'Chữ tập hợp nét đôi ℝ, ℤ, ℕ...', category: 'math', priority: 93 },
  { label: '\\infty', filterKey: 'infty', snippet: '\\infty', detail: 'Vô cùng ∞', category: 'symbol', priority: 97 },
  { label: '\\Rightarrow', filterKey: 'Rightarrow', snippet: '\\Rightarrow ', detail: 'Suy ra ⇒', category: 'symbol', priority: 99 },
  { label: '\\Leftrightarrow', filterKey: 'Leftrightarrow', snippet: '\\Leftrightarrow ', detail: 'Tương đương ⇔', category: 'symbol', priority: 99 },
  { label: '\\to', filterKey: 'to', snippet: '\\to ', detail: 'Mũi tên tiến tới →', category: 'symbol', priority: 95 },
  { label: '\\rightarrow', filterKey: 'rightarrow', snippet: '\\rightarrow ', detail: 'Mũi tên phải →', category: 'symbol', priority: 88 },
  { label: '\\le', filterKey: 'le', snippet: '\\le ', detail: 'Nhỏ hơn hoặc bằng ≤', category: 'symbol', priority: 96 },
  { label: '\\ge', filterKey: 'ge', snippet: '\\ge ', detail: 'Lớn hơn hoặc bằng ≥', category: 'symbol', priority: 96 },
  { label: '\\neq', filterKey: 'neq', snippet: '\\neq ', detail: 'Khác ≠', category: 'symbol', priority: 95 },
  { label: '\\approx', filterKey: 'approx', snippet: '\\approx ', detail: 'Xấp xỉ ≈', category: 'symbol', priority: 93 },
  { label: '\\pm', filterKey: 'pm', snippet: '\\pm ', detail: 'Cộng trừ ±', category: 'symbol', priority: 94 },
  { label: '\\cdot', filterKey: 'cdot', snippet: '\\cdot ', detail: 'Dấu nhân chấm ·', category: 'symbol', priority: 95 },
  { label: '\\times', filterKey: 'times', snippet: '\\times ', detail: 'Dấu nhân ×', category: 'symbol', priority: 90 },
  { label: '\\in', filterKey: 'in', snippet: '\\in ', detail: 'Thuộc ∈', category: 'symbol', priority: 96 },
  { label: '\\notin', filterKey: 'notin', snippet: '\\notin ', detail: 'Không thuộc ∉', category: 'symbol', priority: 90 },
  { label: '\\subset', filterKey: 'subset', snippet: '\\subset ', detail: 'Tập con ⊂', category: 'symbol', priority: 90 },
  { label: '\\cup', filterKey: 'cup', snippet: '\\cup ', detail: 'Hợp ∪', category: 'symbol', priority: 92 },
  { label: '\\cap', filterKey: 'cap', snippet: '\\cap ', detail: 'Giao ∩', category: 'symbol', priority: 92 },
  { label: '\\setminus', filterKey: 'setminus', snippet: '\\setminus ', detail: 'Hiệu hai tập hợp \\', category: 'symbol', priority: 91 },
  { label: '\\varnothing', filterKey: 'varnothing', snippet: '\\varnothing', detail: 'Tập rỗng ∅', category: 'symbol', priority: 93 },
  { label: '\\forall', filterKey: 'forall', snippet: '\\forall ', detail: 'Với mọi ∀', category: 'symbol', priority: 93 },
  { label: '\\exists', filterKey: 'exists', snippet: '\\exists ', detail: 'Tồn tại ∃', category: 'symbol', priority: 92 },
  { label: '\\ldots', filterKey: 'ldots', snippet: '\\ldots', detail: 'Ba chấm thấp …', category: 'symbol', priority: 86 },
  { label: '\\cdots', filterKey: 'cdots', snippet: '\\cdots', detail: 'Ba chấm giữa ⋯', category: 'symbol', priority: 86 },

  // --- NGOẶC CO GIÃN ---
  { label: '\\left( ... \\right)', filterKey: 'left(', snippet: '\\left($1\\right)$0', detail: 'Ngoặc tròn tự co giãn', category: 'math', priority: 96 },
  { label: '\\left[ ... \\right]', filterKey: 'left[', snippet: '\\left[$1\\right]$0', detail: 'Ngoặc vuông tự co giãn', category: 'math', priority: 94 },
  { label: '\\left\\{ ... \\right\\}', filterKey: 'left{', snippet: '\\left\\{$1\\right\\}$0', detail: 'Ngoặc nhọn tự co giãn', category: 'math', priority: 92 },
  { label: '\\left| ... \\right|', filterKey: 'left|', snippet: '\\left|$1\\right|$0', detail: 'Giá trị tuyệt đối co giãn', category: 'math', priority: 92 },

  // --- VĂN BẢN & ĐỊNH DẠNG ---
  { label: '\\textbf{}', filterKey: 'textbf', snippet: '\\textbf{$1}$0', detail: 'Chữ in đậm (Ctrl+B)', category: 'text', priority: 95 },
  { label: '\\textit{}', filterKey: 'textit', snippet: '\\textit{$1}$0', detail: 'Chữ in nghiêng (Ctrl+I)', category: 'text', priority: 94 },
  { label: '\\underline{}', filterKey: 'underline', snippet: '\\underline{$1}$0', detail: 'Chữ gạch chân (Ctrl+Shift+U)', category: 'text', priority: 90 },
  { label: '\\text{}', filterKey: 'text', snippet: '\\text{$1}$0', detail: 'Chữ tiếng Việt trong công thức toán', category: 'text', priority: 95 },
  { label: '\\mathrm{}', filterKey: 'mathrm', snippet: '\\mathrm{$1}$0', detail: 'Chữ toán in đứng', category: 'text', priority: 91 },
  { label: '\\textcolor{}{}', filterKey: 'textcolor', snippet: '\\textcolor{$1}{$2}$0', detail: 'Tô màu chữ', category: 'text', priority: 85 },
  { label: '\\centering', filterKey: 'centering', snippet: '\\centering', detail: 'Căn giữa khối hiện tại', category: 'text', priority: 82 },
  { label: '\\item', filterKey: 'item', snippet: '\\item $0', detail: 'Mục trong enumerate / itemize', category: 'text', priority: 90 },
  { label: '\\par', filterKey: 'par', snippet: '\\par ', detail: 'Xuống đoạn mới', category: 'text', priority: 84 },
  { label: '\\hline', filterKey: 'hline', snippet: '\\hline', detail: 'Đường kẻ ngang trong bảng', category: 'text', priority: 84 },
  { label: '\\multicolumn{}{}{}', filterKey: 'multicolumn', snippet: '\\multicolumn{$1}{$2}{$3}$0', detail: 'Gộp nhiều cột trong bảng', category: 'text', priority: 78 },

  // --- TIKZ & TKZ-EUCLIDE ---
  { label: '\\draw', filterKey: 'draw', snippet: '\\draw[$1] ($2) -- ($3);$0', detail: 'Vẽ đường / hình trong TikZ', category: 'tikz', priority: 90 },
  { label: '\\fill', filterKey: 'fill', snippet: '\\fill[$1] ($2) circle (1.3pt);$0', detail: 'Tô đặc hình / chấm điểm TikZ', category: 'tikz', priority: 86 },
  { label: '\\filldraw', filterKey: 'filldraw', snippet: '\\filldraw[$1] ($2) circle (1.3pt);$0', detail: 'Vừa tô vừa viền TikZ', category: 'tikz', priority: 84 },
  { label: '\\path', filterKey: 'path', snippet: '\\path ($1) coordinate ($2);$0', detail: 'Khai báo tọa độ / đường dẫn TikZ', category: 'tikz', priority: 88 },
  { label: '\\coordinate', filterKey: 'coordinate', snippet: '\\coordinate ($1) at ($2);$0', detail: 'Đặt tên điểm tọa độ TikZ', category: 'tikz', priority: 86 },
  { label: '\\node', filterKey: 'node', snippet: '\\node[$1] at ($2) {$$3$};$0', detail: 'Đặt nhãn tại tọa độ TikZ', category: 'tikz', priority: 88 },
  { label: '\\foreach', filterKey: 'foreach', snippet: '\\foreach \\$1 in {$2} {\n\t$3\n}$0', detail: 'Vòng lặp vẽ trong TikZ', category: 'tikz', priority: 84 },
  { label: '\\tkzDefPoints{}', filterKey: 'tkzDefPoints', snippet: '\\tkzDefPoints{$1}$0', detail: 'Khai báo nhiều điểm tkz-euclide', category: 'tikz', priority: 86 },
  { label: '\\tkzDrawPolygon()', filterKey: 'tkzDrawPolygon', snippet: '\\tkzDrawPolygon($1)$0', detail: 'Vẽ đa giác tkz-euclide', category: 'tikz', priority: 84 },
  { label: '\\tkzDrawSegments()', filterKey: 'tkzDrawSegments', snippet: '\\tkzDrawSegments($1)$0', detail: 'Vẽ đoạn thẳng tkz-euclide', category: 'tikz', priority: 84 },
  { label: '\\tkzLabelPoints()', filterKey: 'tkzLabelPoints', snippet: '\\tkzLabelPoints[$1]($2)$0', detail: 'Gán nhãn điểm tkz-euclide', category: 'tikz', priority: 84 },
  { label: '\\tkzTabInit', filterKey: 'tkzTabInit', snippet: '\\tkzTabInit[nocadre=false, lgt=1.2, espcl=2.5]{$x$/0.7, $y\'$/0.7, $y$/2}{$1}$0', detail: 'Khởi tạo bảng biến thiên tkz-tab', category: 'tikz', priority: 84 },
  { label: '\\tkzTabLine', filterKey: 'tkzTabLine', snippet: '\\tkzTabLine{$1}$0', detail: 'Dòng xét dấu đạo hàm tkz-tab', category: 'tikz', priority: 83 },
  { label: '\\tkzTabVar', filterKey: 'tkzTabVar', snippet: '\\tkzTabVar{$1}$0', detail: 'Dòng biến thiên tkz-tab', category: 'tikz', priority: 83 },

  // --- HY LẠP ---
  { label: '\\alpha', filterKey: 'alpha', snippet: '\\alpha', detail: 'α', category: 'greek', priority: 88 },
  { label: '\\beta', filterKey: 'beta', snippet: '\\beta', detail: 'β', category: 'greek', priority: 86 },
  { label: '\\gamma', filterKey: 'gamma', snippet: '\\gamma', detail: 'γ', category: 'greek', priority: 84 },
  { label: '\\delta', filterKey: 'delta', snippet: '\\delta', detail: 'δ', category: 'greek', priority: 84 },
  { label: '\\Delta', filterKey: 'Delta', snippet: '\\Delta', detail: 'Δ (biệt thức / đường thẳng)', category: 'greek', priority: 93 },
  { label: '\\theta', filterKey: 'theta', snippet: '\\theta', detail: 'θ', category: 'greek', priority: 84 },
  { label: '\\lambda', filterKey: 'lambda', snippet: '\\lambda', detail: 'λ', category: 'greek', priority: 84 },
  { label: '\\pi', filterKey: 'pi', snippet: '\\pi', detail: 'π', category: 'greek', priority: 94 },
  { label: '\\sigma', filterKey: 'sigma', snippet: '\\sigma', detail: 'σ', category: 'greek', priority: 82 },
  { label: '\\varphi', filterKey: 'varphi', snippet: '\\varphi', detail: 'φ (góc / mặt phẳng)', category: 'greek', priority: 88 },
  { label: '\\omega', filterKey: 'omega', snippet: '\\omega', detail: 'ω', category: 'greek', priority: 84 },
  { label: '\\Omega', filterKey: 'Omega', snippet: '\\Omega', detail: 'Ω (không gian mẫu)', category: 'greek', priority: 88 },
];

export const DEFAULT_APP_PREAMBLE_MACROS = `
\\newcommand{\\varparallel}{\\parallel}
\\newcommand{\\sh}[1]{\\text{#1}}
\\newenvironment{dn}{}{}
\\newenvironment{dl}{}{}
\\newenvironment{tc}{}{}
\\newenvironment{luuy}{}{}
\\newenvironment{chuy}{}{}
\\newenvironment{nx}{}{}
`;

export function getSelectedLinesRange(text, selStart, selEnd) {
  const s = Math.max(0, Math.min(selStart, text.length));
  const e = Math.max(s, Math.min(selEnd, text.length));
  const lineStart = text.lastIndexOf('\n', s - 1) + 1;
  const effectiveEnd = e > s && text[e - 1] === '\n' ? e - 1 : e;
  const nextNl = text.indexOf('\n', effectiveEnd);
  const lineEnd = nextNl === -1 ? text.length : nextNl;
  return { start: lineStart, end: lineEnd };
}

export function getLineIndent(text, offset) {
  const lineStart = text.lastIndexOf('\n', Math.max(0, offset) - 1) + 1;
  let i = lineStart;
  while (i < text.length && (text[i] === ' ' || text[i] === '\t')) i++;
  return text.slice(lineStart, i);
}

export function expandSnippet(snippet, baseIndent, insertAt) {
  const indented = baseIndent ? snippet.replace(/\n/g, `\n${baseIndent}`) : snippet;
  const stops = new Map();
  let out = '';
  let i = 0;
  while (i < indented.length) {
    if (indented[i] === '$' && i + 1 < indented.length && indented[i + 1] >= '0' && indented[i + 1] <= '9') {
      const idx = Number(indented[i + 1]);
      if (!stops.has(idx)) stops.set(idx, insertAt + out.length);
      i += 2;
      continue;
    }
    out += indented[i];
    i++;
  }
  const orderedKeys = Array.from(stops.keys())
    .filter((k) => k > 0)
    .sort((a, b) => a - b);
  if (stops.has(0)) orderedKeys.push(0);

  const allStops = orderedKeys.map((k) => stops.get(k));
  const first = allStops[0] ?? insertAt + out.length;
  const remaining = allStops.slice(1);
  return { inserted: out, selStart: first, selEnd: first, tabStops: remaining };
}

function buildArgPlaceholders(count, startIdx) {
  let out = '';
  for (let i = 0; i < count; i++) {
    out += `{$${startIdx + i}}`;
  }
  return out;
}

export function applyInlineMath(text, selStart, selEnd) {
  if (selStart === selEnd) {
    const next = text.slice(0, selStart) + '$$' + text.slice(selEnd);
    return { text: next, selStart: selStart + 1, selEnd: selStart + 1, tabStops: [selStart + 2] };
  }
  const selected = text.slice(selStart, selEnd);
  const wrapped = `$${selected}$`;
  const next = text.slice(0, selStart) + wrapped + text.slice(selEnd);
  const endPos = selStart + wrapped.length;
  return { text: next, selStart: endPos, selEnd: endPos };
}

export function applyDisplayMath(text, selStart, selEnd) {
  if (selStart === selEnd) {
    const lineStart = text.lastIndexOf('\n', selStart - 1) + 1;
    const linePrefix = text.slice(lineStart, selStart);
    if (linePrefix.trim() === '') {
      const indent = linePrefix;
      const body = `\\[\n${indent}\t\n${indent}\\]`;
      const next = text.slice(0, selStart) + body + text.slice(selEnd);
      const cursor = selStart + 3 + indent.length + 1;
      return { text: next, selStart: cursor, selEnd: cursor, tabStops: [selStart + body.length] };
    }
    const body = '\\[  \\]';
    const next = text.slice(0, selStart) + body + text.slice(selEnd);
    return { text: next, selStart: selStart + 3, selEnd: selStart + 3, tabStops: [selStart + body.length] };
  }
  const selected = text.slice(selStart, selEnd);
  const wrapped = `\\[${selected}\\]`;
  const next = text.slice(0, selStart) + wrapped + text.slice(selEnd);
  return { text: next, selStart: selStart + wrapped.length, selEnd: selStart + wrapped.length };
}

export function applyWrapCommand(text, selStart, selEnd, cmd) {
  const selected = text.slice(selStart, selEnd);
  const prefix = `\\${cmd}{`;
  const inserted = `${prefix}${selected}}`;
  const next = text.slice(0, selStart) + inserted + text.slice(selEnd);
  if (selStart === selEnd) {
    const inside = selStart + prefix.length;
    return { text: next, selStart: inside, selEnd: inside, tabStops: [inside + 1] };
  }
  const after = selStart + inserted.length;
  return { text: next, selStart: after, selEnd: after };
}

export function applyDfrac(text, selStart, selEnd) {
  if (selStart === selEnd) {
    const inserted = '\\dfrac{}{}';
    const next = text.slice(0, selStart) + inserted + text.slice(selEnd);
    const numPos = selStart + 7;
    const denPos = selStart + 9;
    const afterPos = selStart + 10;
    return { text: next, selStart: numPos, selEnd: numPos, tabStops: [denPos, afterPos] };
  }
  const selected = text.slice(selStart, selEnd);
  const inserted = `\\dfrac{${selected}}{}`;
  const next = text.slice(0, selStart) + inserted + text.slice(selEnd);
  const denPos = selStart + 7 + selected.length + 2;
  const afterPos = selStart + inserted.length;
  return { text: next, selStart: denPos, selEnd: denPos, tabStops: [afterPos] };
}

export function commentLines(text, selStart, selEnd) {
  const { start, end } = getSelectedLinesRange(text, selStart, selEnd);
  const lines = text.slice(start, end).split('\n');
  const commented = lines.map((l) => `%${l}`).join('\n');
  const next = text.slice(0, start) + commented + text.slice(end);
  return { text: next, selStart: selStart + 1, selEnd: selEnd + lines.length };
}

export function uncommentLines(text, selStart, selEnd) {
  const { start, end } = getSelectedLinesRange(text, selStart, selEnd);
  const lines = text.slice(start, end).split('\n');
  let removedFirst = 0;
  let removedTotal = 0;
  const uncommented = lines
    .map((l, idx) => {
      const m = /^(\s*)% ?/.exec(l);
      if (!m) return l;
      const removedLen = m[0].length - m[1].length;
      if (idx === 0) removedFirst = removedLen;
      removedTotal += removedLen;
      return m[1] + l.slice(m[0].length);
    })
    .join('\n');
  const next = text.slice(0, start) + uncommented + text.slice(end);
  const newStart = Math.max(start, selStart - removedFirst);
  const newEnd = Math.max(newStart, selEnd - removedTotal);
  return { text: next, selStart: newStart, selEnd: newEnd };
}

export function toggleCommentLines(text, selStart, selEnd) {
  const { start, end } = getSelectedLinesRange(text, selStart, selEnd);
  const lines = text.slice(start, end).split('\n');
  const nonEmpty = lines.filter((l) => l.trim().length > 0);
  const allCommented = nonEmpty.length > 0 && nonEmpty.every((l) => /^\s*%/.test(l));
  return allCommented ? uncommentLines(text, selStart, selEnd) : commentLines(text, selStart, selEnd);
}

export function applyEnvironmentShortcut(text, selStart, selEnd, extraEnvs = []) {
  const indent = getLineIndent(text, selStart);
  if (selStart === selEnd) {
    const lineStart = text.lastIndexOf('\n', selStart - 1) + 1;
    const beforeOnLine = text.slice(lineStart, selStart);
    const wordMatch = /([a-zA-Z*]+)$/.exec(beforeOnLine);
    if (wordMatch) {
      const envName = wordMatch[1];
      const wordStart = selStart - envName.length;
      const customEnv = extraEnvs.find((e) => e.name === envName);
      if (customEnv) {
        const argsSnippet = buildArgPlaceholders(customEnv.argCount, 1);
        const bodyStop = customEnv.argCount + 1;
        const snippet = `\\begin{${envName}}${argsSnippet}\n\t$${bodyStop}\n\\end{${envName}}$0`;
        const expanded = expandSnippet(snippet, indent, wordStart);
        const next = text.slice(0, wordStart) + expanded.inserted + text.slice(selEnd);
        return { text: next, selStart: expanded.selStart, selEnd: expanded.selEnd, tabStops: expanded.tabStops };
      }
      const preset = TEX_ENVIRONMENTS.find((e) => e.name === envName);
      const rawBody = preset?.body ?? '\t$1';
      const snippet = `\\begin{${envName}}\n${rawBody}\n\\end{${envName}}$0`;
      const expanded = expandSnippet(snippet, indent, wordStart);
      const next = text.slice(0, wordStart) + expanded.inserted + text.slice(selEnd);
      return { text: next, selStart: expanded.selStart, selEnd: expanded.selEnd, tabStops: expanded.tabStops };
    }
    const snippet = `\\begin{env}\n\t\n\\end{env}`;
    const indented = indent ? snippet.replace(/\n/g, `\n${indent}`) : snippet;
    const next = text.slice(0, selStart) + indented + text.slice(selEnd);
    return {
      text: next,
      selStart: selStart + 7,
      selEnd: selStart + 10,
      tabStops: [selStart + 12 + indent.length + 1],
    };
  }
  const selected = text.slice(selStart, selEnd);
  const indentedInner = selected
    .split('\n')
    .map((l) => `${indent}\t${l}`)
    .join('\n');
  const wrapped = `\\begin{center}\n${indentedInner}\n${indent}\\end{center}`;
  const next = text.slice(0, selStart) + wrapped + text.slice(selEnd);
  return { text: next, selStart: selStart + 7, selEnd: selStart + 13 };
}

export function duplicateLines(text, selStart, selEnd) {
  const { start, end } = getSelectedLinesRange(text, selStart, selEnd);
  const block = text.slice(start, end);
  const next = text.slice(0, end) + '\n' + block + text.slice(end);
  const delta = block.length + 1;
  return { text: next, selStart: selStart + delta, selEnd: selEnd + delta };
}

export function deleteLines(text, selStart, selEnd) {
  const { start, end } = getSelectedLinesRange(text, selStart, selEnd);
  let cutStart = start;
  let cutEnd = end;
  if (cutEnd < text.length && text[cutEnd] === '\n') {
    cutEnd += 1;
  } else if (cutStart > 0 && text[cutStart - 1] === '\n') {
    cutStart -= 1;
  }
  const next = text.slice(0, cutStart) + text.slice(cutEnd);
  const cursor = Math.min(cutStart, next.length);
  return { text: next, selStart: cursor, selEnd: cursor };
}

export function moveLines(text, selStart, selEnd, direction) {
  const { start, end } = getSelectedLinesRange(text, selStart, selEnd);
  if (direction === 'up') {
    if (start === 0) return null;
    const prevLineStart = text.lastIndexOf('\n', start - 2) + 1;
    const prevLine = text.slice(prevLineStart, start - 1);
    const block = text.slice(start, end);
    const next = text.slice(0, prevLineStart) + block + '\n' + prevLine + text.slice(end);
    const delta = -(prevLine.length + 1);
    return { text: next, selStart: selStart + delta, selEnd: selEnd + delta };
  }
  if (end >= text.length) return null;
  const nextNl = text.indexOf('\n', end + 1);
  const nextLineEnd = nextNl === -1 ? text.length : nextNl;
  const nextLine = text.slice(end + 1, nextLineEnd);
  const block = text.slice(start, end);
  const next = text.slice(0, start) + nextLine + '\n' + block + text.slice(nextLineEnd);
  const delta = nextLine.length + 1;
  return { text: next, selStart: selStart + delta, selEnd: selEnd + delta };
}

export function indentSelection(text, selStart, selEnd, outdent) {
  if (!outdent && (selStart === selEnd || !text.slice(selStart, selEnd).includes('\n'))) {
    const next = text.slice(0, selStart) + '\t' + text.slice(selEnd);
    return { text: next, selStart: selStart + 1, selEnd: selStart + 1 };
  }
  const { start, end } = getSelectedLinesRange(text, selStart, selEnd);
  const lines = text.slice(start, end).split('\n');
  if (!outdent) {
    const indented = lines.map((l) => `\t${l}`).join('\n');
    const next = text.slice(0, start) + indented + text.slice(end);
    return { text: next, selStart: selStart + 1, selEnd: selEnd + lines.length };
  }
  let removedFirst = 0;
  let removedTotal = 0;
  const outdented = lines
    .map((l, idx) => {
      let cut = 0;
      if (l.startsWith('\t')) {
        cut = 1;
      } else {
        const sp = /^ {1,4}/.exec(l);
        if (sp) cut = sp[0].length;
      }
      if (idx === 0) removedFirst = cut;
      removedTotal += cut;
      return l.slice(cut);
    })
    .join('\n');
  const next = text.slice(0, start) + outdented + text.slice(end);
  const newStart = Math.max(start, selStart - removedFirst);
  const newEnd = Math.max(newStart, selEnd - removedTotal);
  return { text: next, selStart: newStart, selEnd: newEnd };
}

function isEnvironmentUnclosed(text, envName, afterPos) {
  const esc = envName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\\\(begin|end)\\{${esc}\\}`, 'g');
  let balance = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m[1] === 'begin') balance++;
    else balance--;
  }
  const tail = text.slice(afterPos, afterPos + 200);
  if (balance <= 0 && new RegExp(`^\\s*\\\\end\\{${esc}\\}`).test(tail)) return false;
  return balance > 0;
}

export function handleSmartEnter(text, selStart, selEnd) {
  const before = text.slice(0, selStart);
  const after = text.slice(selEnd);
  const lineStart = before.lastIndexOf('\n') + 1;
  const currentLineBefore = before.slice(lineStart);
  const indent = getLineIndent(text, selStart);

  // 1) Tự động đóng \begin{env} khi nhấn Enter ngay sau nó
  const beginMatch = /\\begin\{([a-zA-Z0-9*]+)\}(?:\[[^\]]*\])?(?:\{[^}]*\})?\s*$/.exec(currentLineBefore);
  if (beginMatch && isEnvironmentUnclosed(text, beginMatch[1], selEnd)) {
    const envName = beginMatch[1];
    const insert = `\n${indent}\t\n${indent}\\end{${envName}}`;
    const next = before + insert + after;
    const cursor = selStart + 1 + indent.length + 1;
    return { text: next, selStart: cursor, selEnd: cursor, tabStops: [selStart + insert.length] };
  }

  // 2) Tách cặp {|} hoặc \[|\] thành nhiều dòng thụt lề
  if ((before.endsWith('{') && after.startsWith('}')) || (before.endsWith('\\[') && after.startsWith('\\]'))) {
    const insert = `\n${indent}\t\n${indent}`;
    const next = before + insert + after;
    const cursor = selStart + 1 + indent.length + 1;
    return { text: next, selStart: cursor, selEnd: cursor };
  }

  // 3) Dòng trước mở `{` ở cuối -> tăng thêm 1 tab
  const extraTab = /\{\s*$/.test(currentLineBefore) ? '\t' : '';
  const insert = `\n${indent}${extraTab}`;
  const next = before + insert + after;
  const cursor = selStart + insert.length;
  return { text: next, selStart: cursor, selEnd: cursor };
}

const AUTO_PAIRS = {
  '{': '}',
  '(': ')',
  '[': ']',
  '$': '$',
};
const CLOSERS = new Set(['}', ')', ']', '$']);
const SIZED_DELIM_CLOSE = {
  '\\left': '\\right',
  '\\bigl': '\\bigr',
  '\\Bigl': '\\Bigr',
  '\\biggl': '\\biggr',
  '\\Biggl': '\\Biggr',
};
const DELIM_PARTNER = {
  '(': ')',
  '[': ']',
  '|': '|',
  '{': '}',
};
const CAN_AUTOCLOSE_BEFORE = /^[\s)}\]$,.;:!?\\^_+\-*/=&|<>]?$/;

export function handlePairKey(text, selStart, selEnd, key) {
  const before = text.slice(0, selStart);
  const after = text.slice(selEnd);
  const prevChar = selStart > 0 ? text[selStart - 1] : '';
  const nextChar = selEnd < text.length ? text[selEnd] : '';
  const canAutoClose = nextChar === '' || CAN_AUTOCLOSE_BEFORE.test(nextChar);

  let backslashes = 0;
  for (let i = selStart - 1; i >= 0 && text[i] === '\\'; i--) backslashes++;
  const isPrecededByBackslash = backslashes % 2 === 1;

  // 1) Bôi đen vùng chọn rồi gõ `{`, `(`, `[`, `$` -> bọc vùng chọn
  if (selStart < selEnd && !isPrecededByBackslash && AUTO_PAIRS[key]) {
    const close = AUTO_PAIRS[key];
    const selected = text.slice(selStart, selEnd);
    const next = before + key + selected + close + after;
    return { text: next, selStart: selStart + 1, selEnd: selEnd + 1 };
  }

  if (selStart !== selEnd) return null;

  // 2) Ngoặc co giãn `\left(...\right)`, `\bigl...\bigr`...
  if (canAutoClose) {
    if (key === '{' && isPrecededByBackslash) {
      const sizedBraceMatch = /(\\(?:left|bigl|Bigl|biggl|Biggl))\s*\\$/.exec(before);
      if (sizedBraceMatch) {
        const rightCmd = SIZED_DELIM_CLOSE[sizedBraceMatch[1]];
        const closing = `${rightCmd}\\}`;
        const next = before + '{' + closing + after;
        const cursor = selStart + 1;
        return { text: next, selStart: cursor, selEnd: cursor, tabStops: [cursor + closing.length] };
      }
    }
    if (!isPrecededByBackslash && (key === '(' || key === '[' || key === '|')) {
      const sizedMatch = /(\\(?:left|bigl|Bigl|biggl|Biggl))\s*$/.exec(before);
      if (sizedMatch) {
        const rightCmd = SIZED_DELIM_CLOSE[sizedMatch[1]];
        const partner = DELIM_PARTNER[key];
        const closing = `${rightCmd}${partner}`;
        const next = before + key + closing + after;
        const cursor = selStart + 1;
        return { text: next, selStart: cursor, selEnd: cursor, tabStops: [cursor + closing.length] };
      }
    }
  }

  // 3) Cặp ngoặc LaTeX `\[|\]`, `\(|\)`, `\{|\}`
  if (isPrecededByBackslash) {
    if (canAutoClose && (key === '[' || key === '(' || key === '{')) {
      const partner = DELIM_PARTNER[key];
      const closing = `\\${partner}`;
      const next = before + key + closing + after;
      const cursor = selStart + 1;
      return { text: next, selStart: cursor, selEnd: cursor, tabStops: [cursor + closing.length] };
    }
    return null;
  }

  // 4) Nhảy qua kí tự đóng có sẵn
  if (CLOSERS.has(key) && nextChar === key) {
    if (key !== '$' || prevChar !== '') {
      return { text, selStart: selStart + 1, selEnd: selStart + 1 };
    }
  }

  // 5) Tự đóng cặp thường `{}`, `()`, `[]`, `$$`
  if (AUTO_PAIRS[key] && canAutoClose) {
    const close = AUTO_PAIRS[key];
    if (key === '$' && /[a-zA-Z0-9})\\]/.test(prevChar)) return null;
    const next = before + key + close + after;
    const cursor = selStart + 1;
    return { text: next, selStart: cursor, selEnd: cursor, tabStops: [cursor + 1] };
  }

  return null;
}

export function handlePairBackspace(text, selStart, selEnd) {
  if (selStart !== selEnd || selStart === 0 || selStart >= text.length) return null;
  const before = text.slice(0, selStart);
  const after = text.slice(selStart);

  const sizedBraceBefore = /(\\(?:left|bigl|Bigl|biggl|Biggl))\s*\\\{$/.exec(before);
  if (sizedBraceBefore) {
    const rightCmd = SIZED_DELIM_CLOSE[sizedBraceBefore[1]];
    const expectedClose = `${rightCmd}\\}`;
    if (after.startsWith(expectedClose)) {
      return {
        text: before.slice(0, -2) + after.slice(expectedClose.length),
        selStart: selStart - 2,
        selEnd: selStart - 2,
      };
    }
  }

  const sizedBefore = /(\\(?:left|bigl|Bigl|biggl|Biggl))\s*([(\[|])$/.exec(before);
  if (sizedBefore) {
    const rightCmd = SIZED_DELIM_CLOSE[sizedBefore[1]];
    const expectedClose = `${rightCmd}${DELIM_PARTNER[sizedBefore[2]]}`;
    if (after.startsWith(expectedClose)) {
      return {
        text: before.slice(0, -1) + after.slice(expectedClose.length),
        selStart: selStart - 1,
        selEnd: selStart - 1,
      };
    }
  }

  for (const [open, close] of [['\\[', '\\]'], ['\\(', '\\)'], ['\\{', '\\}']]) {
    if (before.endsWith(open) && after.startsWith(close)) {
      let bs = 0;
      for (let i = selStart - 2; i >= 0 && text[i] === '\\'; i--) bs++;
      if (bs % 2 === 1) {
        return {
          text: before.slice(0, -2) + after.slice(2),
          selStart: selStart - 2,
          selEnd: selStart - 2,
        };
      }
    }
  }

  const prev = text[selStart - 1];
  const next = text[selStart];
  if (AUTO_PAIRS[prev] === next) {
    let bs = 0;
    for (let i = selStart - 2; i >= 0 && text[i] === '\\'; i--) bs++;
    if (bs % 2 === 1) return null;
    return {
      text: text.slice(0, selStart - 1) + text.slice(selStart + 1),
      selStart: selStart - 1,
      selEnd: selStart - 1,
    };
  }
  return null;
}

export function getCompletionContext(text, cursor, manualTrigger = false) {
  const lineStart = text.lastIndexOf('\n', cursor - 1) + 1;
  const before = text.slice(lineStart, cursor);

  if (!manualTrigger) {
    for (let i = 0; i < before.length; i++) {
      if (before[i] === '%') {
        let bs = 0;
        for (let k = i - 1; k >= 0 && before[k] === '\\'; k--) bs++;
        if (bs % 2 === 0) return null;
      }
    }
  }

  const envMatch = /\\begin\{([a-zA-Z0-9*]*)$/.exec(before);
  if (envMatch) {
    const query = envMatch[1];
    const replaceStart = cursor - query.length;
    const replaceEnd = text[cursor] === '}' ? cursor + 1 : cursor;
    return { kind: 'env', replaceStart, replaceEnd, query };
  }

  const cmdMatch = /\\([a-zA-Z*]*)$/.exec(before);
  if (cmdMatch) {
    const slashIdx = before.length - cmdMatch[0].length;
    let bs = 0;
    for (let k = slashIdx - 1; k >= 0 && before[k] === '\\'; k--) bs++;
    if (bs % 2 === 1) return null;

    const query = cmdMatch[1];
    if (query.length === 0 && !manualTrigger) return null;
    return {
      kind: 'command',
      replaceStart: cursor - cmdMatch[0].length,
      replaceEnd: cursor,
      query,
    };
  }

  return null;
}

export function extractDocumentCommands(text) {
  const known = new Set(TEX_COMMANDS.map((c) => c.filterKey));
  const seen = new Set();
  const out = [];
  const re = /\\([a-zA-Z]{3,})/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const name = m[1];
    if (known.has(name) || seen.has(name)) continue;
    seen.add(name);
    out.push({
      label: `\\${name}`,
      filterKey: name,
      snippet: `\\${name}$0`,
      detail: 'Lệnh đang dùng trong bài',
      category: 'doc',
      priority: 40,
    });
    if (out.length >= 40) break;
  }
  return out;
}

function stripLatexCommentsForScan(src) {
  return src
    .split('\n')
    .map((line) => {
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '%') {
          let bs = 0;
          for (let k = i - 1; k >= 0 && line[k] === '\\'; k--) bs++;
          if (bs % 2 === 0) return line.slice(0, i);
        }
      }
      return line;
    })
    .join('\n');
}

export function extractPreambleSymbols(preambleText = '') {
  const mergedText = `${DEFAULT_APP_PREAMBLE_MACROS}\n${preambleText || ''}`;
  const clean = stripLatexCommentsForScan(mergedText);
  const envMap = new Map();
  const addEnv = (name, argCount, detail) => {
    if (!name || name.includes('@') || !/^[a-zA-Z][a-zA-Z0-9*]*$/.test(name)) return;
    if (!envMap.has(name)) {
      envMap.set(name, { name, argCount: Math.max(0, Math.min(4, argCount)), detail });
    }
  };

  let m;
  const newEnvRe = /\\(?:re)?newenvironment\*?\s*\{([a-zA-Z0-9*]+)\}\s*(?:\[(\d+)\])?(?:\[[^\]]*\])?/g;
  while ((m = newEnvRe.exec(clean)) !== null) {
    const rawCount = m[2] ? Number(m[2]) : 0;
    const hasOptDefault = /\]\s*\[/.test(m[0]);
    const mandatory = Math.max(0, hasOptDefault ? rawCount - 1 : rawCount);
    addEnv(m[1], mandatory, `Môi trường từ Preamble${mandatory > 0 ? ` (${mandatory} tham số)` : ''}`);
  }

  const tcbRe = /\\(?:newtcolorbox|DeclareTColorBox|renewtcolorbox)\s*(?:\[[^\]]*\])?\s*\{([a-zA-Z0-9*]+)\}\s*(?:\[(\d+)\])?(?:\[[^\]]*\])?/g;
  while ((m = tcbRe.exec(clean)) !== null) {
    const rawCount = m[2] ? Number(m[2]) : 0;
    const hasOptDefault = /\{\s*[a-zA-Z0-9*]+\s*\}\s*\[\d+\]\s*\[/.test(m[0]);
    const mandatory = Math.max(0, hasOptDefault ? rawCount - 1 : rawCount);
    addEnv(m[1], mandatory, `Khung tcolorbox từ Preamble${mandatory > 0 ? ` (${mandatory} tham số)` : ''}`);
  }

  const thmRe = /\\newtheorem\*?\s*\{([a-zA-Z0-9*]+)\}\s*(?:\[[^\]]*\])?\s*\{([^}\n]{0,120})\}/g;
  while ((m = thmRe.exec(clean)) !== null) {
    const plainTitle = m[2]
      .replace(/\\[a-zA-Z]+(?:\[[^\]]*\])?(?:\{[^}]*\})?/g, ' ')
      .replace(/[{}~]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    addEnv(m[1], 0, plainTitle ? `${plainTitle} (từ Preamble)` : 'Môi trường từ Preamble');
  }

  const knownCmds = new Set(TEX_COMMANDS.map((c) => c.filterKey));
  const seenCmds = new Set();
  const commands = [];
  const cmdRe = /\\(?:re|provide)?newcommand\*?\s*\{?\\([a-zA-Z@]{2,})\}?\s*(?:\[(\d+)\])?(?:\[[^\]]*\])?/g;
  while ((m = cmdRe.exec(clean)) !== null) {
    const name = m[1];
    if (name.includes('@') || knownCmds.has(name) || seenCmds.has(name)) continue;
    seenCmds.add(name);
    const rawCount = m[2] ? Number(m[2]) : 0;
    const hasOptDefault = /\[\d+\]\s*\[/.test(m[0]);
    const mandatory = Math.max(0, Math.min(4, hasOptDefault ? rawCount - 1 : rawCount));
    const argDisplay = '{}'.repeat(mandatory);
    const argSnippet = buildArgPlaceholders(mandatory, 1);
    commands.push({
      label: `\\${name}${argDisplay}`,
      filterKey: name,
      snippet: `\\${name}${argSnippet}$0`,
      detail: `Lệnh từ Preamble${mandatory > 0 ? ` (${mandatory} tham số)` : ''}`,
      category: 'doc',
      priority: 86,
    });
  }

  return {
    environments: Array.from(envMap.values()),
    commands,
  };
}

function getContextPriorityBoost(category, contextMode) {
  if (contextMode === 'exam') {
    if (category === 'exam') return 20;
    if (category === 'formula') return -12;
  } else if (contextMode === 'formula') {
    if (category === 'formula') return 22;
    if (category === 'exam') return -18;
  }
  return 0;
}

export function getFilteredCompletions(ctx, docText, options = {}) {
  if (!ctx) return [];
  const { limit = 12, preambleSymbols = null, contextMode = 'exam' } = options;
  const q = ctx.query.toLowerCase();

  if (ctx.kind === 'env') {
    const builtInNames = new Set(TEX_ENVIRONMENTS.map((e) => e.name));
    const items = [
      ...TEX_ENVIRONMENTS.map((env) => ({
        label: `\\begin{${env.name}}...\\end{${env.name}}`,
        filterKey: env.name,
        snippet: `${env.name}}\n${env.body ?? '\t$1'}\n\\end{${env.name}}$0`,
        detail: env.detail,
        category: env.category,
        priority: env.priority ?? 70,
      })),
      ...(preambleSymbols?.environments ?? [])
        .filter((env) => !builtInNames.has(env.name))
        .map((env) => {
          const argDisplay = '{}'.repeat(env.argCount);
          const argSnippet = buildArgPlaceholders(env.argCount, 1);
          const bodyStop = env.argCount + 1;
          return {
            label: `\\begin{${env.name}}${argDisplay}...\\end{${env.name}}`,
            filterKey: env.name,
            snippet: `${env.name}}${argSnippet}\n\t$${bodyStop}\n\\end{${env.name}}$0`,
            detail: env.detail,
            category: 'doc',
            priority: 88,
          };
        }),
    ];
    return items
      .map((item) => {
        const key = item.filterKey.toLowerCase();
        let score = -1;
        if (!q) score = 50;
        else if (key === q) score = 300;
        else if (key.startsWith(q)) score = 200 - (key.length - q.length);
        else if (key.includes(q)) score = 100 - key.indexOf(q);
        const effPriority = (item.priority ?? 0) + getContextPriorityBoost(item.category, contextMode);
        return { item, score: score < 0 ? -1 : score + effPriority * 0.45 };
      })
      .filter((x) => x.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.item);
  }

  const preambleCmds = preambleSymbols?.commands ?? [];
  const preambleNames = new Set(preambleCmds.map((c) => c.filterKey));
  const docCmds = extractDocumentCommands(docText).filter((c) => !preambleNames.has(c.filterKey));
  const pool = [...TEX_COMMANDS, ...preambleCmds, ...docCmds];

  return pool
    .map((item) => {
      const key = item.filterKey.toLowerCase();
      const lbl = item.label.toLowerCase();
      let score = -1;
      if (!q) score = 50;
      else if (key === q) score = 320;
      else if (key.startsWith(q)) score = 220 - Math.min(30, key.length - q.length);
      else if (lbl.startsWith(`\\${q}`)) score = 210;
      else if (key.includes(q)) score = 110 - key.indexOf(q);
      const effPriority = (item.priority ?? 0) + getContextPriorityBoost(item.category, contextMode);
      return { item, score: score < 0 ? -1 : score + effPriority * 0.45 };
    })
    .filter((x) => x.score >= 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item);
}

const ENV_TAG_RE = /\\(begin|end)\{([^\s{}\\%\r\n]*)\}/g;

function isPositionInLineComment(text, pos) {
  const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
  for (let i = lineStart; i < pos; i++) {
    if (text[i] === '%') {
      let bs = 0;
      for (let k = i - 1; k >= lineStart && text[k] === '\\'; k--) bs++;
      if (bs % 2 === 0) return true;
    }
  }
  return false;
}

export function findEnclosingEnvTag(text, rangeStart, rangeEnd) {
  if (rangeStart < 0 || rangeEnd < rangeStart || rangeEnd > text.length) return null;
  if (text.slice(rangeStart, rangeEnd).includes('\n')) return null;

  const lineStart = text.lastIndexOf('\n', rangeStart - 1) + 1;
  const nl = text.indexOf('\n', rangeEnd);
  const lineEnd = nl === -1 ? text.length : nl;
  const line = text.slice(lineStart, lineEnd);

  ENV_TAG_RE.lastIndex = 0;
  let m;
  while ((m = ENV_TAG_RE.exec(line)) !== null) {
    const tagStart = lineStart + m.index;
    if (isPositionInLineComment(text, tagStart)) continue;
    const kind = m[1];
    const name = m[2];
    const nameStart = tagStart + 1 + kind.length + 1;
    const nameEnd = nameStart + name.length;
    const tagEnd = tagStart + m[0].length;
    if (rangeStart >= nameStart && rangeEnd <= nameEnd) {
      return { kind, name, tagStart, tagEnd, nameStart, nameEnd };
    }
  }
  return null;
}

export function findMatchingEnvTag(text, tag) {
  const all = [];
  ENV_TAG_RE.lastIndex = 0;
  let m;
  while ((m = ENV_TAG_RE.exec(text)) !== null) {
    const tagStart = m.index;
    if (isPositionInLineComment(text, tagStart)) continue;
    const kind = m[1];
    const name = m[2];
    const nameStart = tagStart + 1 + kind.length + 1;
    all.push({
      kind,
      name,
      tagStart,
      tagEnd: tagStart + m[0].length,
      nameStart,
      nameEnd: nameStart + name.length,
    });
  }

  const idx = all.findIndex((t) => t.tagStart === tag.tagStart);
  if (idx === -1) return null;

  if (tag.kind === 'begin') {
    let depth = 0;
    for (let i = idx + 1; i < all.length; i++) {
      const cur = all[i];
      if (cur.name !== tag.name) continue;
      if (cur.kind === 'begin') depth++;
      else {
        if (depth === 0) return cur;
        depth--;
      }
    }
    return null;
  }

  let depth = 0;
  for (let i = idx - 1; i >= 0; i--) {
    const cur = all[i];
    if (cur.name !== tag.name) continue;
    if (cur.kind === 'end') depth++;
    else {
      if (depth === 0) return cur;
      depth--;
    }
  }
  return null;
}

export function applyCompletionItem(text, ctx, item) {
  if (ctx.kind === 'env') {
    const curTag = findEnclosingEnvTag(text, ctx.replaceStart, ctx.replaceStart + ctx.query.length);
    if (curTag && curTag.kind === 'begin') {
      const partner = findMatchingEnvTag(text, curTag);
      if (partner) {
        const newName = item.filterKey;
        const delta = newName.length - curTag.name.length;
        const firstLine = item.snippet.split('\n')[0] ?? '';
        const afterBraceIdx = firstLine.indexOf('}');
        const extraArgsSnippet = afterBraceIdx !== -1 ? firstLine.slice(afterBraceIdx + 1) : '';
        const afterTagClose = curTag.tagEnd;
        const pStart = partner.nameStart + delta;
        const pEnd = partner.nameEnd + delta;

        let updated = text.slice(0, curTag.nameStart) + newName + text.slice(curTag.nameEnd);
        updated = updated.slice(0, pStart) + newName + updated.slice(pEnd);

        const nextAfterClose = afterTagClose + delta;
        if (extraArgsSnippet) {
          const expandedArgs = expandSnippet(extraArgsSnippet, '', nextAfterClose);
          updated = updated.slice(0, nextAfterClose) + expandedArgs.inserted + updated.slice(nextAfterClose);
          return {
            text: updated,
            selStart: expandedArgs.selStart,
            selEnd: expandedArgs.selEnd,
            tabStops: expandedArgs.tabStops,
          };
        }
        return { text: updated, selStart: nextAfterClose, selEnd: nextAfterClose };
      }
    }
  }

  const indent = getLineIndent(text, ctx.replaceStart);
  const expanded = expandSnippet(item.snippet, indent, ctx.replaceStart);
  const next = text.slice(0, ctx.replaceStart) + expanded.inserted + text.slice(ctx.replaceEnd);
  return {
    text: next,
    selStart: expanded.selStart,
    selEnd: expanded.selEnd,
    tabStops: expanded.tabStops,
  };
}

function isValidPendingWrap(text, wrap) {
  return (
    wrap &&
    wrap.prefixStart >= 0 &&
    wrap.contentStart > wrap.prefixStart &&
    wrap.contentEnd >= wrap.contentStart &&
    wrap.contentEnd <= text.length &&
    text[wrap.prefixStart] === '\\'
  );
}

function formatWrappedSelectionLines(selected, baseIndent, bodyIndent) {
  const lines = selected.split('\n');
  return lines
    .map((line, idx) => {
      if (idx === 0) return line.length > 0 ? `${bodyIndent}${line}` : bodyIndent;
      if (line.length === 0) return '';
      if (baseIndent && line.startsWith(baseIndent)) {
        return `${bodyIndent}${line.slice(baseIndent.length)}`;
      }
      return `${bodyIndent}${line}`;
    })
    .join('\n');
}

export function applyPendingWrapPairKey(text, wrap, cursor, key) {
  if (!isValidPendingWrap(text, wrap)) return null;
  if (cursor < wrap.prefixStart + 1 || cursor > wrap.contentStart) return null;

  const typedPrefix = text.slice(wrap.prefixStart, cursor);
  const rawSelected = text.slice(wrap.contentStart, wrap.contentEnd);
  const trailingNl = rawSelected.endsWith('\n') ? '\n' : '';
  const selected = trailingNl ? rawSelected.slice(0, -1) : rawSelected;
  const before = text.slice(0, wrap.prefixStart);
  const after = text.slice(wrap.contentEnd);

  if (typedPrefix === '\\' && (key === '[' || key === '(' || key === '{')) {
    const partner = DELIM_PARTNER[key];
    let wrapped;
    if (key === '[' && selected.includes('\n')) {
      const indent = getLineIndent(text, wrap.prefixStart);
      const body = formatWrappedSelectionLines(selected, indent, `${indent}\t`);
      wrapped = `\\[\n${body}\n${indent}\\]`;
    } else {
      wrapped = `\\${key}${selected}\\${partner}`;
    }
    const next = before + wrapped + trailingNl + after;
    const endPos = wrap.prefixStart + wrapped.length;
    return { text: next, selStart: endPos, selEnd: endPos };
  }

  if (key === '{') {
    const sizedBraceMatch = /^(\\(?:left|bigl|Bigl|biggl|Biggl))\s*\\$/.exec(typedPrefix);
    if (sizedBraceMatch) {
      const rightCmd = SIZED_DELIM_CLOSE[sizedBraceMatch[1]];
      const wrapped = `${sizedBraceMatch[1]}\\{${selected}${rightCmd}\\}`;
      const next = before + wrapped + trailingNl + after;
      const endPos = wrap.prefixStart + wrapped.length;
      return { text: next, selStart: endPos, selEnd: endPos };
    }
  }

  if (key === '(' || key === '[' || key === '|') {
    const sizedMatch = /^(\\(?:left|bigl|Bigl|biggl|Biggl))\s*$/.exec(typedPrefix);
    if (sizedMatch) {
      const rightCmd = SIZED_DELIM_CLOSE[sizedMatch[1]];
      const partner = DELIM_PARTNER[key];
      const wrapped = `${sizedMatch[1]}${key}${selected}${rightCmd}${partner}`;
      const next = before + wrapped + trailingNl + after;
      const endPos = wrap.prefixStart + wrapped.length;
      return { text: next, selStart: endPos, selEnd: endPos };
    }
  }

  return null;
}

export function applyCompletionWithWrappedSelection(text, ctx, item, wrap) {
  if (!isValidPendingWrap(text, wrap) || ctx.replaceStart < wrap.prefixStart || ctx.replaceEnd > wrap.contentStart) {
    return applyCompletionItem(text, ctx, item);
  }

  const rawSelected = text.slice(wrap.contentStart, wrap.contentEnd);
  const trailingNl = rawSelected.endsWith('\n') ? '\n' : '';
  const selected = trailingNl ? rawSelected.slice(0, -1) : rawSelected;
  const indent = getLineIndent(text, wrap.prefixStart);
  const before = text.slice(0, wrap.prefixStart);
  const after = text.slice(wrap.contentEnd);

  if (ctx.kind === 'env') {
    const firstLine = item.snippet.split('\n')[0] ?? `${item.filterKey}}`;
    const closeBraceIdx = firstLine.indexOf('}');
    const extraArgsRaw = closeBraceIdx !== -1 ? firstLine.slice(closeBraceIdx + 1) : '';
    const envName = item.filterKey;

    const headStatic = `\\begin{${envName}}`;
    let argsInserted = '';
    let argsSelStart = -1;
    let argsSelEnd = -1;
    let argsTabStops = [];
    if (extraArgsRaw) {
      const expandedArgs = expandSnippet(extraArgsRaw, indent, wrap.prefixStart + headStatic.length);
      argsInserted = expandedArgs.inserted;
      argsSelStart = expandedArgs.selStart;
      argsSelEnd = expandedArgs.selEnd;
      argsTabStops = expandedArgs.tabStops;
    }

    const body = formatWrappedSelectionLines(selected, indent, `${indent}\t`);
    const wrapped = `${headStatic}${argsInserted}\n${body}\n${indent}\\end{${envName}}`;
    const next = before + wrapped + trailingNl + after;
    const endPos = wrap.prefixStart + wrapped.length;

    if (argsSelStart >= 0) {
      return {
        text: next,
        selStart: argsSelStart,
        selEnd: argsSelEnd,
        tabStops: [...argsTabStops, endPos],
      };
    }
    return { text: next, selStart: endPos, selEnd: endPos };
  }

  if (item.filterKey === 'begin') {
    const body = formatWrappedSelectionLines(selected, indent, `${indent}\t`);
    const wrapped = `\\begin{}\n${body}\n${indent}\\end{}`;
    const next = before + wrapped + trailingNl + after;
    const namePos = wrap.prefixStart + '\\begin{'.length;
    const endPos = wrap.prefixStart + wrapped.length;
    return { text: next, selStart: namePos, selEnd: namePos, tabStops: [endPos] };
  }

  const firstStopMatch = /\$1/.exec(item.snippet);
  if (firstStopMatch) {
    const lineStartInSnippet = item.snippet.lastIndexOf('\n', firstStopMatch.index) + 1;
    const snippetLinePrefix = item.snippet.slice(lineStartInSnippet, firstStopMatch.index);
    const bodyForStop =
      selected.includes('\n') && /^\s*$/.test(snippetLinePrefix)
        ? selected
            .split('\n')
            .map((line, idx) => {
              if (idx === 0) return line;
              if (line.length === 0) return '';
              const stripped = indent && line.startsWith(indent) ? line.slice(indent.length) : line;
              return `${indent}${snippetLinePrefix}${stripped}`;
            })
            .join('\n')
        : selected;
    const sentinel = '\uE000WRAP_SEL\uE000';
    const patchedSnippet = item.snippet.replace('$1', sentinel);
    const expanded = expandSnippet(patchedSnippet, indent, wrap.prefixStart);
    const expandedWithBody = expanded.inserted.replace(sentinel, bodyForStop);
    const shift = bodyForStop.length - sentinel.length;
    const sentinelAbsPos = wrap.prefixStart + expanded.inserted.indexOf(sentinel);

    const adjustPos = (p) => (p > sentinelAbsPos ? p + shift : p);
    const hadOtherStops = patchedSnippet.includes('$2') || patchedSnippet.includes('$0');
    const next = before + expandedWithBody + trailingNl + after;
    const endPos = wrap.prefixStart + expandedWithBody.length;

    if (!hadOtherStops) {
      return { text: next, selStart: endPos, selEnd: endPos };
    }
    return {
      text: next,
      selStart: adjustPos(expanded.selStart),
      selEnd: adjustPos(expanded.selEnd),
      tabStops: expanded.tabStops.map(adjustPos),
    };
  }

  const expanded = expandSnippet(item.snippet, indent, wrap.prefixStart);
  const next = before + expanded.inserted + selected + trailingNl + after;
  const endPos = wrap.prefixStart + expanded.inserted.length + selected.length;
  return { text: next, selStart: endPos, selEnd: endPos };
}

// --- PHÍM TẮT TEXSTUDIO ---
export const DEFAULT_SHORTCUT_MAP = {
  inlineMath: 'Ctrl+Shift+M',
  displayMath: 'Alt+Shift+M',
  commentAdd: 'Ctrl+T',
  commentRemove: 'Ctrl+U',
  toggleComment: 'Ctrl+/',
  bold: 'Ctrl+B',
  italic: 'Ctrl+I',
  underline: 'Ctrl+Shift+U',
  dfrac: 'Ctrl+Shift+F',
  dfracAlt: 'Alt+Shift+F',
  sqrt: 'Alt+Shift+S',
  environment: 'Ctrl+E',
  latexNewline: 'Ctrl+Enter',
  autocomplete: 'Ctrl+Space',
  duplicateLine: 'Ctrl+D',
  deleteLine: 'Ctrl+Shift+K',
  moveLineUp: 'Alt+ArrowUp',
  moveLineDown: 'Alt+ArrowDown',
};

const CODE_TO_KEY = {
  Space: 'Space',
  Enter: 'Enter',
  NumpadEnter: 'Enter',
  Slash: '/',
  Backslash: '\\',
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
};

const MODIFIER_KEYS = new Set(['Control', 'Shift', 'Alt', 'Meta']);

export function normalizeComboFromEvent(e) {
  if (MODIFIER_KEYS.has(e.key)) return null;

  let baseKey = '';
  const code = e.code ?? '';
  if (/^Key[A-Z]$/.test(code)) baseKey = code.slice(3);
  else if (/^Digit[0-9]$/.test(code)) baseKey = code.slice(5);
  else if (CODE_TO_KEY[code]) baseKey = CODE_TO_KEY[code];
  else if (e.key === ' ') baseKey = 'Space';
  else if (e.key.length === 1) baseKey = e.key.toUpperCase();
  else if (/^(Enter|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(e.key)) baseKey = e.key;
  else return null;

  const hasCtrl = Boolean(e.ctrlKey || e.metaKey);
  const hasAlt = Boolean(e.altKey);
  const hasShift = Boolean(e.shiftKey);
  if (!hasCtrl && !hasAlt) return null;

  const parts = [];
  if (hasCtrl) parts.push('Ctrl');
  if (hasAlt) parts.push('Alt');
  if (hasShift) parts.push('Shift');
  parts.push(baseKey);
  return parts.join('+');
}

export function matchesShortcut(e, combo) {
  if (!combo) return false;
  const normalized = normalizeComboFromEvent(e);
  return normalized !== null && normalized.toLowerCase() === combo.trim().toLowerCase();
}

// --- NHẢY GIỮA CÁC Ô THAM SỐ { } (Ctrl+→ / Ctrl+←) ---
const MATH_FORMULA_ARG_CMDS = new Set([
  'dfrac', 'frac', 'tfrac', 'cfrac', 'sqrt', 'root', 'overline', 'underline',
  'overbrace', 'underbrace', 'widehat', 'widetilde', 'vec', 'overrightarrow', 'vv',
  'overleftarrow', 'overset', 'underset', 'stackrel', 'binom', 'dbinom', 'tbinom',
  'text', 'mathrm', 'mathbf', 'mathcal', 'mathbb', 'mathit', 'mathsf', 'operatorname',
  'lim', 'sum', 'prod', 'coprod', 'int', 'iint', 'iiint', 'oint', 'bigcup', 'bigcap',
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'log', 'ln', 'lg', 'exp',
]);

const NON_FORMULA_BLOCK_CMDS = new Set([
  'begin', 'end', 'loigiai', 'item', 'section', 'subsection', 'subsubsection',
  'caption', 'label', 'ref', 'usepackage', 'documentclass', 'newcommand', 'renewcommand',
]);

function isEscapedTexChar(text, idx) {
  let backslashes = 0;
  for (let i = idx - 1; i >= 0 && text[i] === '\\'; i--) backslashes++;
  return (backslashes & 1) === 1;
}

function getPrecedingTexCommand(text, beforeIdx) {
  let i = beforeIdx - 1;
  while (i >= 0 && (text[i] === ' ' || text[i] === '\t')) i--;
  if (i < 0 || !/[a-zA-Z]/.test(text[i])) return null;
  const cmdEnd = i + 1;
  while (i >= 0 && /[a-zA-Z]/.test(text[i])) i--;
  if (i >= 0 && text[i] === '\\' && !isEscapedTexChar(text, i)) {
    return text.slice(i + 1, cmdEnd);
  }
  return null;
}

function matchTexGroupBackwardFromClose(text, closeIdx) {
  const closeChar = text[closeIdx];
  const openChar = closeChar === '}' ? '{' : '[';
  const limit = Math.max(0, closeIdx - 2000);
  let depth = 0;
  for (let i = closeIdx; i >= limit; i--) {
    const ch = text[i];
    if ((ch === '{' || ch === '}' || ch === '[' || ch === ']') && isEscapedTexChar(text, i)) continue;
    if (ch === closeChar) depth++;
    else if (ch === openChar) {
      depth--;
      if (depth === 0) return { openIdx: i, closeIdx, kind: openChar };
    }
  }
  return null;
}

function findEnclosingBraceGroup(text, pos) {
  const backLimit = Math.max(0, pos - 2000);
  let depth = 0;
  let openIdx = -1;
  for (let i = pos - 1; i >= backLimit; i--) {
    const ch = text[i];
    if ((ch === '{' || ch === '}') && isEscapedTexChar(text, i)) continue;
    if (ch === '}') depth++;
    else if (ch === '{') {
      if (depth === 0) {
        openIdx = i;
        break;
      }
      depth--;
    }
  }
  if (openIdx === -1) return null;

  const fwdLimit = Math.min(text.length, openIdx + 2000);
  let fwdDepth = 0;
  for (let i = openIdx; i < fwdLimit; i++) {
    const ch = text[i];
    if ((ch === '{' || ch === '}') && isEscapedTexChar(text, i)) continue;
    if (ch === '{') fwdDepth++;
    else if (ch === '}') {
      fwdDepth--;
      if (fwdDepth === 0) return i >= pos ? { openIdx, closeIdx: i, kind: '{' } : null;
    }
  }
  return null;
}

function findEnclosingOptionalBracketGroup(text, pos) {
  let depth = 0;
  let openIdx = -1;
  for (let i = pos - 1; i >= 0; i--) {
    const ch = text[i];
    if (ch === '\n' || ch === '\r') break;
    if ((ch === '[' || ch === ']') && isEscapedTexChar(text, i)) continue;
    if (ch === ']') depth++;
    else if (ch === '[') {
      if (depth === 0) {
        openIdx = i;
        break;
      }
      depth--;
    }
  }
  if (openIdx === -1) return null;

  let fwdDepth = 0;
  let closeIdx = -1;
  for (let i = openIdx; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\n' || ch === '\r') break;
    if ((ch === '[' || ch === ']') && isEscapedTexChar(text, i)) continue;
    if (ch === '[') fwdDepth++;
    else if (ch === ']') {
      fwdDepth--;
      if (fwdDepth === 0) {
        closeIdx = i;
        break;
      }
    }
  }
  if (closeIdx === -1 || closeIdx < pos) return null;

  const cmdBefore = getPrecedingTexCommand(text, openIdx);
  let afterClose = closeIdx + 1;
  while (afterClose < text.length && (text[afterClose] === ' ' || text[afterClose] === '\t')) afterClose++;
  const hasFollowingArg = afterClose < text.length && text[afterClose] === '{' && !isEscapedTexChar(text, afterClose);
  if (!cmdBefore && !hasFollowingArg) return null;

  return { openIdx, closeIdx, kind: '[' };
}

function findInnermostEnclosingTexGroup(text, pos) {
  const brace = findEnclosingBraceGroup(text, pos);
  const bracket = findEnclosingOptionalBracketGroup(text, pos);
  if (brace && bracket) return brace.openIdx > bracket.openIdx ? brace : bracket;
  return brace ?? bracket;
}

function skipConnectorForwardToGroup(text, fromIdx) {
  let i = fromIdx;
  while (i < text.length && (text[i] === ' ' || text[i] === '\t')) i++;
  if (i < text.length && (text[i] === '\r' || text[i] === '\n')) {
    if (text[i] === '\r') i++;
    if (text[i] === '\n') i++;
    while (i < text.length && (text[i] === ' ' || text[i] === '\t')) i++;
  }
  if (i < text.length && (text[i] === '^' || text[i] === '_')) {
    i++;
    while (i < text.length && (text[i] === ' ' || text[i] === '\t')) i++;
  }
  if (i < text.length && (text[i] === '{' || text[i] === '[') && !isEscapedTexChar(text, i)) {
    return i;
  }
  return null;
}

function findImmediatePrevSiblingGroup(text, openIdx) {
  let i = openIdx - 1;
  while (i >= 0 && (text[i] === ' ' || text[i] === '\t')) i--;
  if (i >= 0 && (text[i] === '^' || text[i] === '_')) {
    i--;
    while (i >= 0 && (text[i] === ' ' || text[i] === '\t')) i--;
  }
  if (i >= 0 && text[i] === '\n') {
    i--;
    if (i >= 0 && text[i] === '\r') i--;
    while (i >= 0 && (text[i] === ' ' || text[i] === '\t')) i--;
  }
  if (i < 0 || (text[i] !== '}' && text[i] !== ']') || isEscapedTexChar(text, i)) return null;
  const prevSpan = matchTexGroupBackwardFromClose(text, i);
  if (!prevSpan || text.slice(prevSpan.openIdx, prevSpan.closeIdx).includes('\n')) return null;
  return prevSpan;
}

function isSubOrSupGroup(text, openIdx) {
  let i = openIdx - 1;
  while (i >= 0 && (text[i] === ' ' || text[i] === '\t')) i--;
  return i >= 0 && (text[i] === '^' || text[i] === '_') && !isEscapedTexChar(text, i);
}

function isExitAllowedFormulaGroup(text, group, pos) {
  if (findImmediatePrevSiblingGroup(text, group.openIdx)) return true;
  if (isSubOrSupGroup(text, group.openIdx)) return true;
  const cmd = getPrecedingTexCommand(text, group.openIdx);
  if (!cmd) return false;
  if (MATH_FORMULA_ARG_CMDS.has(cmd)) return true;
  return !NON_FORMULA_BLOCK_CMDS.has(cmd) && pos === group.closeIdx;
}

export function findAdjacentTexField(text, pos, direction) {
  if (pos < 0 || pos > text.length) return null;

  if (direction === 'next') {
    if (pos < text.length && (text[pos] === '{' || text[pos] === '[') && !isEscapedTexChar(text, pos)) {
      if (findImmediatePrevSiblingGroup(text, pos) || isSubOrSupGroup(text, pos) || getPrecedingTexCommand(text, pos)) {
        return pos + 1;
      }
    }

    const group = findInnermostEnclosingTexGroup(text, pos);
    if (!group || text.slice(group.openIdx, group.closeIdx).includes('\n')) return null;

    const nextOpen = skipConnectorForwardToGroup(text, group.closeIdx + 1);
    if (nextOpen !== null) {
      if (text[nextOpen] === '[' && !getPrecedingTexCommand(text, group.openIdx)) {
        const afterBr = findEnclosingOptionalBracketGroup(text, nextOpen + 1);
        if (afterBr) return nextOpen + 1;
      } else {
        return nextOpen + 1;
      }
    }

    if (isExitAllowedFormulaGroup(text, group, pos)) {
      return group.closeIdx + 1;
    }
    return null;
  }

  const group = findInnermostEnclosingTexGroup(text, pos);
  if (group && !text.slice(group.openIdx, group.closeIdx).includes('\n')) {
    if (pos === group.openIdx + 1) {
      const prev = findImmediatePrevSiblingGroup(text, group.openIdx);
      if (prev) return prev.closeIdx;
    }
    return null;
  }

  if (pos > 0 && (text[pos - 1] === '}' || text[pos - 1] === ']') && !isEscapedTexChar(text, pos - 1)) {
    const justExited = matchTexGroupBackwardFromClose(text, pos - 1);
    if (
      justExited &&
      !text.slice(justExited.openIdx, justExited.closeIdx).includes('\n') &&
      isExitAllowedFormulaGroup(text, justExited, justExited.closeIdx)
    ) {
      return justExited.closeIdx;
    }
  }

  return null;
}
