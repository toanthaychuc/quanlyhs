import { GRADE_10_CURRICULUM } from '../../../data/grade10Curriculum';
import { GRADE_11_CURRICULUM } from '../../../data/grade11Curriculum';
import { GRADE_12_CURRICULUM } from '../../../data/grade12Curriculum';

const TOPIC_GENERATOR_LINKS = {
  'g10-b8': ['g10_vector_coords'],
  'g10-b9': ['g10_vector_coords'],
  'g10-b10': ['g10_vector_coords', 'g10_vector_length', 'g10_midpoint_centroid'],
  'g10-b11': ['g10_dot_product'],
  'g10-b19': ['g10_circle_combo'],
  'g10-b21': ['g10_circle_combo'],
  'g10-b24': ['g10_circle_combo'],
  'g11-b1': ['g11_trig_values'],
  'g11-b2': ['g11_trig_values'],
  'g11-b6': ['g11_sequence_csc_csn'],
  'g11-b7': ['g11_sequence_csc_csn'],
  'g11-b18': ['g11_exp_log'],
  'g11-b19': ['g11_exp_log'],
  'g11-b29': ['g11_probability_rules'],
  'g11-b30': ['g11_probability_rules'],
  'g11-b31': ['g11_derivative_basic'],
  'g11-b32': ['g11_derivative_basic'],
  'g12-b7': ['g12_oxyz_vector'],
  'g12-b8': ['g12_oxyz_vector'],
  'g12-b12': ['g12_integral_basic'],
  'g12-b14': ['g12_plane_distance'],
  'g12-b17': ['g12_sphere_equation'],
  'g12-b18': ['g12_bayes_conditional'],
  'g12-b19': ['g12_bayes_conditional'],
};

const TOPIC_ALIASES = {
  'g10-b3': ['toan10_c2_bpt'],
  'g10-b4': ['toan10_c2_bpt'],
  'g10-b10': ['toan10_c4_vecto'],
  'g10-b11': ['toan10_c4_tvh'],
  'g11-b6': ['toan11_c2_csc'],
  'g11-b19': ['toan11_c6_log'],
  'g11-b32': ['toan11_c9_daoham'],
  'g12-b1': ['toan12_c1_dondieu'],
  'g12-b8': ['toan12_c2_oxyz'],
  'g12-b12': ['toan12_c4_tichphan'],
  'g12-b14': ['toan12_c5_matphang'],
  'g12-b18': ['toan12_c6_xacsuat'],
};

const SKILL_AXIS_BY_CHAPTER = {
  10: {
    'ch-1': 'Tư duy logic',
    'ch-2': 'Đại số & BPT',
    'ch-3': 'Hình học',
    'ch-4': 'Vectơ & Tọa độ',
    'ch-5': 'Thống kê & XS',
    'ch-6': 'Hàm số',
    'ch-7': 'Vectơ & Tọa độ',
    'ch-8': 'Tổ hợp & Đếm',
    'ch-9': 'Thống kê & XS',
  },
  11: {
    'g11-ch-1': 'Lượng giác',
    'g11-ch-2': 'Dãy số & Giới hạn',
    'g11-ch-3': 'Thống kê & XS',
    'g11-ch-4': 'Hình không gian',
    'g11-ch-5': 'Dãy số & Giới hạn',
    'g11-ch-6': 'Mũ & Lôgarit',
    'g11-ch-7': 'Hình không gian',
    'g11-ch-8': 'Thống kê & XS',
    'g11-ch-9': 'Đạo hàm',
  },
  12: {
    'g12-ch-1': 'Khảo sát hàm số',
    'g12-ch-2': 'Oxyz không gian',
    'g12-ch-3': 'Thống kê & XS',
    'g12-ch-4': 'Nguyên hàm - TP',
    'g12-ch-5': 'Oxyz không gian',
    'g12-ch-6': 'Thống kê & XS',
  },
};

function buildGradeChapters(grade, rawChapters) {
  return (rawChapters || [])
    .filter((ch) => !ch.isTermExams)
    .map((ch, idx) => {
      const chapterNum = idx + 1;
      const topics = (ch.items || []).map((item) => ({
        topicId: item.id,
        aliases: TOPIC_ALIASES[item.id] || [],
        name: item.name,
        type: item.type || 'lesson',
        grade: Number(grade),
        chapterId: ch.chapterId,
        chapterNum,
        skillAxis: SKILL_AXIS_BY_CHAPTER[Number(grade)]?.[ch.chapterId] || 'Tổng hợp',
        generatorIds: TOPIC_GENERATOR_LINKS[item.id] || [],
      }));
      return {
        chapterId: ch.chapterId,
        chapterNumber: ch.chapterNumber,
        chapterNum,
        chapterName: ch.chapterName,
        grade: Number(grade),
        topics,
      };
    });
}

export const ARENA_CURRICULUM_BY_GRADE = {
  10: buildGradeChapters(10, GRADE_10_CURRICULUM),
  11: buildGradeChapters(11, GRADE_11_CURRICULUM),
  12: buildGradeChapters(12, GRADE_12_CURRICULUM),
};

export function getArenaChapters(grade) {
  return ARENA_CURRICULUM_BY_GRADE[Number(grade)] || ARENA_CURRICULUM_BY_GRADE[12];
}

export function getAllArenaTopics(grade = null) {
  const grades = grade ? [Number(grade)] : [10, 11, 12];
  const list = [];
  for (const g of grades) {
    for (const ch of getArenaChapters(g)) {
      list.push(...ch.topics);
    }
  }
  return list;
}

export function resolveCanonicalTopicId(topicId) {
  if (!topicId) return null;
  const all = getAllArenaTopics();
  const exact = all.find((t) => t.topicId === topicId);
  if (exact) return exact.topicId;
  const aliased = all.find((t) => t.aliases.includes(topicId));
  return aliased ? aliased.topicId : topicId;
}

export function findTopicMeta(topicId) {
  const canonical = resolveCanonicalTopicId(topicId);
  return getAllArenaTopics().find((t) => t.topicId === canonical) || null;
}
