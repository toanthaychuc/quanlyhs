export const STAGE_COMPLETION_XP = 100;

export const ARENA_STAGES = [
  {
    stage: 1,
    key: 'tan_binh',
    difficulty: 'nhan_biet',
    id6Level: 'N',
    label: 'Tân binh',
    subtitle: 'Nhận biết · Điền khuyết công thức & khái niệm',
    xpBase: STAGE_COMPLETION_XP,
    isBonus: false,
  },
  {
    stage: 2,
    key: 'chien_binh',
    difficulty: 'thong_hieu',
    id6Level: 'H',
    label: 'Chiến binh',
    subtitle: 'Thông hiểu · Lắp số & săn lỗi sai kinh điển',
    xpBase: STAGE_COMPLETION_XP,
    isBonus: false,
  },
  {
    stage: 3,
    key: 'tinh_anh',
    difficulty: 'van_dung',
    id6Level: 'V',
    label: 'Tinh anh',
    subtitle: 'Vận dụng · Phản xạ nhanh & Toán thực tế',
    xpBase: STAGE_COMPLETION_XP,
    isBonus: false,
  },
  {
    stage: 4,
    key: 'bac_thay',
    difficulty: 'van_dung_cao',
    id6Level: 'C',
    label: 'Bậc thầy',
    subtitle: 'Ải Bonus · Tư duy sắc bén nhận Vương miện Vàng',
    xpBase: STAGE_COMPLETION_XP,
    isBonus: true,
  },
];

export const DIFFICULTY_TO_STAGE = {
  nhan_biet: 1,
  thong_hieu: 2,
  van_dung: 3,
  van_dung_cao: 4,
};

export const STAGE_TO_DIFFICULTY = {
  1: 'nhan_biet',
  2: 'thong_hieu',
  3: 'van_dung',
  4: 'van_dung_cao',
};

export const CONTENT_FOCUS_OPTIONS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'ly_thuyet', label: 'Lý thuyết' },
  { id: 'van_dung_nhanh', label: 'Vận dụng nhanh' },
  { id: 'toan_thuc_te', label: 'Toán thực tế' },
];

export const QUESTION_TYPE_LABELS = {
  mcq: 'Trắc nghiệm nhanh',
  short_answer: 'Trả lời ngắn',
  swipe_true_false: 'Đúng / Sai quẹt thẻ',
  elimination_drill: 'Gạch bỏ đáp án vô lý',
  ordering_steps: 'Xếp gạch lời giải',
  spot_the_mistake: 'Săn lỗi sai',
  drag_drop_slots: 'Điền khuyết công thức',
  speed_match: 'Ghép cặp thần tốc',
  bucket_sorting: 'Phân loại vào giỏ',
  counterexample_hunter: 'Thợ săn phản ví dụ',
  scaffolded_word_problem: 'Giải từng bước',
  noise_filter_sufficiency: 'Lọc dữ kiện & Giả thiết',
};

export const ERROR_TAG_LABELS = {
  quen_dkxd: 'Quên điều kiện xác định',
  sai_dau: 'Nhầm dấu cộng/trừ',
  nham_phan_gach_soc: 'Nhầm miền nghiệm / phần gạch sọc',
  nham_cong_thuc: 'Nhầm công thức gốc',
  sai_chieu_bpt: 'Quên đổi chiều bất phương trình',
  nham_he_so_goc: 'Nhầm vectơ pháp tuyến / chỉ phương',
  sai_can_tich_phan: 'Sai cận tích phân / quên đổi cận',
  quen_hang_so_c: 'Quên hằng số C hoặc hệ số 1/a',
  nham_xac_suat_co_dk: 'Nhầm biến cố điều kiện P(A|B)',
  loi_tinh_toan: 'Sai sót tính toán số học',
  bay_ly_thuyet: 'Dính bẫy lý thuyết / lượng từ',
};

export const LEAGUE_TIERS = [
  { id: '6_plus', label: 'Phòng 6+', desc: 'Chắc nền tảng THPT' },
  { id: '8_plus', label: 'Phòng 8+', desc: 'Bứt tốc mục tiêu Khá - Giỏi' },
  { id: '9_plus', label: 'Phòng 9+', desc: 'Chinh phục 9+ & ĐGNL' },
];

export const ARENA_BADGES = [
  {
    id: 'sign_destroyer',
    name: 'Kẻ hủy diệt Bẫy dấu',
    desc: 'Khắc phục thành công từ 3 câu sai mang nhãn sai dấu hoặc ĐKXĐ.',
    iconKey: 'shield',
  },
  {
    id: 'tf_master',
    name: 'Bậc thầy Đúng/Sai',
    desc: 'Đạt trọn 4/4 ý ở ít nhất 3 câu Đúng/Sai quẹt thẻ.',
    iconKey: 'check',
  },
  {
    id: 'formula_sprinter',
    name: 'Chiến thần Công thức',
    desc: 'Hoàn thành từ 5 phiên Luyện công thức vi mô.',
    iconKey: 'zap',
  },
  {
    id: 'crown_collector',
    name: 'Chinh phục Bậc thầy',
    desc: 'Mở khóa ít nhất 1 Vương miện Vàng ở ải Bonus Bậc thầy.',
    iconKey: 'crown',
  },
  {
    id: 'rescue_hero',
    name: 'Bác sĩ Cấp cứu',
    desc: 'Khắc phục từ 5 lỗi sai trong Phòng cấp cứu.',
    iconKey: 'heart',
  },
];

export function getStageMeta(stageNumber) {
  return ARENA_STAGES.find((s) => s.stage === Number(stageNumber)) || ARENA_STAGES[0];
}

export function getErrorTagLabel(tag) {
  return ERROR_TAG_LABELS[tag] || String(tag || '').replace(/_/g, ' ');
}
