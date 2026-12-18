import { getSetting, saveSetting, subscribeToSetting } from './settingService';

export const TEACHER_PROFILE_SETTING_KEY = 'teacher_landing_profile';
export const TEACHING_SCHEDULE_SETTING_KEY = 'teaching_schedule';

export const DEFAULT_TEACHER_PROFILE = {
  fullName: 'Thầy Lê Công Chức',
  title: 'Giáo viên Toán THPT & Luyện thi Đánh giá năng lực',
  tagline: 'Học kỹ — Hiểu sâu — Tiến bộ mỗi ngày',
  bio: 'Đồng hành cùng học sinh khối 10, 11, 12 với lộ trình bám sát chương trình mới, kết hợp bài giảng trực quan, video ghi hình từng buổi và hệ thống luyện đề thông minh.',
  workplaces: [
    'Trường Trung học Thực hành — ĐH Sư phạm TP.HCM (THTH)',
    'Trung tâm Tri thức NP',
  ],
  highlights: [
    { label: 'Khối lớp giảng dạy', value: '10 • 11 • 12 & VACT' },
    { label: 'Ghi hình buổi học', value: '100% Video + Sheet' },
    { label: 'Phù hợp mọi nhu cầu HS', value: 'Kho tài liệu đồ sộ' },
    { label: 'Đặc quyền học sinh', value: 'App học và thi thử trực tuyến' },
  ],
  strengths: [
    'Phân tầng lộ trình rõ ràng: từ củng cố nền tảng mất gốc đến chinh phục mục tiêu 8–9+.',
    'Trực tiếp đứng lớp giảng dạy, chấm chữa bài và phụ đạo cuối tuần cho học sinh cần kèm sát.',
    'Hệ thống học liệu đồng bộ giữa sách giấy biên soạn riêng, Google Sheet từng lớp và App Toán Thầy Công Chức.',
  ],
  beaconsUrl: 'https://beacons.ai/lchwcs37',
  zaloPhoneDisplay: '0859 679 132',
};

export const DEFAULT_TEACHING_SCHEDULE = [
  {
    id: 'tkb-10-cb',
    grade: '10',
    className: 'Toán 10 — Nền Tảng & Tư Duy Chương Trình Mới',
    days: 'Thứ 2 & Thứ 4',
    time: '17:30 – 19:00',
    location: 'Trung tâm Tri thức NP',
    mode: 'Trực tiếp + Video ghi hình',
    status: 'open',
    note: 'Tặng trọn bộ sách Toán 10 & tài khoản App theo dõi tiến độ',
  },
  {
    id: 'tkb-11-nc',
    grade: '11',
    className: 'Toán 11 — Chắc Nền Đại Số & Hình Không Gian',
    days: 'Thứ 3 & Thứ 5',
    time: '17:30 – 19:00',
    location: 'Trung tâm Tri thức NP',
    mode: 'Trực tiếp + Video ghi hình',
    status: 'open',
    note: 'Có lớp phụ đạo cuối tuần củng cố Hình không gian & Lượng giác',
  },
  {
    id: 'tkb-12-thpt',
    grade: '12',
    className: 'Toán 12 — Chinh Phục THPTQG (Mục tiêu 8–9+)',
    days: 'Thứ 2 & Thứ 6',
    time: '19:15 – 21:00',
    location: 'Trung tâm Tri thức NP',
    mode: 'Trực tiếp + Luyện đề Online',
    status: 'open',
    note: 'Bộ đề chuẩn cấu trúc mới 2025+ và lời giải chi tiết từng câu',
  },
  {
    id: 'tkb-vact',
    grade: 'VACT',
    className: 'Luyện Tư Duy Toán Học — ĐGNL (VACT ĐHQG)',
    days: 'Thứ 7 & Chủ nhật',
    time: '14:30 – 16:30',
    location: 'Trung tâm Tri thức NP / Online',
    mode: 'Chuyên đề thực chiến',
    status: 'upcoming',
    note: 'Rèn tốc độ xử lý bài toán thực tế, xác suất & logic tổng hợp',
  },
];

export async function getTeacherProfile(forceSync = false) {
  const data = await getSetting(TEACHER_PROFILE_SETTING_KEY, DEFAULT_TEACHER_PROFILE, forceSync);
  if (!data || typeof data !== 'object') return DEFAULT_TEACHER_PROFILE;

  let highlights =
    Array.isArray(data.highlights) && data.highlights.length > 0
      ? data.highlights
      : DEFAULT_TEACHER_PROFILE.highlights;

  const hasLegacyDefaults = highlights.some(
    (h) => h?.value === '14+ Mô hình 2D/3D' || h?.value === 'Miễn phí App & Sách'
  );
  if (hasLegacyDefaults) {
    highlights = highlights.map((h) => {
      if (h?.value === '14+ Mô hình 2D/3D') return DEFAULT_TEACHER_PROFILE.highlights[2];
      if (h?.value === 'Miễn phí App & Sách') return DEFAULT_TEACHER_PROFILE.highlights[3];
      return h;
    });
  }

  const normalized = {
    ...DEFAULT_TEACHER_PROFILE,
    ...data,
    workplaces: Array.isArray(data.workplaces) && data.workplaces.length > 0 ? data.workplaces : DEFAULT_TEACHER_PROFILE.workplaces,
    highlights,
    strengths: Array.isArray(data.strengths) && data.strengths.length > 0 ? data.strengths : DEFAULT_TEACHER_PROFILE.strengths,
  };

  if (hasLegacyDefaults && forceSync) {
    saveSetting(TEACHER_PROFILE_SETTING_KEY, normalized).catch(() => {});
  }

  return normalized;
}

export async function saveTeacherProfile(profile) {
  return saveSetting(TEACHER_PROFILE_SETTING_KEY, profile);
}

export function subscribeToTeacherProfile(onChange) {
  return subscribeToSetting(TEACHER_PROFILE_SETTING_KEY, onChange);
}

export async function getTeachingSchedule(forceSync = false) {
  const list = await getSetting(TEACHING_SCHEDULE_SETTING_KEY, DEFAULT_TEACHING_SCHEDULE, forceSync);
  if (!Array.isArray(list)) return DEFAULT_TEACHING_SCHEDULE;
  return list;
}

export async function saveTeachingSchedule(scheduleList) {
  return saveSetting(TEACHING_SCHEDULE_SETTING_KEY, Array.isArray(scheduleList) ? scheduleList : []);
}

export function subscribeToTeachingSchedule(onChange) {
  return subscribeToSetting(TEACHING_SCHEDULE_SETTING_KEY, onChange);
}
