import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Play,
  Star,
  Lock,
  Crown,
  Zap,
  Gift,
  Check,
  ChevronLeft,
  ChevronRight,
  ListTree,
  X,
} from 'lucide-react';
import { ARENA_STAGES, STAGE_COMPLETION_XP } from '../../constants/arenaConfig';
import { getGeneratorsForTopic } from '../../generators';
import { getCompletedNodeSet } from '../../utils/progressUtils';

// Bộ 8 dáng đường cong mượt (trong khoảng an toàn [-64, +64] để mobile & hình phụ không bị đè)
const CURVE_PRESETS = [
  // 0. S-curve kinh điển trái trước
  [0, -48, -62, -16, 46, 58, 22, -32, -52, -18, 36, 0],
  // 1. S-curve đảo chiều phải trước
  [0, 50, 64, 16, -46, -62, -22, 38, 56, 12, -40, 0],
  // 2. Nhịp zíc-zắc êm
  [0, -52, 42, -48, 52, -46, 44, -52, 42, -34, 24, 0],
  // 3. Sóng sin rộng rồi thu hẹp (phễu hội tụ)
  [0, -64, -26, 46, 62, 14, -48, -50, 26, 32, -14, 0],
  // 4. Vòng cung kép lệch phải
  [0, 38, 64, 54, 8, -42, -60, -44, 6, 50, 42, 0],
  // 5. Bậc thang trái – giữa – phải
  [0, -50, -60, 0, 56, 60, 0, -54, -42, 0, 46, 0],
  // 6. Vòng cung kép lệch trái
  [0, -38, -64, -54, -8, 42, 60, 44, -6, -50, -42, 0],
  // 7. Sóng đôi đối xứng (mở rộng ở giữa)
  [0, 44, -18, -60, -32, 36, 62, 18, -48, -28, 30, 0],
];

const TOPIC_CURVE_INDEX = {
  'g12-b1': 0,
  'g12-b11': 1,
  'g12-b12': 2,
  'g12-b13': 3,
  'g12-c4': 4,
  'g12-b14': 5,
  'g12-b15': 6,
  'g12-b16': 7,
  'g12-b17': 1,
  'g12-c5': 3,
  'g12-b18': 5,
  'g12-b19': 2,
  'g12-c6': 6,
  'g11-b22': 0,
  'g11-b23': 2,
  'g11-b24': 4,
  'g11-b25': 6,
  'g11-b26': 1,
  'g11-b27': 3,
  'g11-c7': 5,
  'g10-b15': 3,
  'g10-b16': 6,
  'g10-b17': 2,
  'g10-b18': 5,
  'g10-c6': 7,
  'g10-b19': 0,
  'g10-b20': 4,
  'g10-b21': 1,
  'g10-b22': 5,
  'g10-c7': 2,
  'g10-b23': 6,
  'g10-b24': 3,
  'g10-b25': 7,
  'g10-c8': 1,
  'g10-b26': 4,
  'g10-b27': 0,
  'g10-c9': 6,
  'g11-b28': 1,
  'g11-b29': 4,
  'g11-b30': 2,
  'g11-c8': 6,
  'g11-b31': 3,
  'g11-b32': 5,
  'g11-b33': 1,
  'g11-c9': 7,
};

function getCurveOffsetsForTopic(topicId) {
  if (!topicId) return CURVE_PRESETS[0];
  if (TOPIC_CURVE_INDEX[topicId] !== undefined) {
    return CURVE_PRESETS[TOPIC_CURVE_INDEX[topicId]];
  }
  let hash = 0;
  for (let i = 0; i < topicId.length; i += 1) {
    hash = (hash * 31 + topicId.charCodeAt(i)) % CURVE_PRESETS.length;
  }
  return CURVE_PRESETS[hash];
}

const EXTENDED_NODE_META_BY_TOPIC = {
  'g12-b1': {
    stage_1: {
      label: '1. Lý thuyết & BBT cơ bản',
      subtitle: 'Khái niệm, định lý f\'(x), bảng biến thiên & cực trị bội lẻ',
    },
    drill: {
      label: '2. Phản xạ công thức nhanh',
      subtitle: 'Công thức ad − bc, đạo hàm cấp 2, Vi-ét & hàm sơ cấp',
    },
    practice_1: {
      label: '3. Xét dấu f\'(x) & Đơn điệu',
      subtitle: 'Đọc đồ thị f\'(x), bẫy dấu ∪, hàm mũ, lôgarit & lượng giác',
    },
    practice_2: {
      label: '4. Cực trị hàm đa thức',
      subtitle: 'Bậc 3, trùng phương chữ M/W, khoảng cách & bẫy f\'(x₀) = 0',
    },
    stage_2: {
      label: '5. Bắt lỗi & Đọc BBT',
      subtitle: 'Tìm lỗi sai lời giải, quẹt Đúng/Sai & bảng biến thiên',
    },
    leapfrog: {
      label: '6. Đồ thị f\'(x), căn & ln',
      subtitle: 'Đồ thị đạo hàm, hàm |x|, căn thức, x − 2ln x & tham số m',
    },
    practice_3: {
      label: '7. Hàm phân thức 1/1 & 2/1',
      subtitle: 'Bẫy R\\{a}, chia đa thức, BBT 2 vạch & yCĐ < yCT',
    },
    stage_3: {
      label: '8. Vận dụng & Phản ví dụ',
      subtitle: 'Xếp bước, săn phản ví dụ, thực tế & đếm số cực đại',
    },
    practice_4: {
      label: '9. Tham số m & Thực tế',
      subtitle: 'Điều kiện m đồng biến, 2/3 cực trị, thuốc & lợi nhuận',
    },
    stage_4: {
      label: '10. Nâng cao & Về đích',
      subtitle: 'Tham số m nâng cao, nghiệm mẫu ngoài khoảng & logistic',
    },
  },
  'g12-b11': {
    stage_1: {
      label: '1. Lý thuyết & Tính chất cơ bản',
      subtitle: 'Định nghĩa F\'(x) = f(x), họ +C, dịch chuyển dọc & tính tuyến tính',
    },
    drill: {
      label: '2. Phản xạ bảng nguyên hàm',
      subtitle: 'Lũy thừa, 1/x, lượng giác, mũ eˣ/aˣ & mẹo dấu trừ',
    },
    practice_5: {
      label: '3. CT cơ bản: 1, x^α, 1/x², aˣ, eˣ',
      subtitle: 'Điền khuyết từng bước 5 công thức nguyên hàm cơ bản đầu bảng',
    },
    practice_6: {
      label: '4. CT cơ bản: 1/x, cos, sin, tan, cot',
      subtitle: 'Điền khuyết từng bước ln|x|, cos x, sin x, 1/cos²x & 1/sin²x',
    },
    practice_7: {
      label: '5. CT mở rộng: hàm hợp ax + b',
      subtitle: 'Điền khuyết đủ 9 công thức mở rộng có hệ số 1/a (mũ, log, LG)',
    },
    practice_1: {
      label: '6. Lũy thừa, đa thức & phân thức',
      subtitle: 'Hàm căn, ln|x|, (ax+b)ⁿ, chia tách tử & săn lỗi hệ số 1/a',
    },
    practice_2: {
      label: '7. Nguyên hàm hàm lượng giác',
      subtitle: 'sin/cos hàm hợp, tan²x, cot²x, hạ bậc cos²x & tìm C',
    },
    stage_2: {
      label: '8. Nguyên hàm hàm mũ & Tìm C',
      subtitle: 'Hàm eˣ, aᵖˣ⁺ᑫ, nhân phân phối, đồ thị qua A(0;3) & bẫy e⁰ = 1',
    },
    practice_3: {
      label: '9. Đồ thị F(x), bắt lỗi & Điều kiện',
      subtitle: 'Họ đường cong qua M, 2 nguyên hàm, ln(-x), chẵn/lẻ & tách phân thức',
    },
    stage_3: {
      label: '10. Toán thực tế & Chuyển động',
      subtitle: 'Đồ thị v(t), phanh xe, chi phí biên, bơm nước & tăng trưởng',
    },
    stage_4: {
      label: '11. Nâng cao & Về đích',
      subtitle: 'Phản ví dụ 2 nhánh, tham số m, tích eˣ/lượng giác & hàm từng khúc',
    },
  },
  'g12-b12': {
    stage_1: {
      label: '1. Lý thuyết & Tính chất tích phân',
      subtitle: 'Newton–Leibniz, diện tích hình thang cong, đảo cận & chèn cận',
    },
    drill: {
      label: '2. Phản xạ tính chất & Đổi cận',
      subtitle: 'Tích phân hằng số, tuyến tính, chèn cận & bẫy đổi dấu',
    },
    practice_5: {
      label: '3. CT cơ bản có cận: 1, x^α, 1/x², aˣ, eˣ',
      subtitle: 'Từng bước nguyên hàm → gạch thế cận → đáp số (5 CT đầu bảng)',
    },
    practice_6: {
      label: '4. CT cơ bản có cận: 1/x, lượng giác',
      subtitle: 'Từng bước ln|x|, cos x, sin x, 1/cos²x & 1/sin²x có cận',
    },
    practice_7: {
      label: '5. CT mở rộng có cận: hàm hợp ax + b',
      subtitle: 'Đủ 9 công thức mở rộng có cận & bẫy hệ số 1/a, thế cận',
    },
    practice_1: {
      label: '6. Đa thức, phân thức & hàm căn',
      subtitle: 'Lũy thừa, 1/x ra ln, √x, chia tách tử & bẫy cận dưới bằng 0',
    },
    practice_2: {
      label: '7. Tích phân lượng giác & mũ',
      subtitle: 'sin/cos, 1/cos², hạ bậc cos²x, e²ˣ, 2ˣ & bẫy e⁰ = 1',
    },
    stage_2: {
      label: '8. Đồ thị diện tích & Chèn cận',
      subtitle: 'Diện tích có dấu, đồ thị gấp khúc, |x−1| & hàm từng khúc',
    },
    practice_3: {
      label: '9. Chẵn lẻ, đổi dấu & Bắt lỗi',
      subtitle: 'Hàm lẻ = 0, hàm chẵn gấp đôi, bẫy gián đoạn & |x²−1|',
    },
    stage_3: {
      label: '10. Toán thực tế tích phân',
      subtitle: 'Lưu lượng nước, chuyển động, doanh thu/chi phí biên & nhiệt độ TB',
    },
    stage_4: {
      label: '11. Tham số m, Nâng cao & Về đích',
      subtitle: 'Phản ví dụ, tìm m, |cos x|, đối xứng eˣ & f(x)+f(2−x)',
    },
  },
  'g12-b13': {
    stage_1: {
      label: '1. Lý thuyết diện tích & Thể tích',
      subtitle: 'Công thức phẳng, thiết diện S(x), tròn xoay & bẫy dấu dưới Ox',
    },
    drill: {
      label: '2. Phản xạ thiết lập công thức',
      subtitle: 'Có π vs không π, bẫy (f−g)² vs f²−g² & diện tích thiết diện',
    },
    practice_1: {
      label: '3. Diện tích hình phẳng cơ bản',
      subtitle: 'Parabol–đường thẳng, x³ & x đối xứng, sin x, 1/x & xếp bước',
    },
    practice_2: {
      label: '4. Thể tích theo thiết diện S(x)',
      subtitle: 'Mặt cắt hình vuông, tam giác đều, tròn, chữ nhật & săn lỗi thừa π',
    },
    stage_2: {
      label: '5. Thể tích khối tròn xoay',
      subtitle: 'Quay √x, vành khăn, nón, nửa cầu, eˣ & phân biệt f²−g²',
    },
    practice_3: {
      label: '6. Đồ thị, chia đôi & Bắt lỗi',
      subtitle: 'Tách cận |x²−1|, soi lỗi trên/dưới, chia đôi bởi x = m & vành khăn',
    },
    stage_3: {
      label: '7. Toán thực tế diện tích & thể tích',
      subtitle: 'Cổng vòm parabol, lọc nhiễu bình gốm, bồn trụ, chén, cánh hoa & chỏm cầu',
    },
    stage_4: {
      label: '8. Tham số m, Nâng cao & Về đích',
      subtitle: 'Phản ví dụ (f−g)², tham số m, diện tích elip & tròn xoay nâng cao',
    },
  },
  'g12-c4': {
    stage_1: {
      label: '1. Lý thuyết & Tính chất C4',
      subtitle: 'Nguyên hàm +C, Newton–Leibniz, diện tích |f−g| & tròn xoay π',
    },
    drill: {
      label: '2. Phản xạ nhanh cả chương',
      subtitle: 'Bảng nguyên hàm, chèn/đảo cận, phân biệt π vs |·| & bẫy đạo hàm',
    },
    practice_1: {
      label: '3. Tổng hợp Nguyên hàm',
      subtitle: 'x√x, 2ˣ−1/x, lượng giác −cot x, eˣ−3e⁻ˣ, tìm C & ln(−x)',
    },
    practice_2: {
      label: '4. Tổng hợp Tích phân',
      subtitle: 'Đa thức, lượng giác, tách (x−1)/√x, |x−2| & hàm từng khúc',
    },
    stage_2: {
      label: '5. Diện tích & Đồ thị',
      subtitle: 'Đồ thị đối xứng [−2;2], hai parabol, eˣ vs x, xếp bước & bắt lỗi',
    },
    practice_3: {
      label: '6. Thể tích & Thiết diện',
      subtitle: 'Khối cầu, bán kính √(25−x²), 1−x², hình vuông, tam giác đều & vành khăn',
    },
    stage_3: {
      label: '7. Toán thực tế tổng hợp',
      subtitle: 'Gia tốc→vận tốc, đồ thị v(t), cá hồi ngược dòng, bình gốm & lưu lượng',
    },
    stage_4: {
      label: '8. Tham số m & Về đích',
      subtitle: 'Phản ví dụ, tìm m, chia đôi diện tích, gián đoạn, f(x)+f(2−x) & tối ưu',
    },
  },
  'g12-b14': {
    stage_1: {
      label: '1. Lý thuyết & VTPT cơ bản',
      subtitle: 'PT tổng quát, VTPT, điểm thuộc mp, (Oyz) & ẩn bị khuyết',
    },
    drill: {
      label: '2. Phản xạ CT & Tích có hướng',
      subtitle: 'Ghép công thức, điền vi mô A(x−x₀), khoảng cách & xoay vòng [u,v]',
    },
    practice_1: {
      label: '3. VTPT & Tích có hướng',
      subtitle: 'Tính [u,v], cùng phương = 0, bắt lỗi dấu tung độ, 3 điểm & moment lực',
    },
    practice_2: {
      label: '4. Lập PT qua điểm & Đoạn chắn',
      subtitle: 'Qua M biết n, ⊥ Oz/Ox, đoạn chắn x/a+y/b+z/c=1 & 3 điểm A,B,C',
    },
    stage_2: {
      label: '5. Vị trí tương đối: ⊥, //, Trùng',
      subtitle: 'Chứng minh ⊥, bẫy trùng nhau, cắt nhau, song song qua M & ⊥ 2 mp',
    },
    practice_3: {
      label: '6. Khoảng cách điểm & Hai mp //',
      subtitle: 'd(O,(P)), d(M,(P)), bẫy chưa đồng nhất hệ số & 2 mp cách đều',
    },
    practice_4: {
      label: '8. Toán thực tế Oxyz',
      subtitle: 'Ngôi nhà, điểm thi 3 môn, tường phòng, camera 115°, mái chóp & cối xay',
    },
    stage_3: {
      label: '7. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Quy trình 4 bước, soi lỗi trùng/đồng nhất, mp đặc biệt & lọc nhiễu',
    },
    stage_4: {
      label: '9. Tham số m & Về đích',
      subtitle: 'm vuông/song song (loại trùng), d(M)=3, hình hộp, cực trị & họ mp cố định',
    },
  },
  'g12-b15': {
    stage_1: {
      label: '1. Lý thuyết & VTCP cơ bản',
      subtitle: 'Khái niệm VTCP, đọc tham số/chính tắc, bẫy dấu, hình hộp & t=2',
    },
    drill: {
      label: '2. Phản xạ CT tham số & chính tắc',
      subtitle: 'Ghép CT, phân số chính tắc, bẫy a=0, (1−x) & điều kiện vuông góc',
    },
    practice_1: {
      label: '3. Lập PT tham số & chính tắc',
      subtitle: 'Qua điểm & VTCP, 2 điểm, song song d, vuông góc (α) & bẫy chia 0',
    },
    practice_2: {
      label: '4. Chuyển đổi & Giao mặt phẳng',
      subtitle: 'Chính tắc→tham số, bắt lỗi y−y₀, giao (Oxy)/(P) & hình chiếu vuông góc',
    },
    stage_2: {
      label: '5. Hai đường thẳng vuông góc',
      subtitle: 'u₁·u₂=0, kiểm tra ⊥ Oz, chéo vuông góc, nút giao & ⊥ cả 2 đường',
    },
    practice_3: {
      label: '6. Vị trí tương đối: //, ≡, Cắt, Chéo',
      subtitle: 'Phân biệt // vs ≡, tích hỗn tạp, giải hệ (t,s) & tìm giao điểm I',
    },
    practice_4: {
      label: '8. Toán thực tế Oxyz',
      subtitle: 'Tấm bia che tầm nhìn, 2 vật va chạm, khác mức, viên đạn & tia nắng 6 m',
    },
    stage_3: {
      label: '7. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Quy trình 4 bước, bẫy 1−y, lệch thời gian va chạm & phản ví dụ',
    },
    stage_4: {
      label: '9. Tham số m & Về đích',
      subtitle: 'm vuông/song song/cắt, mp chứa 2 đường cắt & //, đối xứng & AH min',
    },
  },
  'g12-b16': {
    stage_1: {
      label: '1. Lý thuyết: 4 CT góc & 3 CT khoảng cách',
      subtitle: 'Đục lỗ công thức góc (2 đường, đt–mp, 2 mp, nhị diện) & 3 CT khoảng cách',
    },
    drill: {
      label: '2. Phản xạ sin/cos & Trị tuyệt đối',
      subtitle: 'Ghép 7 công thức, phân biệt sin vs cos, có |·| vs không |·| & góc tù',
    },
    practice_1: {
      label: '3. Góc giữa hai đường thẳng',
      subtitle: 'Áp dụng cos(Δ,Δ\'), trục Oz, 45°/60°/90°, soi lỗi âm & hình lập phương',
    },
    practice_2: {
      label: '4. Góc giữa đường thẳng & mặt phẳng',
      subtitle: 'Áp dụng sin(Δ,(P)), (Oxy), vuông góc/song song & bẫy arccos vs arcsin',
    },
    stage_2: {
      label: '5. Góc hai mặt phẳng & Nhị diện',
      subtitle: 'cos((P),(Q)), góc với (Oxy), nhị diện [S,BD,C] tù 135° & mái nghiêng',
    },
    practice_3: {
      label: '6. Khoảng cách: Điểm–đường & Chéo nhau',
      subtitle: 'd(A,Δ), d(A,(α)) qua cặp VTCP, d(Δ₁,Δ₂) & lập phương cạnh a',
    },
    stage_3: {
      label: '7. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Quy trình 4 bước, soi lỗi sin/cos/|·|/mẫu, phản ví dụ nhị diện tù',
    },
    practice_4: {
      label: '8. Toán thực tế góc & khoảng cách',
      subtitle: 'Mái nhà 3 trụ, pin mặt trời, tia nắng, cáp treo, dây điện & hầm chui',
    },
    stage_4: {
      label: '9. Tham số m & Về đích',
      subtitle: 'm theo góc 45°/30°/60°, khoảng cách chéo nhau, góc min & hình hộp',
    },
  },
  'g12-b17': {
    stage_1: {
      label: '1. Lý thuyết & Phương trình chuẩn',
      subtitle: '(x−a)²+(y−b)²+(z−c)²=R², đọc tâm & R, điểm–mặt cầu & dạng khai triển',
    },
    drill: {
      label: '2. Phản xạ công thức & Điều kiện',
      subtitle: 'Ghép 4 CT, phân loại bậc 2/hệ số, chia −2 tìm tâm & điều kiện > 0',
    },
    practice_1: {
      label: '3. Lập PT mặt cầu: Tâm, R & ĐK',
      subtitle: 'Qua điểm, đường kính AB, tiếp xúc (P)/(Oxy) & qua giao điểm d∩(P)',
    },
    practice_2: {
      label: '4. Dạng khai triển: Tìm tâm & R',
      subtitle: 'Rút R từ d, bẫy âm/tập rỗng, bẫy hệ số 2 & tứ diện vuông OABC',
    },
    stage_2: {
      label: '5. Vị trí tương đối & Giao tuyến',
      subtitle: 'Wi-Fi, d so với R, r = √(R²−d²), tiếp diện, dây cung & 2 mặt cầu',
    },
    practice_3: {
      label: '6. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Quy trình 4 bước, soi lỗi hệ số 2/R²/dấu +, phản ví dụ & lọc nhiễu',
    },
    stage_3: {
      label: '7. Toán thực tế: Trạm 5G & Radar',
      subtitle: 'Trạm 5G, Wi-Fi, radar biên, mái vòm LED, drone & khí cầu',
    },
    stage_4: {
      label: '8. Tham số m & Về đích',
      subtitle: 'm điều kiện, R=3, tiếp xúc, IM max, đếm m nguyên & Apollonius',
    },
  },
  'g12-c5': {
    stage_1: {
      label: '1. Lý thuyết tổng hợp C5',
      subtitle: 'PT mặt phẳng, đường thẳng chính tắc, mặt cầu & bẫy khuyết ẩn',
    },
    drill: {
      label: '2. Phản xạ công thức cả chương',
      subtitle: 'Ghép 4 CT, d(M,(P)), sin/cos, d chéo nhau, ⊥/// & nhẩm tâm R',
    },
    practice_1: {
      label: '3. Tổng hợp Mặt phẳng & Khoảng cách',
      subtitle: 'Qua điểm, [u,v], đoạn chắn, 3 điểm, d(M,(P)), 2 mp // & trung trực',
    },
    practice_2: {
      label: '4. Tổng hợp Đường thẳng & Vị trí',
      subtitle: 'Qua 2 điểm, chuyển dạng, ⊥ (P), giao điểm, hình chiếu, trùng & đối xứng',
    },
    stage_2: {
      label: '5. Tổng hợp Góc & Khoảng cách',
      subtitle: 'Góc 2 đường, đt–mp, 2 mp, d(A,d), d chéo nhau, lập phương & hình hộp',
    },
    practice_3: {
      label: '6. Tổng hợp Mặt cầu & Giao tuyến',
      subtitle: 'Đường kính AB, hệ số 3, tiếp xúc, giao tuyến, tiếp diện, dây cung & OABC',
    },
    stage_3: {
      label: '7. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Quy trình 4 bước, soi lỗi đồng nhất/sin-cos/dấu d, phản ví dụ & lọc nhiễu',
    },
    practice_4: {
      label: '8. Toán thực tế tổng hợp Oxyz',
      subtitle: 'Dây cáp phòng, drone, bóng đèn pha, camera, mái hiên, radar & lọc dữ kiện',
    },
    stage_4: {
      label: '9. Tham số m & Về đích',
      subtitle: 'm ⊥/ //, R=4, đếm m nguyên, góc 60°, max d(M,(P)) & tổng hợp Về đích',
    },
  },
  'g12-b18': {
    stage_1: {
      label: '1. Lý thuyết & Định nghĩa P(A|B)',
      subtitle: 'Định nghĩa, quy tắc nhân, biến cố đối, KGM thu gọn & độc lập',
    },
    drill: {
      label: '2. Phản xạ công thức & Quy tắc nhân',
      subtitle: 'Ghép 4 CT, chia đúng mẫu số, biến cố đối & gạch công thức giả',
    },
    practice_1: {
      label: '3. Tính P(A|B) & KGM thu gọn',
      subtitle: 'So sánh P(A|B) vs P(B|A), xúc xắc, đồng xu, bài tây & công thức cộng',
    },
    practice_2: {
      label: '4. Bảng thống kê 2×2 & Sơ đồ cây',
      subtitle: 'Đọc bảng 2 chiều, máy A/B, nhánh sơ đồ cây & kiểm chứng độc lập',
    },
    stage_2: {
      label: '5. Quy tắc nhân & Không hoàn lại',
      subtitle: 'Rút bi/thẻ không hoàn lại, chính phẩm, toàn phần & 3 lần liên tiếp',
    },
    practice_3: {
      label: '6. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Quy trình 4 bước, soi lỗi mẫu số/hoàn lại/đảo chiều & lọc nhiễu',
    },
    stage_3: {
      label: '7. Toán thực tế xác suất có điều kiện',
      subtitle: 'CLB lớp, dây chuyền 2 vòng, mưa–kẹt xe, lọc email Spam & bắn bia',
    },
    stage_4: {
      label: '8. Nâng cao, Tham số & Về đích',
      subtitle: 'Tổng xúc xắc = 8, De Morgan, tham số m, 2 người con & kiểm chứng độc lập',
    },
  },
  'g12-b19': {
    stage_1: {
      label: '1. Lý thuyết: Toàn phần & Bayes',
      subtitle: 'Công thức toàn phần, Bayes rút gọn/khai triển & hỏi xuôi vs hỏi ngược',
    },
    drill: {
      label: '2. Phản xạ công thức & Sơ đồ cây',
      subtitle: 'Ghép 4 CT, tính nhanh P(B), P(A|B), P(Ā|B) & gạch công thức sai',
    },
    practice_1: {
      label: '3. Công thức xác suất toàn phần',
      subtitle: '2 phân xưởng, 2 hộp bi, 3 phân xưởng, đồng xu, dây chuyền & chuyển bi',
    },
    practice_2: {
      label: '4. Công thức Bayes (tính ngược)',
      subtitle: 'Nguồn lỗi, hộp bi, 3 nguồn, biến cố đối B̄ & truy ngược bi chuyển đi',
    },
    stage_2: {
      label: '5. Hệ đầy đủ & Sơ đồ cây 2 nhánh',
      subtitle: 'Xét nghiệm y khoa, 2 kho hàng, 2 hộp thẻ & mở rộng 3 túi',
    },
    practice_3: {
      label: '6. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Quy trình 4 bước, ngụy biện tỷ lệ nền, quên P(Ā), sai mẫu & lọc nhiễu',
    },
    stage_3: {
      label: '7. Toán thực tế Toàn phần & Bayes',
      subtitle: 'Báo cháy, lọc Spam, đội bóng, kiểm định sữa, đi học trễ & lọc dữ kiện',
    },
    stage_4: {
      label: '8. Nâng cao, Tham số & Về đích',
      subtitle: 'Tham số m, xu bịp 1 & 2 lần sấp, xét nghiệm 50%, khoanh bừa & Về đích',
    },
  },
  'g11-b18': {
    stage_1: {
      label: '1. Lý thuyết & Định nghĩa',
      subtitle: 'Mũ nguyên, mũ 0, căn bậc n, mũ hữu tỉ & điều kiện cơ số',
    },
    drill: {
      label: '2. Phản xạ công thức lũy thừa',
      subtitle: 'Ghép cặp, đổi căn–mũ, đảo phân số mũ âm & gạch bẫy cộng',
    },
    practice_1: {
      label: '3. Tính giá trị biểu thức số',
      subtitle: 'Biểu thức mũ âm, phân số, thập phân, căn bậc 3–4 & rút gọn',
    },
    practice_2: {
      label: '4. Căn bậc n & Rút gọn biểu thức',
      subtitle: 'Quy đổi căn sang mũ hữu tỉ, căn lồng nhau & hằng đẳng thức',
    },
    stage_2: {
      label: '5. So sánh lũy thừa & Điều kiện cơ số',
      subtitle: 'Đọc đồ thị hàm mũ, so sánh cùng cơ số & tìm miền của a',
    },
    practice_3: {
      label: '6. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Soi lỗi mũ, trị tuyệt đối, đảo chiều, xếp bước & lọc dữ kiện',
    },
    stage_3: {
      label: '7. Toán thực tế mũ & Tăng trưởng',
      subtitle: 'Khấu hao máy, lãi kép, vi khuẩn, phóng xạ & áp suất khí quyển',
    },
    stage_4: {
      label: '8. Nâng cao, Tham số m & Về đích',
      subtitle: 'Hệ thức 4ˣ + 4⁻ˣ, tham số m, rút gọn nâng cao & tổng đối xứng',
    },
  },
  'g11-b19': {
    stage_1: {
      label: '1. Lý thuyết & Khái niệm lôgarit',
      subtitle: 'Định nghĩa, điều kiện 0 < a ≠ 1, b > 0, lôgarit thập phân & tự nhiên',
    },
    drill: {
      label: '2. Phản xạ công thức lôgarit',
      subtitle: 'Ghép cặp tích/thương/lũy thừa/đổi cơ số & gạch bẫy cộng',
    },
    practice_1: {
      label: '3. Tính giá trị biểu thức lôgarit',
      subtitle: 'Đưa về cùng cơ số, ln(e), mũ–lôgarit & chuỗi tích rút gọn',
    },
    practice_2: {
      label: '4. Quy tắc biến đổi & Đổi cơ số',
      subtitle: 'Tách tích/thương, hạ số mũ, đổi cơ số & biểu diễn theo a, b',
    },
    stage_2: {
      label: '5. Điều kiện xác định & So sánh',
      subtitle: 'Đọc đồ thị lôgarit SVG, tìm ĐKXĐ & so sánh cơ số > 1 / (0; 1)',
    },
    practice_3: {
      label: '6. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Soi lỗi trị tuyệt đối/bẫy cộng/ĐKXĐ, xếp bước & lọc nhiễu',
    },
    stage_3: {
      label: '7. Toán thực tế: pH, Richter & Lãi kép',
      subtitle: 'Thang pH SVG, động đất Richter, âm lượng dB, bán rã & lãi kép',
    },
    stage_4: {
      label: '8. Nâng cao, Tham số m & Về đích',
      subtitle: 'Khử dây chuyền, bẫy |x|, tham số m, PT log & tổng lồng Về đích',
    },
  },
  'g11-b20': {
    stage_1: {
      label: '1. Lý thuyết: TXĐ, TGT & Tiệm cận',
      subtitle: 'Nhận dạng hàm mũ & lôgarit, TXĐ, TGT, điểm cố định & tiệm cận',
    },
    drill: {
      label: '2. Phản xạ Đồng biến & Nghịch biến',
      subtitle: 'Ghép cặp, phân loại cơ số a > 1 vs 0 < a < 1 & Đúng/Sai',
    },
    practice_1: {
      label: '3. Tìm tập xác định hàm hợp',
      subtitle: '7 bài tự luận đục lỗ: ln(x²−2x), log(4−x), mẫu số & căn thức',
    },
    practice_2: {
      label: '4. Đọc đồ thị & So sánh cơ số',
      subtitle: '3 đồ thị SVG (cắt x=1, y=1, đối xứng y=x) & tìm cơ số a, b, c',
    },
    stage_2: {
      label: '5. Giá trị & Tính đơn điệu thực hành',
      subtitle: 'Giải BPT cơ bản nhờ đơn điệu, điều kiện cơ số & hàm hợp',
    },
    practice_3: {
      label: '6. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Soi lỗi TXĐ/tiệm cận/mẫu số, xếp bước, phản ví dụ & lọc nhiễu',
    },
    stage_3: {
      label: '7. Toán thực tế: Ánh sáng, Động đất & Lãi kép',
      subtitle: 'Ánh sáng dưới nước, năng lượng Richter, lạm phát, vi khuẩn & lãi kép',
    },
    stage_4: {
      label: '8. Nâng cao, Tham số m & Về đích',
      subtitle: 'Tham số m TXĐ ℝ, đơn điệu, AN = 2AM, khoảng (1;2) & GTLN/GTNN',
    },
  },
  'g11-b21': {
    stage_1: {
      label: '1. Lý thuyết PT & BPT cơ bản',
      subtitle: 'Điều kiện có nghiệm aˣ = b, logₐx = b & quy tắc chiều BPT',
    },
    drill: {
      label: '2. Phản xạ giải nhanh cơ bản',
      subtitle: 'Ghép cặp nghiệm, loại PT vô nghiệm, giữ/đảo chiều & Đúng/Sai',
    },
    practice_1: {
      label: '3. Phương trình mũ',
      subtitle: '7 bài guided_proof: cùng cơ số, đặt nhân tử & đặt ẩn phụ t = aˣ',
    },
    practice_2: {
      label: '4. Phương trình lôgarit',
      subtitle: '7 bài guided_proof: ĐKXĐ, đưa cùng cơ số, bình phương & đổi cơ số',
    },
    stage_2: {
      label: '5. Bất phương trình mũ & lôgarit',
      subtitle: 'Đổi chiều cơ số (0;1), giao ĐKXĐ, đếm nghiệm nguyên & BPT log',
    },
    practice_3: {
      label: '6. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Soi lỗi loại nghiệm âm/ĐKXĐ/đảo chiều, xếp bước & phản ví dụ',
    },
    stage_3: {
      label: '7. Toán thực tế PT & BPT',
      subtitle: 'Lãi kép, Cacbon-14, vi khuẩn, dân số, pH, quảng cáo & khấu hao',
    },
    stage_4: {
      label: '8. Nâng cao, Tham số m & Về đích',
      subtitle: 'Tham số m có nghiệm, 2 nghiệm dương, Viète & Về đích 1D6H4-4',
    },
  },
  'g11-c6': {
    stage_1: {
      label: '1. Lý thuyết tổng hợp C6',
      subtitle: 'Điều kiện mũ/log, TXĐ, TGT, tiệm cận, điểm cố định & nghiệm cơ bản',
    },
    drill: {
      label: '2. Phản xạ nhanh cả chương',
      subtitle: 'Ghép cặp, đổi cơ số, loại bẫy cộng/trừ & giữ/đảo chiều BPT',
    },
    practice_1: {
      label: '3. Lũy thừa & Căn bậc n tổng hợp',
      subtitle: '7 bài guided_proof: mũ âm, phân số, căn lồng & bẫy so sánh',
    },
    practice_2: {
      label: '4. Lôgarit & Biến đổi cơ số',
      subtitle: '7 bài guided_proof: tính nhanh, 3^(log₉25), biểu diễn a & bẫy |a|',
    },
    stage_2: {
      label: '5. TXĐ, Đồ thị & Đơn điệu C6',
      subtitle: 'TXĐ hàm hợp, đọc 2 đồ thị SVG mũ/log & tìm cơ số qua điểm',
    },
    practice_3: {
      label: '6. PT, BPT mũ & lôgarit tổng hợp',
      subtitle: '7 bài guided_proof: đặt ẩn phụ, ĐKXĐ, giao nghiệm & đảo chiều',
    },
    stage_3: {
      label: '7. Bắt lỗi & Toán thực tế C6',
      subtitle: 'Soi lỗi sai, xếp bước, lãi kép 200tr, âm lượng dB & bán rã',
    },
    stage_4: {
      label: '8. Nâng cao, Tham số m & Về đích',
      subtitle: 'Tham số m, Viète, AM-GM với log & tổng lồng Về đích',
    },
  },
  'g11-b22': {
    stage_1: {
      label: '1. Lý thuyết góc & vuông góc',
      subtitle: 'Phạm vi [0°; 90°], định nghĩa a ⊥ b, cắt/chéo nhau & bẫy không gian',
    },
    drill: {
      label: '2. Phản xạ góc & hình lập phương',
      subtitle: 'Đổi góc tù về nhọn, cạnh vuông góc AA\', AC trên SVG & Đúng/Sai',
    },
    practice_1: {
      label: '3. Góc trong hình lập phương',
      subtitle: '7 bài guided_proof trên SVG: 0°, 45°, 60°, 90° & trung điểm MN',
    },
    stage_2: {
      label: '4. Góc trong hình chóp & tứ diện',
      subtitle: '7 bài guided_proof: S.ABCD, hình thoi, tứ diện đều & lăng trụ đứng',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Thực tế',
      subtitle: 'Soi lỗi góc 120°/song song, phản ví dụ hình lập phương & xếp bước',
    },
    stage_4: {
      label: '6. Nâng cao, Tham số m & Về đích',
      subtitle: 'Đường chéo A\'C ⊥ BC\', tứ diện OABC, hình hộp 60°, tham số m & bẫy 120°',
    },
  },
  'g11-b23': {
    stage_1: {
      label: '1. Lý thuyết d ⊥ (P) & tính chất',
      subtitle: 'Định nghĩa, dấu hiệu 2 đường cắt nhau, mặt phẳng trung trực & bẫy',
    },
    drill: {
      label: '2. Phản xạ nhận diện đường ⊥ mặt',
      subtitle: 'Bộ ba BC⊥(SAB), CD⊥(SAD), BD⊥(SAC), lập phương & lăng trụ đứng',
    },
    practice_1: {
      label: '3. Chứng minh đường ⊥ mặt (Chóp & Tứ diện)',
      subtitle: '7 bài guided_proof: hình chữ nhật, vuông, trực tâm, tứ diện cân & AH⊥SB',
    },
    stage_2: {
      label: '4. Đường ⊥ mặt trong hình hộp & ứng dụng',
      subtitle: 'Lập phương, lăng trụ đều, mặt phẳng trung trực, tứ diện đều & xếp bước',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Thực tế',
      subtitle: 'Soi lỗi thiếu cắt nhau, phản ví dụ, lọc nhiễu, cột đèn, bản lề & dây neo',
    },
    stage_4: {
      label: '6. Nâng cao, Tham số m & Về đích',
      subtitle: 'A\'C⊥(AB\'D\'), tứ diện vuông OABC, SC⊥(AMN), tham số m & SC⊥(AHK)',
    },
  },
  'g11-b24': {
    stage_1: {
      label: '1. Lý thuyết phép chiếu & góc',
      subtitle: 'Phạm vi [0°; 90°], định nghĩa (d, d\'), định lí 3 đường vuông góc & bẫy',
    },
    drill: {
      label: '2. Phản xạ hình chiếu & tỉ số',
      subtitle: 'Chiếu cạnh bên trên SVG chóp/lập phương, tan/sin & góc phụ 90° − α',
    },
    practice_1: {
      label: '3. Hình chiếu & Định lý 3 đường vuông góc',
      subtitle: 'Tính độ dài A\'B\' = AB·cos α, chứng minh SB ⊥ BC, BD ⊥ SC & xếp bước',
    },
    stage_2: {
      label: '4. Góc cạnh bên với mặt đáy',
      subtitle: '7 bài guided_proof: S.ABCD, chóp đều tâm O, S.ABC & tứ diện đều',
    },
    leapfrog: {
      label: '5. Góc với mặt bên & hình hộp',
      subtitle: '7 bài guided_proof: (SC,(SAB)), (SB,(SAC)), lập phương & lăng trụ đứng',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Thực tế',
      subtitle: 'Soi lỗi đỉnh góc/tỉ số, phản ví dụ, lọc nhiễu & cột cờ, cáp treo, dốc',
    },
    stage_4: {
      label: '7. Nâng cao, Tham số m & Về đích',
      subtitle: 'Tham số m, (SAB) ⊥ đáy, hạ đường cao phụ AH & (SA,(SBD))',
    },
  },
  'g11-b25': {
    stage_1: {
      label: '1. Lý thuyết 2 mp ⊥ & góc nhị diện',
      subtitle: 'Phạm vi [0°; 180°], dấu hiệu a ⊂ (P), a ⊥ (Q), tính chất & hình khối đặc biệt',
    },
    drill: {
      label: '2. Phản xạ cặp mặt phẳng ⊥ & hình học',
      subtitle: 'Cặp mặt ⊥ trong chóp S.ABCD, lập phương, chóp đều & chóp cụt đều',
    },
    practice_1: {
      label: '3. Chứng minh hai mặt phẳng vuông góc',
      subtitle: '7 bài guided_proof: (SBC)⊥(SAB), (SBD)⊥(SAC), tứ diện cân & 2 mặt bên ⊥ đáy',
    },
    stage_2: {
      label: '4. Góc nhị diện trong hình chóp',
      subtitle: '7 bài guided_proof: [S,BC,A], [S,CD,A], [S,BD,A], chóp đều & góc tù [S,BD,C]',
    },
    leapfrog: {
      label: '5. Góc nhị diện trong lăng trụ & chóp cụt',
      subtitle: '7 bài guided_proof: lập phương, lăng trụ đứng tam giác & chóp cụt đều',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Thực tế',
      subtitle: 'Soi lỗi góc tù/a⊥b, phản ví dụ tường kề, xếp bước, mái nhà & laptop',
    },
    stage_4: {
      label: '7. Nâng cao, Tham số m & Về đích',
      subtitle: 'Tham số m, (SAB)⊥đáy, chóp cụt tam giác đều, tứ diện đều & [B,SC,D]=120°',
    },
  },
  'g11-b26': {
    stage_1: {
      label: '1. Lý thuyết & công thức khoảng cách',
      subtitle: 'Điểm–mặt, hệ thức 1/h² = 1/a²+1/b², đổi điểm song song/tỉ lệ & chéo nhau',
    },
    drill: {
      label: '2. Phản xạ xác định đoạn vuông góc',
      subtitle: 'Đọc nhanh d trên chóp S.ABCD, lập phương, lăng trụ & loại bẫy AB, OM',
    },
    practice_1: {
      label: '3. Khoảng cách từ chân đường cao',
      subtitle: '7 bài guided_proof: d(A,(SBC)), d(A,(SBD)), đáy đều 2 nét & tứ diện vuông',
    },
    stage_2: {
      label: '4. Đổi điểm (Song song & Tỉ lệ)',
      subtitle: '7 bài guided_proof: d(D), d(O), d(C), trung điểm M, trọng tâm G & chóp đều',
    },
    leapfrog: {
      label: '5. Khoảng cách 2 đường chéo nhau',
      subtitle: '7 bài guided_proof: d(SA,BD), d(AD,SB), d(CD,SB), lập phương & hộp chữ nhật',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Thực tế',
      subtitle: 'Soi lỗi d(A)=AB / d(O)=d(A), phản ví dụ, lọc nhiễu, cái thang & phòng học',
    },
    stage_4: {
      label: '7. Nâng cao, Tham số m & Về đích',
      subtitle: 'Tham số m, (SAB)⊥đáy, chóp đều a√6/6, tứ diện đều a√2/2 & lập phương',
    },
  },
  'g11-b27': {
    stage_1: {
      label: '1. Lý thuyết & công thức thể tích',
      subtitle: 'Chóp 1/3Sh, lăng trụ Sh, hộp, chóp cụt đều, diện tích đáy & tỉ lệ k³',
    },
    drill: {
      label: '2. Phản xạ công thức & tính nhanh',
      subtitle: 'Nhẩm V, tìm ngược h = 3V/S, lập phương, tứ diện vuông & đáy thoi',
    },
    practice_1: {
      label: '3. Thể tích khối chóp cơ bản & có góc',
      subtitle: '7 bài guided_proof: đáy vuông/chữ nhật/đều/thang vuông, góc 45° & 60°',
    },
    stage_2: {
      label: '4. Lăng trụ, Hộp & Chóp cụt đều',
      subtitle: '7 bài guided_proof: lăng trụ đứng/đều, hộp chữ nhật, chóp cụt & ACB\'D\'',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Thực tế',
      subtitle: 'Soi lỗi thiếu 1/3 & lăng trụ xiên, phản ví dụ, xếp bước, bồn chứa & kim tự tháp',
    },
    stage_4: {
      label: '6. Nâng cao, Tham số m & Về đích',
      subtitle: 'Tứ diện đều, (SAB)⊥đáy, tỉ số Simson, tham số m, d = 3V/S & lăng trụ xiên',
    },
  },
  'g11-c7': {
    stage_1: {
      label: '1. Lý thuyết tổng hợp C7',
      subtitle: 'Miền giá trị 4 loại góc, dấu hiệu ⊥, song song–vuông góc, thể tích & tứ diện đều',
    },
    drill: {
      label: '2. Phản xạ nhanh trên hình khối',
      subtitle: 'Đọc nhanh góc, d, V trên chóp S.ABCD, chóp đều, lập phương & lăng trụ đứng',
    },
    practice_1: {
      label: '3. Ôn tập Góc (Đường & Nhị diện)',
      subtitle: '7 bài guided_proof: (A\'B,BC\'), (SB,CD), (SC,(ABCD)), (SA,(SBC)) & [S,BD,C]',
    },
    stage_2: {
      label: '4. Ôn tập Khoảng cách',
      subtitle: '7 bài guided_proof: d(A,(SBC)), d(A,(SBD)), đổi điểm O/G, chéo nhau & lăng trụ',
    },
    leapfrog: {
      label: '5. Ôn tập Thể tích toàn chương',
      subtitle: '7 bài guided_proof: chóp có góc, đều, lăng trụ, hộp, chóp cụt & Simson',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Thực tế',
      subtitle: 'Soi lỗi góc tù/lăng trụ, phản ví dụ, lọc nhiễu, xếp bước, cột đèn & bể nước',
    },
    stage_4: {
      label: '7. Nâng cao, Tham số m & Về đích C7',
      subtitle: 'Tham số m, (SAB)⊥đáy d(B,(SAC)), lăng trụ, chóp cụt & bộ ba tứ diện đều',
    },
  },
  'g11-b28': {
    stage_1: {
      label: '1. Lý thuyết & ký hiệu biến cố',
      subtitle: 'Hợp A∪B, giao AB, xung khắc, độc lập, De Morgan & đọc biểu đồ Ven',
    },
    drill: {
      label: '2. Phản xạ Hợp, Giao & Biểu đồ Ven',
      subtitle: 'Đọc Ven, phân loại xung khắc, biểu diễn biến cố & loại tập hợp sai',
    },
    practice_1: {
      label: '3. Liệt kê & tính P(A∪B), P(AB)',
      subtitle: '7 bài điền khuyết đếm cổ điển: xúc xắc, thẻ, xu, Ven, bảng 2×2 & tổ hợp',
    },
    stage_2: {
      label: '4. Nhận biết Biến cố độc lập',
      subtitle: 'Có/không hoàn lại, bẫy xung khắc ≠ độc lập, phản ví dụ & kiểm chứng',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi đếm lặp, xếp bước, lọc nhiễu, bảng 2×2 & bài hai xúc xắc',
    },
    stage_4: {
      label: '6. Vận dụng tổng hợp & Về đích',
      subtitle: 'Bội chung, tham số m, khảo sát lớp, độc lập, proof_gate & mạch công tắc',
    },
  },
  'g11-b29': {
    stage_1: {
      label: '1. Lý thuyết công thức cộng',
      subtitle: 'Xung khắc vs tổng quát, tìm giao P(AB), chỉ A & bất đẳng thức xác suất',
    },
    drill: {
      label: '2. Phản xạ tính nhanh hợp & giao',
      subtitle: 'Nhẩm thập phân, phân số, đọc Ven xác suất & chặn miền P(A∪B)',
    },
    practice_1: {
      label: '3. Tính xác suất bằng công thức cộng',
      subtitle: '7 bài guided_proof: lấy bi, bài Tây, chia hết, khảo sát, tìm giao & tổ hợp',
    },
    stage_2: {
      label: '4. Biến cố đối, hiệu & Biểu đồ Ven',
      subtitle: 'Đọc Ven, đúng 1 biến cố, biến cố đối, tách 3 mảnh & proof_gate Đúng/Sai',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi P>1 & bài Tây, xếp bước, lọc nhiễu, phản ví dụ & 4 màu bi',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: 'Cực trị P(AB), 2 bài tham số m, 200 KH, chọn sách, P(A)=2P(B) & proof_gate',
    },
  },
  'g11-b30': {
    stage_1: {
      label: '1. Lý thuyết công thức nhân',
      subtitle: 'P(AB)=P(A)P(B), biến cố đối, ít nhất 1 & phân biệt độc lập vs xung khắc',
    },
    drill: {
      label: '2. Phản xạ tính nhanh với sơ đồ cây',
      subtitle: 'Nhẩm thập phân, phân số, dạng ngược, đọc sơ đồ cây & loại bẫy',
    },
    practice_1: {
      label: '3. Hai & ba biến cố độc lập',
      subtitle: '7 bài guided_proof: 2 xạ thủ, An–Bình, có hoàn lại, bài Tây, 3 cầu thủ & đĩa màu',
    },
    stage_2: {
      label: '4. Phối hợp Cộng, Nhân & Biến cố đối',
      subtitle: 'Tính 2 cách, dạng ngược, kiểm chứng độc lập, 3 động cơ & proof_gate Đúng/Sai',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi không hoàn lại & cộng nhầm, xếp bước, lọc nhiễu, 2 đèn & 3 phát bắn',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: '2 bài tham số m, tìm n tối thiểu, mạch nối tiếp–song song, Vi-ét & 3 xạ thủ',
    },
  },
  'g10-b15': {
    stage_1: {
      label: '1. Lý thuyết hàm số & tính đơn điệu',
      subtitle: 'Định nghĩa duy nhất, đường thẳng đứng, ĐKXĐ, đồng biến/nghịch biến & bẫy ∪',
    },
    drill: {
      label: '2. Phản xạ đọc đồ thị & bảng giá trị',
      subtitle: 'Đọc f(x), tập giá trị, khoảng nghịch biến, tương giao y=1 & hàm tách nhánh',
    },
    practice_1: {
      label: '3. Tìm tập xác định từng bước',
      subtitle: '7 bài guided_proof: phân thức, 2 căn, căn tử/mẫu, 3 điều kiện & mẫu vô nghiệm',
    },
    stage_2: {
      label: '4. Chứng minh đơn điệu & Tập giá trị',
      subtitle: 'Chứng minh bằng định nghĩa, TGT, bài cước taxi, tham số & proof_gate đồ thị',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi căn dưới mẫu/ký hiệu ∪/sai nhánh, phản ví dụ, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: '3 bài tham số m, BĐT |A|+|B|, TXĐ hàm tách nhánh & proof_gate chốt bài',
    },
  },
  'g10-b16': {
    stage_1: {
      label: '1. Lý thuyết hàm số bậc hai',
      subtitle: 'Đỉnh, trục đối xứng, bề lõm, dạng đỉnh y=a(x−h)²+k & quy tắc dấu a, b',
    },
    drill: {
      label: '2. Phản xạ đỉnh, trục & dấu a, b, c',
      subtitle: 'Đọc dấu từ 2 đồ thị parabol, ghép trục, loại bẫy & điểm đối xứng',
    },
    practice_1: {
      label: '3. Tìm đỉnh, BBT & Tập giá trị',
      subtitle: '7 bài guided_proof: đỉnh, GTNN/GTLN trên đoạn (trong/ngoài đỉnh), giao trục & dạng đỉnh',
    },
    stage_2: {
      label: '4. Xác định công thức parabol (P)',
      subtitle: 'Từ đỉnh + 1 điểm, trục đối xứng, 2 giao điểm Ox, 3 điểm & proof_gate',
    },
    leapfrog: {
      label: '5. Toán thực tế cổng, quỹ đạo & tối ưu',
      subtitle: '7 bài guided_proof: rào 3 cạnh, ném bóng, cổng parabol, doanh thu, cầu treo & lợi nhuận',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi −x² vs (−x)²/đỉnh ngoài đoạn/−b/a, phản ví dụ, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '7. Vận dụng cao, Tham số m & Về đích',
      subtitle: '3 bài tham số m, ẩn phụ t=x²−2x, đối xứng, GTLN theo c & proof_gate chốt bài',
    },
  },
  'g10-b17': {
    stage_1: {
      label: '1. Định lí dấu tam thức bậc hai',
      subtitle: '3 trường hợp Δ, điều kiện luôn đúng ∀x, trong trái ngoài cùng & bẫy −(x−3)²≥0',
    },
    drill: {
      label: '2. Phản xạ giải nhanh BPT bậc hai',
      subtitle: 'Giải nhanh, ghép cặp, đếm nghiệm nguyên, loại bẫy & TXĐ chứa căn',
    },
    practice_1: {
      label: '3. Giải BPT bậc hai & tích–thương',
      subtitle: '7 bài guided_proof: phân số, chia số âm, vô nghiệm, phân thức, ẩn phụ t=x² & ném bóng',
    },
    stage_2: {
      label: '4. Thực tế, phân thức & hệ BPT',
      subtitle: 'Lợi nhuận, mẫu luôn dương, chuyển vế quy đồng, hệ BPT, căn mẫu & proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi ngược Δ/nhân chéo/quên a=0, phản ví dụ, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: '4 bài tham số m (có TH a=0), khử mẫu, |x²−2x|<3 & proof_gate chốt bài',
    },
  },
  'g10-b18': {
    stage_1: {
      label: '1. Lý thuyết 2 dạng phương trình căn',
      subtitle: '√f=√g, √f=g (g≥0), căn bằng số âm, nghiệm ngoại lai & bẫy √(a²)=|a|',
    },
    drill: {
      label: '2. Phản xạ giải nhanh & thử nghiệm',
      subtitle: 'Nhẩm nhanh, loại nghiệm âm theo VP, ghép cặp & √(x−1)=1−x',
    },
    practice_1: {
      label: '3. Giải từng bước 2 dạng phương trình',
      subtitle: '7 bài guided_proof: √f=√g có/không ngoại lai, √f=g & đối chiếu ĐK vế phải',
    },
    stage_2: {
      label: '4. Luyện sâu & Toán thực tế',
      subtitle: 'A=2A, bộ 3−4−5 Pythagoras, bài đi bộ bờ sông, x=3 & proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi quên thử lại/căn âm/sai (x+1)², phản ví dụ, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: '2 bài tham số m, đặt ẩn phụ t=√(...), tổng 2 căn, √(x−2)² & proof_gate chốt bài',
    },
  },
  'g10-c6': {
    stage_1: {
      label: '1. Lý thuyết tổng hợp Chương VI',
      subtitle: 'TXĐ, parabol, định lí dấu tam thức, điều kiện PT căn & phép thử đường thẳng đứng',
    },
    drill: {
      label: '2. Phản xạ đọc đồ thị & tính nhanh',
      subtitle: 'Đọc GTLN, dấu a,b,c, BPT từ đồ thị, loại nghiệm âm, đỉnh & đếm nghiệm nguyên',
    },
    practice_1: {
      label: '3. Ôn tập Hàm số, Parabol & Xét dấu',
      subtitle: '7 bài guided_proof: TXĐ căn tử/mẫu, đơn điệu, GTNN/GTLN, tìm (P) & BPT phân thức',
    },
    stage_2: {
      label: '4. Phương trình căn & Toán thực tế',
      subtitle: '2 dạng PT căn (có ngoại lai), cổng parabol, hàng rào tối ưu & ném bóng proof_gate',
    },
    leapfrog: {
      label: '5. Luyện tập phối hợp tổng hợp',
      subtitle: '7 bài guided_proof: TXĐ kết hợp BPT, PT căn, trục đối xứng, tương giao & hệ BPT',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi thiếu x≠−2/quên a=0/ngoại lai, phản ví dụ, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '7. Vận dụng cao, Tham số m & Về đích C6',
      subtitle: '3 bài tham số m, ẩn phụ căn, Vi-ét tương giao, |x²−4x+3|<3 & chốt Chương VI',
    },
  },
  'g10-b19': {
    stage_1: {
      label: '1. VTPT, VTCP & các dạng phương trình',
      subtitle: 'PTTQ, PTTS, PT đoạn chắn, đổi n↔u & đọc vectơ từ hình vẽ',
    },
    drill: {
      label: '2. Phản xạ đọc nhanh & chuyển đổi',
      subtitle: 'Điểm thuộc Δ, hệ số góc, loại điểm sai, ghép đặc trưng & PTTS tại t=2',
    },
    practice_1: {
      label: '3. Lập PTTQ & PTTS từng bước',
      subtitle: '7 bài guided_proof: qua điểm+n/u, qua 2 điểm, chuyển đổi PTTQ↔PTTS & vuông góc',
    },
    stage_2: {
      label: '4. Song song, Trung trực, Đường cao & Thực tế',
      subtitle: 'Đường song song, trung trực, đường cao AH, trung tuyến x=2, tàu thuỷ & proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi nhầm VTPT/dấu/đoạn chắn, phản ví dụ x−3=0, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: 'Điểm cố định, tham số m, Cauchy S_OAB min, cách đều, hình chiếu & đối xứng',
    },
  },
  'g10-b20': {
    stage_1: {
      label: '1. Vị trí tương đối, Góc & Khoảng cách',
      subtitle: 'Điều kiện cắt/song song/vuông góc, công thức cos(d₁,d₂) & d(M,Δ) kèm hình minh họa',
    },
    drill: {
      label: '2. Phản xạ vị trí, góc & khoảng cách',
      subtitle: 'Giao trục, d(O,d), phân biệt trùng/song song, loại góc sai & d(d₁,d₂)',
    },
    practice_1: {
      label: '3. Giải từng bước Vị trí, Góc & Khoảng cách',
      subtitle: '7 bài guided_proof: giao điểm, song song, PTTS, đồng nhất hệ số & diện tích ΔABC',
    },
    stage_2: {
      label: '4. Góc chứa căn & Toán thực tế',
      subtitle: 'Góc PTTQ–PTTS, trục căn, đường ống ngắn nhất, 2 tuyến đường & tiếp xúc proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi quên |·|/đồng nhất hệ số, phản ví dụ trùng, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: '3 bài tham số m (bẫy trùng m=−1), 2 phân giác, cách đều & bẫy đường đứng x=2',
    },
  },
  'g10-b21': {
    stage_1: {
      label: '1. Phương trình đường tròn & Tiếp tuyến',
      subtitle: 'Chính tắc, khai triển, điều kiện a²+b²−c>0, tiếp tuyến & hình vẽ minh họa',
    },
    drill: {
      label: '2. Phản xạ tâm, bán kính & nhận diện',
      subtitle: 'VTPT tiếp tuyến, R từ khai triển, tâm trên Ox, loại elip/xy & vị trí điểm',
    },
    practice_1: {
      label: '3. Lập PT đường tròn & tiếp tuyến',
      subtitle: '7 bài guided_proof: qua điểm, đường kính, tiếp xúc Δ, Δ vuông & tiếp tuyến tại M',
    },
    stage_2: {
      label: '4. Qua 3 điểm, Dây cung & Thực tế',
      subtitle: 'Qua O,A,B, vị trí Δ–(C), dây cung, Wi-Fi, tiếp tuyến // & đoạn MA proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi dấu tâm/dấu −c/quên a²+b²−c>0, phản ví dụ, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: '2 bài tham số m, R_max, tiếp tuyến ngoài (x=3), tiếp xúc ngoài & AM min/max',
    },
  },
  'g10-b22': {
    stage_1: {
      label: '1. Phương trình chính tắc 3 đường conic',
      subtitle: 'Elip, Hypebol, Parabol, hệ thức a,b,c & hình minh họa 3 đường conic',
    },
    drill: {
      label: '2. Phản xạ tiêu điểm, tiêu cự & tiệm cận',
      subtitle: 'Đọc F₁,F₂, trục thực 2a, tiêu cự 2c, tiệm cận y=±(b/a)x & tâm sai e=c/a',
    },
    practice_1: {
      label: '3. Lập phương trình chính tắc từng bước',
      subtitle: '7 bài guided_proof: xác định thông số & lập PT elip, hypebol, parabol',
    },
    stage_2: {
      label: '4. Bán kính qua tiêu & Toán thực tế',
      subtitle: 'MF₁±MF₂=2a, MF=x+p/2, vòm hầm elip, chảo parabol, tâm sai & proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi c²=a²+b²/nhầm 2p/nhầm 2c, phản ví dụ a<b, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: '2 bài tham số m, S_ΔMF₁F₂=b² (elip & hypebol), tiếp xúc parabol & qua 2 điểm',
    },
  },
  'g10-c7': {
    stage_1: {
      label: '1. Lý thuyết tổng hợp Chương VII',
      subtitle: 'Đường thẳng, góc & khoảng cách, đường tròn & 3 đường conic kèm hình minh họa',
    },
    drill: {
      label: '2. Phản xạ đọc hình & tính nhanh C7',
      subtitle: 'S_ΔOAB, IM, d(d₁,d₂), loại góc sai, tiêu điểm hypebol & nhận diện vuông góc',
    },
    practice_1: {
      label: '3. Ôn tập Đường thẳng, Góc & Khoảng cách',
      subtitle: '7 bài guided_proof: PTTQ, trung trực, vuông góc, PTTS, song song & S_ΔABC',
    },
    stage_2: {
      label: '4. Ôn tập Đường tròn & Ba đường conic',
      subtitle: 'Tâm/R, tiếp xúc Ox, tiếp tuyến, dây cung, elip, hypebol & cầu vòm proof_gate',
    },
    leapfrog: {
      label: '5. Phối hợp Đường thẳng – Đường tròn – Conic',
      subtitle: '7 bài guided_proof: giao d–(C), qua F₂, tâm A₂, Δ qua F, d(F₂, tiệm cận)=b',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Lọc nhiễu C7',
      subtitle: 'Soi lỗi quên chia −2/chuyển vế/c² hypebol, phản ví dụ b<c, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '7. Vận dụng cao, Tham số m & Về đích C7',
      subtitle: 'Điểm cố định, tiếp xúc m, elip m, dây qua tâm, cực trị d_min/d_max & chốt C7',
    },
  },
  'g10-b23': {
    stage_1: {
      label: '1. Quy tắc cộng, Nhân & Sơ đồ cây',
      subtitle: 'Phân biệt Hoặc/Và, sơ đồ hình cây bữa sáng, đếm bù & chọn đường đi',
    },
    drill: {
      label: '2. Phản xạ cộng – nhân siêu nhanh',
      subtitle: 'Mở rộng sơ đồ cây, xúc xắc, lập số có/không lặp, ghép nhanh & loại bẫy',
    },
    practice_1: {
      label: '3. Lập số tự nhiên từng bước',
      subtitle: '7 bài guided_proof: số có/không lặp, lẻ, chẵn có 0, <400, chia hết 5 & mã thẻ',
    },
    stage_2: {
      label: '4. Mật khẩu, Khứ hồi & Đếm bù',
      subtitle: 'Mã PIN kề khác, khứ hồi, ít nhất 1 số 5, phân vai, ước của 72 & proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi quên a≠0/gộp c=0/nhầm nhân, phản ví dụ {0;1;2}, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao & Đếm nâng cao',
      subtitle: 'Luôn có 0, >230, ước chẵn của 360, tô màu kề khác, chia hết 3 & mã bảo mật',
    },
  },
  'g10-b24': {
    stage_1: {
      label: '1. Phân biệt Pₙ, Aₙᵏ, Cₙᵏ & Công thức',
      subtitle: 'Công thức, bảng so sánh P₃–A₃²–C₃², A=k!·C & phân loại có/không thứ tự',
    },
    drill: {
      label: '2. Phản xạ tính nhanh Pₙ, Aₙᵏ, Cₙᵏ',
      subtitle: 'Tính 4!, A₅², C₅², đoạn thẳng C₆², vectơ A₅² & loại bẫy phân vai',
    },
    practice_1: {
      label: '3. Xếp chỗ, Chọn nhóm & Hình học',
      subtitle: '7 bài guided_proof: buộc khối, xen kẽ, ít nhất 1 nữ, tam giác, đường chéo & bắt tay',
    },
    stage_2: {
      label: '4. Bàn tròn, Hình học & Phương trình',
      subtitle: 'Bàn tròn 4!, Δ trên d₁//d₂, PT Aₙ²/Cₙ², 2 bạn không kề & đếm HCN proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi nhầm A/C, quên trừ thẳng hàng/hoán vị nội bộ, phản ví dụ k=1 & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao, Phương trình & Khe hở',
      subtitle: 'PT Cₙ¹+Cₙ²=55, 35 đường chéo, khe hở 5!·A₆³, chia sách & chọn 4 bi đủ 3 màu',
    },
  },
  'g10-b25': {
    stage_1: {
      label: '1. Công thức khai triển & Tam giác Pascal',
      subtitle: 'Số số hạng n+1, tổng 2ⁿ, tam giác Pascal n=0→5 & đan dấu',
    },
    drill: {
      label: '2. Phản xạ hệ số, dấu & tổng hệ số',
      subtitle: 'Mở rộng hàng n=6, dấu mũ lẻ, P(1) & ghép nhanh hệ số',
    },
    practice_1: {
      label: '3. Khai triển & Tìm hệ số từng bước',
      subtitle: '7 bài guided_proof: (x+2)⁴, (2x−1)⁵, (3x−2)⁴, x³y², số hạng không chứa x & P(0)',
    },
    stage_2: {
      label: '4. Ứng dụng căn, gần đúng & S_chẵn',
      subtitle: '(1+√2)⁴, (2−√3)⁴, 1,01⁴, số hạng giữa, thu gọn 3⁵ & S_chẵn proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi quên luỹ thừa hệ số/dấu/nhầm số hạng, phản ví dụ & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao & Tổng hợp tổ hợp',
      subtitle: 'Tổng/tích đa thức, hệ số max (1+2x)⁵, đếm tập con 2⁵, không chứa x & S_lẻ',
    },
  },
  'g10-c8': {
    stage_1: {
      label: '1. Lý thuyết tổng hợp Chương VIII',
      subtitle: 'Quy tắc đếm, Pₙ–Aₙᵏ–Cₙᵏ, bàn tròn, đường chéo & tam giác Pascal',
    },
    drill: {
      label: '2. Phản xạ đếm & tính nhanh C8',
      subtitle: 'C₆², A₆², P(1), tập con 2⁴, hệ số (x+1)⁴ & đường chéo lục giác',
    },
    practice_1: {
      label: '3. Ôn tập Lập số & Chọn nhóm',
      subtitle: '7 bài guided_proof: số lẻ/chẵn có 0, chọn 2 nam 2 nữ, ít nhất 1 nam & xếp sách',
    },
    stage_2: {
      label: '4. Ôn tập Nhị thức Newton & Ứng dụng',
      subtitle: '(x−2)⁵, (2x+3)⁴, không chứa x, (1+√3)⁴, 4⁴, 0,99⁴ & S_chẵn proof_gate',
    },
    leapfrog: {
      label: '5. Phối hợp Đếm – Tổ hợp – Newton',
      subtitle: '7 bài guided_proof: chọn rồi xếp, hình bình hành, PT n, tổng 2 nhị thức & ước lẻ',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Lọc nhiễu C8',
      subtitle: 'Soi lỗi b≠0/cộng thay nhân/quên 2², phản ví dụ (2x+1)⁴, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '7. Vận dụng cao & Về đích C8',
      subtitle: 'Chọn đề đủ 3 mức, khe hở 4!·A₅³, Δ không chung cạnh, tích (x+2)(1−2x)⁴ & chốt C8',
    },
  },
  'g10-b26': {
    stage_1: {
      label: '1. Không gian mẫu, Biến cố & Công thức',
      subtitle: 'Ω, biến cố đối Ā, P(A)=n(A)/n(Ω), 0≤P(A)≤1 & sơ đồ Ven xúc xắc',
    },
    drill: {
      label: '2. Phản xạ n(Ω), biến cố đối & P(A)',
      subtitle: 'P(Ā)=1−P(A), 2 xúc xắc n(Ω)=36, loại xác suất sai & số nguyên tố',
    },
    practice_1: {
      label: '3. Mô tả biến cố & Tính P(A) từng bước',
      subtitle: '7 bài guided_proof: 3 đồng xu, tổng 7, mặt kép, 2 bi đỏ, chia hết 5 & Át hoặc Bích',
    },
    stage_2: {
      label: '4. Biến cố đối & Bài toán đếm cổ điển',
      subtitle: 'Ít nhất 1 sấp/mặt 6/SP tốt, chia hết 2 hoặc 5, tích chẵn & tổng ≥10 proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi không đồng khả năng/trùng Át Bích/ngược tử mẫu, phản ví dụ & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao & Đồng khả năng',
      subtitle: 'Tổng⋮3, |a−b|=2, tổng chữ số 8, buộc khối, PT nghiệm kép Δ=0 & De Morgan',
    },
  },
  'g10-b27': {
    stage_1: {
      label: '1. Chọn công cụ đếm & Sơ đồ thực hành',
      subtitle: 'Phân biệt C, A, P, QT nhân, quy trình 4 bước, lục giác đều & lập số',
    },
    drill: {
      label: '2. Phản xạ đếm n(Ω) & n(A) nhanh',
      subtitle: 'Rút thẻ, chọn đại biểu, ghế giữa, loại xác suất >1, bàn tròn & nhẩm tổ hợp',
    },
    practice_1: {
      label: '3. Chọn bi, thẻ, sản phẩm & học sinh',
      subtitle: '7 bài guided_proof: cùng/khác màu, tổng/tích chẵn, đúng 1 lỗi & đủ nam nữ',
    },
    stage_2: {
      label: '4. Xếp người, Lập số & Hình học',
      subtitle: 'Buộc khối, khe hở, bàn tròn, lập số chẵn có 0, đa giác đều & tổng⋮3 proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi tổ hợp, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Nhầm A/C, quên a≠0, thiếu k!, phản ví dụ cùng màu, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao thực tế & Về đích',
      subtitle: '4 bi đủ 3 màu, bài Tây cùng chất, tổng 3 số chẵn, xen kẽ & chia bảng đấu',
    },
  },
  'g10-c9': {
    stage_1: {
      label: '1. Lý thuyết tổng hợp Chương IX',
      subtitle: 'P(A)=n(A)/n(Ω), biến cố đối, bao hàm – loại trừ, sơ đồ Ven & quy trình 4 bước',
    },
    drill: {
      label: '2. Phản xạ xác suất nhanh C9',
      subtitle: 'P(A) từ P(Ā), đồng xu 4 lần, tổng 2/12, loại >1, ghép n(Ω) & ngũ giác đều',
    },
    practice_1: {
      label: '3. Ôn tập Không gian mẫu & Biến cố đối',
      subtitle: '7 bài guided_proof: đồng xu 4 lần, tổng 8/<5, chia hết 3 hoặc 5 & ít nhất 1 chẵn',
    },
    stage_2: {
      label: '4. Ôn tập Chọn bi, Thẻ, Học sinh & Bài Tây',
      subtitle: 'Đúng 1 đỏ, ít nhất 1 trắng, 2 nam 1 nữ, số nguyên tố, lá hình/đỏ & 3 bi khác màu',
    },
    leapfrog: {
      label: '5. Xếp người, Lập số & Hình học C9',
      subtitle: '7 bài guided_proof: kề/không kề, bàn tròn, chia hết 5, số lẻ có 0 & lục/ngũ giác',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Lọc nhiễu C9',
      subtitle: 'Soi lỗi cộng trùng/bàn tròn 4!/số 1 nguyên tố, phản ví dụ, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '7. Vận dụng cao & Về đích C9',
      subtitle: '3 xúc xắc khác nhau, xếp sách, tích 3 số chẵn, ≥2 nữ, đường chéo qua tâm & Δ>0',
    },
  },
  'g11-c8': {
    stage_1: {
      label: '1. Lý thuyết tổng hợp C8',
      subtitle: 'Hợp, giao, xung khắc, độc lập, công thức cộng, công thức nhân & biến cố đối',
    },
    drill: {
      label: '2. Phản xạ nhanh trên Ven, Bảng & Cây',
      subtitle: 'Đọc nhanh sơ đồ Ven, bảng 2×2, sơ đồ cây, ghép công thức & loại bẫy',
    },
    practice_1: {
      label: '3. Ôn tập Hợp, Giao & Công thức cộng',
      subtitle: '7 bài guided_proof: lớp học, chia hết, tìm P(AB), đúng 1 biến cố, bi & bài Tây',
    },
    stage_2: {
      label: '4. Ôn tập Công thức nhân & Độc lập',
      subtitle: '2 xạ thủ, có hoàn lại, 3 bạn giải toán, kiểm chứng bảng 2×2, ngược & proof_gate',
    },
    leapfrog: {
      label: '5. Phối hợp Cộng, Nhân & Thực tế',
      subtitle: '7 bài guided_proof: mạch điện, 3 động cơ, 2 hộp bi, 3 ngày máy hỏng, tổ & đèn xanh',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi không hoàn lại & quên trừ giao, phản ví dụ, lọc nhiễu, xếp bước & phân loại',
    },
    stage_4: {
      label: '7. Vận dụng cao, Tham số m & Về đích C8',
      subtitle: '2 bài tham số m, tìm n tối thiểu, Vi-ét xác suất, mạch điện ngắt & proof_gate chốt chương',
    },
  },
  'g11-b31': {
    stage_1: {
      label: '1. Lý thuyết định nghĩa & ý nghĩa',
      subtitle: 'Giới hạn tỉ số số gia, dạng h→0, tiếp tuyến, v(t₀)=s\'(t₀) & khả vi ⇒ liên tục',
    },
    drill: {
      label: '2. Phản xạ nhận diện & đọc đồ thị',
      subtitle: 'Đọc f\'(1) từ tiếp tuyến, suy ngược PT, giới hạn tương đương & góc tạo bởi Ox',
    },
    practice_1: {
      label: '3. Tính đạo hàm bằng định nghĩa',
      subtitle: '7 bài guided_proof: bậc nhất, hằng, x², tam thức, x³, 1/x & √x',
    },
    stage_2: {
      label: '4. Tiếp tuyến & Ý nghĩa vật lí',
      subtitle: 'PT tiếp tuyến, song song, vuông góc, rơi tự do, dừng lại, I(t)=Q\'(t) & proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi dấu/tráo f và f\'/giới hạn một bên, phản ví dụ |x|, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: '2 bài tham số m, diện tích tiếp tuyến, ném thẳng đứng, điểm ngoài, liên hợp & chốt bài',
    },
  },
  'g11-b32': {
    stage_1: {
      label: '1. Bảng công thức đạo hàm cơ bản',
      subtitle: 'Đa thức, √x, 1/x, lượng giác, mũ/lôgarit, tích–thương, hàm hợp & (ax+b)/(cx+d)',
    },
    drill: {
      label: '2. Phản xạ tính đạo hàm nhanh',
      subtitle: 'Nhẩm nhanh đa thức, phân thức, cos(3x−1), 3^(2x), ghép cặp & loại bẫy hàm hợp',
    },
    practice_1: {
      label: '3. Quy tắc tích, thương & hàm hợp',
      subtitle: '7 bài guided_proof: (uv)\', (u/v)\', (3x−2)⁴, √u, sin³x, e^u & ln(u)',
    },
    stage_2: {
      label: '4. Giải PT, BPT đạo hàm & Tiếp tuyến',
      subtitle: 'f\'(x)=0, f\'(x)≤0, tiếp tuyến phân thức, e^(2x), ln x, tan x & proof_gate',
    },
    leapfrog: {
      label: '5. Tổng hợp lượng giác, mũ & lôgarit',
      subtitle: '7 bài guided_proof: (x−1)e^x, (ln x)/x, tan(2x−π/4), 2^(x²−x), log₂, sin²x+cos2x',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi quên u\'/sai dấu cos/đảo tử thương, phản ví dụ, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '7. Vận dụng cao, Tham số m & Về đích',
      subtitle: '2 bài tham số m, hàm hợp trừu tượng, tích nhiều nhân tử, y\'+y, k_min & chốt bài',
    },
  },
  'g11-b33': {
    stage_1: {
      label: '1. Lý thuyết đạo hàm cấp hai',
      subtitle: 'Định nghĩa [f\'(x)]\', gia tốc a(t)=s\'\'(t), đơn vị m/s², sin/cos, e^(kx) & phân biệt cấp',
    },
    drill: {
      label: '2. Phản xạ tính nhanh y\'\'',
      subtitle: 'Đa thức, x⁵, sin(2x), cos(3x−1), ghép e^(−2x)/ln x/1/x, loại bẫy & gia tốc',
    },
    practice_1: {
      label: '3. Tính y\'\' từng bước',
      subtitle: '7 bài guided_proof: bậc 4, 1/(x−2), phân thức, √(2x+1), ln(3x+2), (2x−1)⁴ & sin²x',
    },
    stage_2: {
      label: '4. Gia tốc tức thời & PT y\'\' = 0',
      subtitle: 'Chuyển động bậc 3, v tại a=0, phanh xe, giải y\'\'=0/y\'\'<0, dao động & proof_gate',
    },
    stage_3: {
      label: '5. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi nhầm (y\')²/quên u\' lần 2/thay số sớm, phản ví dụ, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '6. Vận dụng cao, Tham số m & Về đích',
      subtitle: '2 bài tham số m, y\'\'+4y=0, xe^x, ln(x²+1), đạo hàm hàm ẩn & proof_gate chốt bài',
    },
  },
  'g11-c9': {
    stage_1: {
      label: '1. Lý thuyết tổng hợp C9',
      subtitle: 'Định nghĩa, khả vi ⇒ liên tục, hàm hợp, lượng giác, mũ–lôgarit & s → v → a',
    },
    drill: {
      label: '2. Phản xạ nhanh cả chương',
      subtitle: 'Đọc đồ thị tiếp tuyến, phân thức, sin(2x)+cos(2x), ghép cấp 1–2 & loại bẫy',
    },
    practice_1: {
      label: '3. Định nghĩa & Quy tắc tính đạo hàm',
      subtitle: '7 bài guided_proof: định nghĩa, tích, thương, √u, cos²(2x), (2x+1)e^(−x) & ln(u/v)',
    },
    stage_2: {
      label: '4. Tiếp tuyến toàn diện',
      subtitle: 'Tại x₀, song song, vuông góc, diện tích ΔOAB, điểm ngoài, ln(x²+1) & proof_gate',
    },
    leapfrog: {
      label: '5. Đạo hàm cấp hai & Thực tế',
      subtitle: '7 bài guided_proof: y\'\' phân thức, gia tốc, v_max, I(t)=Q\'(t), con lắc & hãm phanh',
    },
    stage_3: {
      label: '6. Bắt lỗi, Phản ví dụ & Lọc nhiễu',
      subtitle: 'Soi lỗi quên u\'/nhầm (y\')²/tráo (x₀,y₀), phản ví dụ, lọc nhiễu & xếp bước',
    },
    stage_4: {
      label: '7. Vận dụng cao, Tham số m & Về đích C9',
      subtitle: '2 bài tham số m, hàm hợp trừu tượng, tích 5 nhân tử, y\'\'−y\'−2y, k_max & chốt chương',
    },
  },
  'g12-c6': {
    stage_1: {
      label: '1. Lý thuyết tổng hợp C6',
      subtitle: 'Định nghĩa, quy tắc nhân, toàn phần, Bayes, độc lập & xung khắc',
    },
    drill: {
      label: '2. Phản xạ nhanh cả chương',
      subtitle: 'Ghép 4 CT, tính nhanh P(B), P(A|B), P(Ā|B) & gạch bẫy sai',
    },
    practice_1: {
      label: '3. Xác suất ĐK & Bảng 2×2',
      subtitle: 'Bảng 120 HS, kiểm chứng độc lập, công thức cộng, xúc xắc & De Morgan',
    },
    practice_2: {
      label: '4. Toàn phần & Sơ đồ cây',
      subtitle: '2 nguồn linh kiện, 2 hộp bi, 3 nguồn, taxi, câu dễ/khó & chuyển bi',
    },
    stage_2: {
      label: '5. Tổng hợp Công thức Bayes',
      subtitle: 'Truy ngược M₁, nguồn B, hộp 2, nhóm khó, phỏng vấn, chuyển bi & xe điện',
    },
    practice_3: {
      label: '6. Bắt lỗi, Xếp bước & Phản ví dụ',
      subtitle: 'Quy trình 4 bước, soi lỗi mẫu số/trọng số/không hoàn lại & lọc nhiễu',
    },
    stage_3: {
      label: '7. Toán thực tế tổng hợp C6',
      subtitle: 'Cảm cúm–sốt, trà sữa 5 sao, tín dụng, kiểm định áo, phạt đền & giao hàng',
    },
    stage_4: {
      label: '8. Nâng cao, Tham số & Về đích',
      subtitle: 'Tham số m, 3 thẻ Bertrand, 2 lần tung xu, đoán trắc nghiệm & Về đích',
    },
  },
};

const PRACTICE_MODULE_META = {
  practice_1: {
    label: 'Chuyên đề 1',
    subtitle: 'Luyện tập kỹ năng trọng tâm',
    xp: STAGE_COMPLETION_XP,
    icon: 'star',
  },
  practice_2: {
    label: 'Chuyên đề 2',
    subtitle: 'Luyện tập kỹ năng trọng tâm',
    xp: STAGE_COMPLETION_XP,
    icon: 'star',
  },
  practice_3: {
    label: 'Chuyên đề 3',
    subtitle: 'Luyện tập kỹ năng trọng tâm',
    xp: STAGE_COMPLETION_XP,
    icon: 'star',
  },
  practice_4: {
    label: 'Chuyên đề 4',
    subtitle: 'Vận dụng tham số & thực tế',
    xp: STAGE_COMPLETION_XP,
    icon: 'star',
  },
  practice_5: {
    label: 'CT cơ bản (nhóm 1)',
    subtitle: 'Điền khuyết từng bước 5 công thức đầu bảng',
    xp: STAGE_COMPLETION_XP,
    icon: 'star',
  },
  practice_6: {
    label: 'CT cơ bản (nhóm 2)',
    subtitle: 'Điền khuyết từng bước ln|x| & lượng giác',
    xp: STAGE_COMPLETION_XP,
    icon: 'star',
  },
  practice_7: {
    label: 'CT mở rộng (ax + b)',
    subtitle: 'Điền khuyết từng bước đủ 9 công thức hàm hợp',
    xp: STAGE_COMPLETION_XP,
    icon: 'star',
  },
};

function MathPropArt({ variant = 'protractor' }) {
  if (variant === 'protractor') {
    return (
      <svg viewBox="0 0 132 108" className="arena-path-art arena-prop-svg" aria-hidden="true">
        <ellipse cx="66" cy="92" rx="48" ry="8" className="art-fill-shadow" />
        {/* Wooden / cream protractor body */}
        <path
          d="M16 78 A50 50 0 0 1 116 78 Z"
          className="art-fill-secondary"
        />
        <path
          d="M34 78 A32 32 0 0 1 98 78 Z"
          className="art-fill-bg"
        />
        <rect x="12" y="75" width="108" height="12" rx="6" className="art-fill-primary" />
        <rect x="12" y="81" width="108" height="6" rx="3" className="art-fill-accent" />
        {/* Tick marks */}
        <line x1="66" y1="31" x2="66" y2="43" className="art-stroke-ink" strokeWidth="3" strokeLinecap="round" />
        <line x1="42" y1="38" x2="48" y2="48" className="art-stroke-ink" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="90" y1="38" x2="84" y2="48" className="art-stroke-ink" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="26" y1="54" x2="35" y2="60" className="art-stroke-ink" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="106" y1="54" x2="97" y2="60" className="art-stroke-ink" strokeWidth="2.4" strokeLinecap="round" />
        {/* Angle needle accent */}
        <line x1="66" y1="75" x2="92" y2="44" className="art-stroke-gold" strokeWidth="3" strokeLinecap="round" />
        <circle cx="66" cy="75" r="5.5" className="art-fill-gold" />
        <circle cx="66" cy="75" r="2.2" className="art-fill-bg" />
      </svg>
    );
  }

  if (variant === 'compass') {
    return (
      <svg viewBox="0 0 124 120" className="arena-path-art arena-prop-svg" aria-hidden="true">
        <ellipse cx="62" cy="108" rx="38" ry="7" className="art-fill-shadow" />
        {/* Dashed guide arc drawn by compass */}
        <path
          d="M22 92 A42 42 0 0 1 102 92"
          fill="none"
          className="art-stroke-soft"
          strokeWidth="2.5"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />
        {/* Compass legs */}
        <path d="M56 32 L34 94 L42 97 L63 36 Z" className="art-fill-slate" />
        <path d="M68 32 L90 94 L82 97 L61 36 Z" className="art-fill-slate-light" />
        {/* Metal needle tips */}
        <polygon points="34,94 42,97 32,106" className="art-fill-primary" />
        <polygon points="82,97 90,94 92,106" className="art-fill-gold" />
        {/* Crossbar */}
        <rect x="40" y="64" width="44" height="7" rx="3.5" className="art-fill-secondary" />
        <circle cx="62" cy="67.5" r="4" className="art-fill-gold" />
        {/* Top hinge & handle */}
        <rect x="57" y="10" width="10" height="16" rx="5" className="art-fill-accent" />
        <circle cx="62" cy="32" r="11" className="art-fill-primary" />
        <circle cx="62" cy="32" r="5" className="art-fill-secondary" />
      </svg>
    );
  }

  if (variant === 'calculator') {
    return (
      <svg viewBox="0 0 120 124" className="arena-path-art arena-prop-svg" aria-hidden="true">
        <ellipse cx="60" cy="112" rx="40" ry="7" className="art-fill-shadow" />
        <g transform="rotate(-6 60 60)">
          {/* Tactile shadow body */}
          <rect x="26" y="18" width="68" height="90" rx="14" className="art-fill-accent" />
          <rect x="26" y="12" width="68" height="90" rx="14" className="art-fill-primary" />
          {/* Screen */}
          <rect x="34" y="22" width="52" height="24" rx="6" className="art-fill-screen" />
          <text
            x="80"
            y="38"
            textAnchor="end"
            className="art-fill-screen-text"
            fontSize="12"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            f'(x)=0
          </text>
          {/* Key grid */}
          <rect x="35" y="54" width="13" height="11" rx="3.5" className="art-fill-secondary" />
          <rect x="53" y="54" width="13" height="11" rx="3.5" className="art-fill-secondary" />
          <rect x="71" y="54" width="14" height="11" rx="3.5" className="art-fill-gold" />

          <rect x="35" y="70" width="13" height="11" rx="3.5" className="art-fill-secondary" />
          <rect x="53" y="70" width="13" height="11" rx="3.5" className="art-fill-secondary" />
          <rect x="71" y="70" width="14" height="11" rx="3.5" className="art-fill-sage" />

          <rect x="35" y="85" width="31" height="10" rx="3.5" className="art-fill-secondary" />
          <rect x="71" y="85" width="14" height="10" rx="3.5" className="art-fill-highlight" />
        </g>
      </svg>
    );
  }

  if (variant === 'trophy') {
    return (
      <svg viewBox="0 0 124 120" className="arena-path-art arena-prop-svg" aria-hidden="true">
        <ellipse cx="62" cy="108" rx="38" ry="7" className="art-fill-shadow" />
        {/* Handles */}
        <path
          d="M34 32 C16 32, 16 58, 36 58"
          fill="none"
          className="art-stroke-gold"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M90 32 C108 32, 108 58, 88 58"
          fill="none"
          className="art-stroke-gold"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        {/* Cup body */}
        <path d="M32 22 H92 V46 C92 66 78 76 62 76 C46 76 32 66 32 46 Z" className="art-fill-gold" />
        {/* Specular shine */}
        <path d="M40 28 H48 V48 C48 56 50 61 53 65 C44 61 40 54 40 46 Z" className="art-fill-highlight" opacity="0.7" />
        {/* Star emblem */}
        <polygon
          points="62,33 65.5,41 74,41.6 67.5,47.2 69.5,55.5 62,51 54.5,55.5 56.5,47.2 50,41.6 58.5,41"
          className="art-fill-secondary"
        />
        {/* Stem & base */}
        <rect x="55" y="75" width="14" height="14" rx="3" className="art-fill-gold-dark" />
        <rect x="40" y="88" width="44" height="9" rx="4" className="art-fill-primary" />
        <rect x="34" y="96" width="56" height="9" rx="4" className="art-fill-accent" />
      </svg>
    );
  }

  // Default: refined 3D stepping cubes illustration
  return (
    <svg viewBox="0 0 128 112" className="arena-path-art arena-prop-svg" aria-hidden="true">
      <ellipse cx="64" cy="98" rx="46" ry="8" className="art-fill-shadow" />
      {/* Left sage cube */}
      <polygon points="18,68 44,54 70,68 44,82" className="art-fill-cube-top" />
      <polygon points="18,68 44,82 44,96 18,82" className="art-fill-cube-left" />
      <polygon points="44,82 70,68 70,82 44,96" className="art-fill-cube-right" />
      {/* Right amber cube */}
      <polygon points="56,52 84,38 110,52 84,66" className="art-fill-cube-top-alt" />
      <polygon points="56,52 84,66 84,84 56,70" className="art-fill-cube-left-alt" />
      <polygon points="84,66 110,52 110,70 84,84" className="art-fill-cube-right-alt" />
      {/* Top burgundy milestone cube */}
      <polygon points="40,34 64,21 88,34 64,47" className="art-fill-primary" />
      <polygon points="40,34 64,47 64,63 40,50" className="art-fill-accent" />
      <polygon points="64,47 88,34 88,50 64,63" className="art-fill-cube-right" />
      <circle cx="64" cy="34" r="6" className="art-fill-highlight" />
    </svg>
  );
}

function MathCompanionArt({ variant = 'blocks', locked = false }) {
  return (
    <div className={locked ? 'is-locked' : ''}>
      <MathPropArt variant={variant} />
    </div>
  );
}

function ChestIcon({ opened = false, locked = false }) {
  return (
    <svg
      viewBox="0 0 64 56"
      width="42"
      height="36"
      className={`arena-chest-svg ${opened ? 'is-opened' : ''} ${locked ? 'is-locked' : ''}`}
      aria-hidden="true"
    >
      <rect x="6" y="22" width="52" height="28" rx="6" className="chest-body" />
      <rect x="6" y="10" width="52" height="16" rx="6" className="chest-lid" />
      <rect x="6" y="23" width="52" height="5" className="chest-band" />
      <rect x="26" y="19" width="12" height="13" rx="3" className="chest-latch" />
      <circle cx="32" cy="25" r="2.2" className="chest-keyhole" />
    </svg>
  );
}

export default function ArenaLessonPath({
  grade,
  chapter,
  topic,
  prevTopic,
  nextTopic,
  contentFocus,
  questions = [],
  masteryMap = {},
  dailyStageClaims = {},
  onOpenSidebar,
  onSelectTopic,
  onStartTopicStage,
  onStartFormulaDrill,
  onStartLeapfrog,
  onStartPracticeModule,
}) {
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const pathNodesRef = useRef(null);
  const [pathMetrics, setPathMetrics] = useState({ topicId: null, width: 0, height: 0, points: [] });

  const nodeOffsets = useMemo(
    () => getCurveOffsetsForTopic(topic?.topicId),
    [topic?.topicId]
  );

  // Đóng thẻ pop-up khi đổi bài
  useEffect(() => {
    setSelectedNodeId(null);
  }, [topic?.topicId]);

  const tMastery = masteryMap[topic?.topicId] || {
    unlocked_stage: 1,
    mastery_percent: 0,
    has_master_crown: false,
    completed_stages: [],
  };
  const unlockedStage = tMastery.unlocked_stage || 1;
  const completedSet = useMemo(
    () => new Set(tMastery.completed_stages || []),
    [tMastery.completed_stages]
  );

  const countQuestions = (stage) =>
    questions.filter(
      (q) =>
        q.topic_id === topic?.topicId &&
        Number(q.stage) === Number(stage) &&
        (!q.metadata?.node_role || q.metadata.node_role === 'stage') &&
        q.status === 'published' &&
        (contentFocus === 'all' || q.metadata?.content_focus === contentFocus)
    ).length;

  const countByRole = (role) =>
    questions.filter(
      (q) =>
        q.topic_id === topic?.topicId &&
        q.metadata?.node_role === role &&
        q.status === 'published'
    ).length;

  const drillQuestionCount = countByRole('drill');
  const leapQuestionCount = countByRole('leapfrog');
  const p1Count = countByRole('practice_1');
  const p2Count = countByRole('practice_2');
  const p3Count = countByRole('practice_3');
  const p4Count = countByRole('practice_4');
  const p5Count = countByRole('practice_5');
  const p6Count = countByRole('practice_6');
  const p7Count = countByRole('practice_7');
  const hasExtendedPack = p1Count + p2Count + p3Count + p4Count + p5Count + p6Count + p7Count > 0;
  const completedNodeSet = useMemo(
    () => getCompletedNodeSet(tMastery, hasExtendedPack),
    [tMastery, hasExtendedPack]
  );

  const hasGenerators = topic
    ? getGeneratorsForTopic(topic.topicId, topic.generatorIds).length > 0
    : false;

  const pathNodes = useMemo(() => {
    if (!topic) return [];
    const s1 = ARENA_STAGES[0];
    const s2 = ARENA_STAGES[1];
    const s3 = ARENA_STAGES[2];
    const s4 = ARENA_STAGES[3];

    const s1Count = countQuestions(1);
    const s2Count = countQuestions(2);
    const s3Count = countQuestions(3);
    const s4Count = countQuestions(4);

    const topicMetaLabels = EXTENDED_NODE_META_BY_TOPIC[topic.topicId] || {};

    const makePracticeNode = (role, count, fallbackLabel) => {
      const base = PRACTICE_MODULE_META[role];
      const custom = topicMetaLabels[role];
      const label = custom?.label || fallbackLabel || base.label;
      return {
        id: role,
        kind: 'stage',
        stage: role === 'practice_4' ? 3 : 2,
        label,
        subtitle: custom?.subtitle || base.subtitle,
        xp: base.xp,
        countText: `${count} câu riêng`,
        isUnlocked: true,
        isDone: completedNodeSet.has(role),
        icon: base.icon,
        action: () =>
          onStartPracticeModule
            ? onStartPracticeModule(topic, role, label, role === 'practice_4' ? 3 : 2)
            : onStartTopicStage(topic, 2),
      };
    };

    const nodes = hasExtendedPack
      ? [
          {
            id: 'stage-1',
            kind: 'stage',
            stage: 1,
            label: topicMetaLabels.stage_1?.label || `1. ${s1.label}`,
            subtitle: topicMetaLabels.stage_1?.subtitle || s1.subtitle,
            xp: s1.xpBase,
            countText: s1Count > 0 ? `${s1Count} câu` : 'Sinh tự động',
            isUnlocked: true,
            isDone: completedNodeSet.has('stage-1'),
            icon: 'play',
            action: () => onStartTopicStage(topic, 1, topicMetaLabels.stage_1?.label || `1. ${s1.label}`),
          },
          {
            id: 'formula-drill',
            kind: 'drill',
            stage: 1,
            label:
              topicMetaLabels.drill?.label ||
              (hasGenerators ? '2. Luyện công thức' : '2. Ôn phản xạ nhanh'),
            subtitle:
              topicMetaLabels.drill?.subtitle ||
              'Bộ câu hỏi phản xạ riêng, không trùng bài 1',
            xp: STAGE_COMPLETION_XP,
            countText: drillQuestionCount > 0 ? `${drillQuestionCount} câu riêng` : '7 câu nhanh',
            isUnlocked: true,
            isDone: completedNodeSet.has('formula-drill'),
            icon: 'zap',
            action: () =>
              onStartFormulaDrill(
                topic,
                Math.min(3, unlockedStage),
                topicMetaLabels.drill?.label ||
                  (hasGenerators ? '2. Luyện công thức' : '2. Ôn phản xạ nhanh')
              ),
          },
          ...(p5Count > 0 ? [makePracticeNode('practice_5', p5Count, '3. CT cơ bản (nhóm 1)')] : []),
          ...(p6Count > 0 ? [makePracticeNode('practice_6', p6Count, '4. CT cơ bản (nhóm 2)')] : []),
          ...(p7Count > 0 ? [makePracticeNode('practice_7', p7Count, '5. CT mở rộng (ax + b)')] : []),
          ...(p1Count > 0 ? [makePracticeNode('practice_1', p1Count, '3. Chuyên đề 1')] : []),
          ...(p2Count > 0 ? [makePracticeNode('practice_2', p2Count, '4. Chuyên đề 2')] : []),
          {
            id: 'stage-2',
            kind: 'stage',
            stage: 2,
            label: topicMetaLabels.stage_2?.label || `5. ${s2.label}`,
            subtitle: topicMetaLabels.stage_2?.subtitle || s2.subtitle,
            xp: s2.xpBase,
            countText: s2Count > 0 ? `${s2Count} câu` : 'Sinh tự động',
            isUnlocked: true,
            isDone: completedNodeSet.has('stage-2'),
            icon: 'star',
            action: () => onStartTopicStage(topic, 2, topicMetaLabels.stage_2?.label || `5. ${s2.label}`),
          },
          ...(leapQuestionCount > 0
            ? [
                {
                  id: 'chest-leap',
                  kind: 'stage',
                  stage: 3,
                  label: topicMetaLabels.leapfrog?.label || '6. Tổng hợp vận dụng',
                  subtitle:
                    topicMetaLabels.leapfrog?.subtitle ||
                    'Thử sức bộ 7 câu phản xạ sắc bén riêng biệt',
                  xp: STAGE_COMPLETION_XP,
                  countText: `${leapQuestionCount} câu riêng`,
                  isUnlocked: true,
                  isDone: completedNodeSet.has('chest-leap'),
                  icon: 'star',
                  action: () =>
                    onStartLeapfrog(topic, topicMetaLabels.leapfrog?.label || '6. Tổng hợp vận dụng'),
                },
              ]
            : []),
          ...(p3Count > 0 ? [makePracticeNode('practice_3', p3Count, '7. Chuyên đề 3')] : []),
          {
            id: 'stage-3',
            kind: 'stage',
            stage: 3,
            label: topicMetaLabels.stage_3?.label || `8. ${s3.label}`,
            subtitle: topicMetaLabels.stage_3?.subtitle || s3.subtitle,
            xp: s3.xpBase,
            countText: s3Count > 0 ? `${s3Count} câu` : 'Sinh tự động',
            isUnlocked: true,
            isDone: completedNodeSet.has('stage-3'),
            icon: 'star',
            action: () => onStartTopicStage(topic, 3, topicMetaLabels.stage_3?.label || `8. ${s3.label}`),
          },
          ...(p4Count > 0 ? [makePracticeNode('practice_4', p4Count, '9. Tham số m & Thực tế')] : []),
          {
            id: 'stage-4',
            kind: 'crown',
            stage: 4,
            label: topicMetaLabels.stage_4?.label || `10. ${s4.label}`,
            subtitle: topicMetaLabels.stage_4?.subtitle || s4.subtitle,
            xp: s4.xpBase,
            countText: s4Count > 0 ? `${s4Count} câu` : 'Sinh tự động',
            isUnlocked: true,
            isDone: Boolean(tMastery.has_master_crown) || completedNodeSet.has('stage-4'),
            icon: 'crown',
            action: () => onStartTopicStage(topic, 4, topicMetaLabels.stage_4?.label || `10. ${s4.label}`),
          },
        ]
      : [
      {
        id: 'stage-1',
        kind: 'stage',
        stage: 1,
        label: s1.label,
        subtitle: s1.subtitle,
        xp: s1.xpBase,
        countText: s1Count > 0 ? `${s1Count} câu ngân hàng` : 'Sinh tự động',
        isUnlocked: true,
        isDone: completedSet.has(1),
        icon: 'play',
        action: () => onStartTopicStage(topic, 1),
      },
      {
        id: 'formula-drill',
        kind: 'drill',
        stage: Math.min(3, unlockedStage),
        label: hasGenerators ? 'Luyện công thức' : 'Ôn phản xạ nhanh',
        subtitle: hasGenerators
          ? 'Sinh ngay 5 câu điền công thức vi mô'
          : drillQuestionCount > 0
          ? 'Bộ câu hỏi phản xạ riêng, không trùng Tân binh'
          : 'Ôn 5 câu phản xạ đúng trọng tâm bài học này',
        xp: STAGE_COMPLETION_XP,
        countText: drillQuestionCount > 0 ? `${drillQuestionCount} câu riêng` : '5 câu nhanh',
        isUnlocked: true,
        isDone: completedSet.has(1) && (hasGenerators || drillQuestionCount > 0),
        icon: 'zap',
        action: () => onStartFormulaDrill(topic, Math.min(3, unlockedStage)),
      },
      {
        id: 'stage-2',
        kind: 'stage',
        stage: 2,
        label: s2.label,
        subtitle: s2.subtitle,
        xp: s2.xpBase,
        countText: s2Count > 0 ? `${s2Count} câu ngân hàng` : 'Sinh tự động',
        isUnlocked: unlockedStage >= 2,
        isDone: completedSet.has(2),
        icon: 'star',
        action: () => onStartTopicStage(topic, 2),
      },
      {
        id: 'chest-leap',
        kind: 'chest',
        stage: 3,
        label: unlockedStage >= 3 ? 'Rương đã mở khóa' : 'Rương nhảy cóc (7 câu)',
        subtitle:
          unlockedStage >= 3
            ? 'Bạn đã mở được bậc Tinh anh! Bấm để thử sức bộ 7 câu riêng.'
            : 'Vượt bộ 7 câu riêng để mở thẳng bậc Tinh anh & nhận XP',
        xp: STAGE_COMPLETION_XP,
        countText: leapQuestionCount > 0 ? `${leapQuestionCount} câu riêng` : 'Test 7 câu',
        isUnlocked: true,
        isDone: unlockedStage >= 3,
        icon: 'chest',
        action: () => onStartLeapfrog(topic),
      },
      {
        id: 'stage-3',
        kind: 'stage',
        stage: 3,
        label: s3.label,
        subtitle: s3.subtitle,
        xp: s3.xpBase,
        countText: s3Count > 0 ? `${s3Count} câu ngân hàng` : 'Sinh tự động',
        isUnlocked: unlockedStage >= 3,
        isDone: completedSet.has(3),
        icon: 'star',
        action: () => onStartTopicStage(topic, 3),
      },
      {
        id: 'stage-4',
        kind: 'crown',
        stage: 4,
        label: s4.label,
        subtitle: s4.subtitle,
        xp: s4.xpBase,
        countText: s4Count > 0 ? `${s4Count} câu ngân hàng` : 'Sinh tự động',
        isUnlocked: unlockedStage >= 4,
        isDone: Boolean(tMastery.has_master_crown) || completedSet.has(4),
        icon: 'crown',
        action: () => onStartTopicStage(topic, 4),
      },
    ];

    const todayStr = new Date().toLocaleDateString('en-CA');
    const claimsToday = dailyStageClaims?.[todayStr] || {};
    return nodes.map((node) => {
      const stageKey = `${topic.topicId}_${node.id}`;
      const claimCount = Number(claimsToday[stageKey] || 0);
      const claimableXp =
        claimCount === 0
          ? STAGE_COMPLETION_XP
          : claimCount === 1
            ? Math.round(STAGE_COMPLETION_XP * 0.2)
            : 0;
      return {
        ...node,
        xp: claimableXp,
      };
    });
  }, [
    topic,
    unlockedStage,
    completedSet,
    completedNodeSet,
    hasGenerators,
    tMastery.has_master_crown,
    questions,
    contentFocus,
    drillQuestionCount,
    leapQuestionCount,
    p1Count,
    p2Count,
    p3Count,
    p4Count,
    p5Count,
    p6Count,
    p7Count,
    hasExtendedPack,
    dailyStageClaims,
  ]);

  // Xác định node hiện tại cần nổi bật (vòng sáng kép + nhãn "BẮT ĐẦU")
  const currentActiveNodeId = useMemo(() => {
    const firstPending = pathNodes.find(
      (n) => n.kind !== 'drill' && n.kind !== 'chest' && n.isUnlocked && !n.isDone
    );
    if (firstPending) return firstPending.id;
    return pathNodes[pathNodes.length - 1]?.id || null;
  }, [pathNodes]);

  const activePopoverNode = pathNodes.find((n) => n.id === selectedNodeId) || null;

  // Đo chính xác vị trí nghỉ (bỏ qua CSS transform transition) để đường cong luôn xuyên đúng tâm từng nút
  useEffect(() => {
    const container = pathNodesRef.current;
    const currentTopicId = topic?.topicId || null;
    if (!container || pathNodes.length === 0) return undefined;

    let rafId = 0;
    const measure = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const width = container.offsetWidth;
        const height = container.offsetHeight;
        if (width === 0 || height === 0) return;

        const slots = container.querySelectorAll('.arena-path-node-slot');
        const points = Array.from(slots).map((slot, idx) => {
          const btn = slot.querySelector('.arena-path-node');
          const offset = Number(slot.dataset.offset ?? nodeOffsets[idx % nodeOffsets.length] ?? 0);
          const x = slot.offsetLeft + slot.offsetWidth / 2 + offset;

          let y = btn ? btn.offsetHeight / 2 : slot.offsetHeight / 2;
          let cur = btn || slot;
          while (cur && cur !== container) {
            y += cur.offsetTop;
            cur = cur.offsetParent;
          }
          return { x, y, offset };
        });

        setPathMetrics({
          topicId: currentTopicId,
          width,
          height,
          points,
        });
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    window.addEventListener('resize', measure);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [topic?.topicId, pathNodes, nodeOffsets, currentActiveNodeId, selectedNodeId]);

  const metricsReady = pathMetrics.topicId === (topic?.topicId || null);

  const connectorSegments = useMemo(() => {
    const pts = metricsReady ? pathMetrics.points : [];
    if (pts.length < 2) return [];
    const segs = [];
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const dy = p2.y - p1.y;
      const c1y = p1.y + dy * 0.5;
      const c2y = p2.y - dy * 0.5;
      segs.push({
        id: `${i}-${i + 1}`,
        d: `M ${p1.x} ${p1.y} C ${p1.x} ${c1y}, ${p2.x} ${c2y}, ${p2.x} ${p2.y}`,
        isDone: Boolean(pathNodes[i]?.isDone),
      });
    }
    return segs;
  }, [metricsReady, pathMetrics.points, pathNodes]);

  const sideProps = useMemo(() => {
    const pts = metricsReady ? pathMetrics.points : [];
    const total = pathNodes.length;
    if (pts.length < 2 || total < 3) return [];

    const propCycle = ['protractor', 'compass', 'blocks', 'calculator'];
    const items = [];
    let lastSide = 'left';
    let lastIndex = -1;

    const pickSide = (offset) => {
      if (offset < -10) return 'right';
      if (offset > 10) return 'left';
      return lastSide === 'right' ? 'left' : 'right';
    };

    for (let i = 1; i < total - 2; i += 2) {
      if (pts[i]) {
        const side = pickSide(pts[i].offset);
        items.push({
          id: `prop-${i}`,
          variant: propCycle[items.length % propCycle.length],
          side,
          top: pts[i].y,
          isUnlocked: Boolean(pathNodes[i]?.isUnlocked),
        });
        lastSide = side;
        lastIndex = i;
      }
    }

    // Luôn đặt cúp Về đích ở phía trống của chặng cuối
    const trophyIdx = total - 1;
    if (pts[trophyIdx] && trophyIdx > lastIndex) {
      const side = lastSide === 'right' ? 'left' : 'right';
      items.push({
        id: 'prop-trophy',
        variant: 'trophy',
        side,
        top: pts[trophyIdx].y - 6,
        isUnlocked: Boolean(pathNodes[trophyIdx]?.isUnlocked),
      });
    }

    return items;
  }, [metricsReady, pathMetrics.points, pathNodes]);

  const bannerPercent = useMemo(() => {
    if (hasExtendedPack) {
      return pathNodes.length > 0
        ? Math.round((pathNodes.filter((n) => n.isDone).length / pathNodes.length) * 100)
        : 0;
    }
    const coreStages = pathNodes.filter((n) => n.kind === 'stage' || n.kind === 'crown');
    return coreStages.length > 0
      ? Math.round((coreStages.filter((n) => n.isDone).length / coreStages.length) * 100)
      : 0;
  }, [hasExtendedPack, pathNodes]);

  if (!topic || !chapter) {
    const hasGrade = Boolean(grade);
    return (
      <motion.div
        key={hasGrade ? `empty-${grade}` : 'empty-none'}
        className="arena-empty-lesson"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="arena-empty-lesson-card">
          <MathCompanionArt variant="blocks" />
          <h3>{hasGrade ? `Chọn một bài học Lớp ${grade}` : 'Chọn lớp và bài học để bắt đầu'}</h3>
          <p>
            {hasGrade
              ? 'Mở một chương ở thanh bên trái và chọn bài học để hiện các chặng luyện tập.'
              : 'Chọn Lớp → Chương → Bài ở thanh bên trái để hiện các chặng luyện tập.'}
          </p>
          <button
            type="button"
            className="arena-btn-tactile"
            onClick={onOpenSidebar}
          >
            <ListTree size={16} />
            <span>Mở danh sách bài học</span>
          </button>
        </div>
      </motion.div>
    );
  }

  const renderNodeIcon = (node) => {
    if (!node.isUnlocked) return <Lock size={24} strokeWidth={2.2} />;
    if (node.kind === 'chest') return <ChestIcon opened={node.isDone} />;
    if (node.icon === 'play') return <Play size={26} fill="currentColor" strokeWidth={1.6} />;
    if (node.icon === 'zap') return <Zap size={24} fill="currentColor" strokeWidth={1.6} />;
    if (node.icon === 'crown') return <Crown size={26} strokeWidth={2} />;
    if (node.isDone && node.kind === 'stage') return <Check size={27} strokeWidth={2.6} />;
    return <Star size={26} fill="currentColor" strokeWidth={1.6} />;
  };

  return (
    <motion.div
      key={topic.topicId}
      className="arena-lesson-path-shell"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Banner đầu bài học phong cách Duolingo */}
      <div className="arena-unit-banner">
        <button
          type="button"
          className="arena-unit-banner-back"
          onClick={onOpenSidebar}
          aria-label="Mở danh sách chọn lớp, chương, bài"
          title="Đổi lớp / chương / bài"
        >
          <ArrowLeft size={20} strokeWidth={2.3} />
        </button>

        <div className="arena-unit-banner-text">
          <span className="arena-unit-eyebrow">
            LỚP {grade} · CHƯƠNG {chapter.chapterNumber}
          </span>
          <h2 className="arena-unit-title">{topic.name}</h2>
        </div>

        <div className="arena-unit-banner-pct tabular-nums">
          <span>{bannerPercent}%</span>
        </div>
      </div>

      {/* Khu vực bản đồ đường cong uốn lượn (cuộn dọc độc lập) */}
      <div className="arena-path-canvas">
        <div className="arena-path-scroll-inner">
          {/* Các node tròn xếp uốn lượn + đường nối cong riêng theo từng bài + dụng cụ Toán so le */}
          <div className="arena-path-nodes" ref={pathNodesRef} key={topic.topicId}>
            {connectorSegments.length > 0 && (
              <svg
                className="arena-path-connector"
                viewBox={`0 0 ${Math.max(1, pathMetrics.width)} ${Math.max(1, pathMetrics.height)}`}
                width={pathMetrics.width}
                height={pathMetrics.height}
                aria-hidden="true"
              >
                {connectorSegments.map((seg) => (
                  <g key={seg.id}>
                    <path
                      d={seg.d}
                      className={`arena-path-segment-base ${seg.isDone ? 'is-done' : ''}`}
                    />
                    <path
                      d={seg.d}
                      className={`arena-path-segment ${seg.isDone ? 'is-done' : ''}`}
                    />
                  </g>
                ))}
              </svg>
            )}

            {sideProps.length > 0 && (
              <div className="arena-path-props-layer" aria-hidden="true">
                {sideProps.map((prop) => (
                  <div
                    key={prop.id}
                    className={`arena-path-prop is-${prop.side} is-${prop.variant} ${
                      prop.isUnlocked ? '' : 'is-locked'
                    }`}
                    style={{ top: `${prop.top}px` }}
                  >
                    <MathPropArt variant={prop.variant} />
                  </div>
                ))}
              </div>
            )}

            {pathNodes.map((node, index) => {
              const offset = nodeOffsets[index % nodeOffsets.length];
              const isCurrent = node.id === currentActiveNodeId && node.isUnlocked;
              const isSelected = selectedNodeId === node.id;

              return (
                <div
                  key={node.id}
                  className="arena-path-node-slot"
                  data-offset={offset}
                  style={{ transform: `translateX(${offset}px)` }}
                >
                  {isCurrent && (
                    <div
                      className={`arena-node-callout ${isSelected ? 'is-hidden' : ''}`}
                      aria-hidden={isSelected}
                    >
                      BẮT ĐẦU
                    </div>
                  )}

                  <div className={`arena-node-ring-wrap ${isCurrent ? 'is-current' : ''}`}>
                    <button
                      type="button"
                      className={`arena-path-node ${node.kind === 'chest' ? 'is-chest' : ''} ${
                        node.kind === 'crown' ? 'is-crown' : ''
                      } ${node.isDone ? 'is-done' : ''} ${
                        node.isUnlocked ? 'is-unlocked' : 'is-locked'
                      } ${isSelected ? 'is-selected' : ''}`}
                      onClick={() =>
                        setSelectedNodeId((prev) => (prev === node.id ? null : node.id))
                      }
                      aria-label={`${node.label}${!node.isUnlocked ? ' (đang khóa)' : ''}`}
                    >
                      {renderNodeIcon(node)}
                    </button>
                  </div>

                  <span
                    className={`arena-path-node-label ${!node.isUnlocked ? 'is-locked' : ''}`}
                  >
                    {node.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Điều hướng sang bài trước / bài tiếp theo */}
      {(prevTopic || nextTopic) && (
        <div className="arena-lesson-pager">
          <button
            type="button"
            className="arena-pager-btn"
            disabled={!prevTopic}
            onClick={() => prevTopic && onSelectTopic(prevTopic.topicId)}
          >
            <ChevronLeft size={16} />
            <span>{prevTopic ? prevTopic.name : 'Đầu chương'}</span>
          </button>
          <button
            type="button"
            className="arena-pager-btn is-next"
            disabled={!nextTopic}
            onClick={() => nextTopic && onSelectTopic(nextTopic.topicId)}
          >
            <span>{nextTopic ? nextTopic.name : 'Hết chương'}</span>
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Thẻ bắt đầu chặng (Bottom Sheet trên mobile, Floating Card trên desktop) */}
      <AnimatePresence>
        {activePopoverNode && (
          <motion.div
            key="arena-sheet-backdrop"
            className="arena-node-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={() => setSelectedNodeId(null)}
          >
            <motion.div
              key={activePopoverNode.id}
              className={`arena-node-sheet ${
                activePopoverNode.isUnlocked ? '' : 'is-locked'
              }`}
              initial={{ opacity: 0, scale: 0.93, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label={activePopoverNode.label}
            >
              <button
                type="button"
                className="arena-node-sheet-close"
                onClick={() => setSelectedNodeId(null)}
                aria-label="Đóng"
              >
                <X size={16} />
              </button>

              <div className="arena-node-sheet-eyebrow">
                {activePopoverNode.kind === 'chest'
                  ? 'Cột mốc thưởng'
                  : activePopoverNode.kind === 'drill'
                    ? 'Luyện tập nhanh'
                    : `Chặng ${activePopoverNode.stage} / 4`}
              </div>
              <h3 className="arena-node-sheet-title">{activePopoverNode.label}</h3>
              <p className="arena-node-sheet-desc">{activePopoverNode.subtitle}</p>

              <div className="arena-node-sheet-meta tabular-nums">
                <span>{activePopoverNode.countText}</span>
                <span>•</span>
                <span className="is-xp">
                  <Gift size={13} /> +{activePopoverNode.xp} XP
                </span>
              </div>

              {activePopoverNode.isUnlocked ? (
                <button
                  type="button"
                  className="arena-btn-tactile is-full"
                  onClick={() => {
                    const act = activePopoverNode.action;
                    setSelectedNodeId(null);
                    act();
                  }}
                >
                  <Play size={16} fill="currentColor" />
                  <span>
                    {activePopoverNode.isDone
                      ? `LUYỆN LẠI (+${activePopoverNode.xp} XP)`
                      : `BẮT ĐẦU (+${activePopoverNode.xp} XP)`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="arena-btn-tactile is-locked is-full"
                  disabled
                >
                  <Lock size={15} />
                  <span>Hoàn thành chặng trước (hoặc Rương nhảy cóc)</span>
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
