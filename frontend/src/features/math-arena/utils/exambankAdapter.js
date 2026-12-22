import { parseLatexStringToQuestions } from '../../../utils/latexQuestionParser';
import { STAGE_TO_DIFFICULTY } from '../constants/arenaConfig';

export const EXAMBANK_MAPID_TO_TOPIC = {
  // Lớp 10
  '0.D.1.1': 'g10-b1',
  '0.D.1.2': 'g10-b2',
  '0.D.1.3': 'g10-b2',
  '0.D.2.1': 'g10-b3',
  '0.D.2.2': 'g10-b4',
  '0.H.4.1': 'g10-b5',
  '0.H.4.2': 'g10-b6',
  '0.H.4.3': 'g10-b6',
  '0.H.5.1': 'g10-b7',
  '0.H.5.2': 'g10-b8',
  '0.H.5.3': 'g10-b9',
  '0.H.9.1': 'g10-b10',
  '0.H.5.4': 'g10-b11',
  '0.H.9.2': 'g10-b11',
  '0.D.6.1': 'g10-b12',
  '0.D.6.2': 'g10-b12',
  '0.D.6.3': 'g10-b13',
  '0.D.6.4': 'g10-b14',
  '0.D.3.1': 'g10-b15',
  '0.D.3.2': 'g10-b16',
  '0.D.7.1': 'g10-b17',
  '0.D.7.2': 'g10-b17',
  '0.D.7.3': 'g10-b18',
  '0.H.9.3': 'g10-b19',
  '0.H.9.4': 'g10-b21',
  '0.H.9.5': 'g10-b22',
  '0.D.8.1': 'g10-b23',
  '0.D.8.2': 'g10-b24',
  '0.D.8.3': 'g10-b25',
  '0.D.0.1': 'g10-b26',
  '0.D.0.2': 'g10-b27',

  // Lớp 11
  '1.D.1.1': 'g11-b1',
  '1.D.1.2': 'g11-b1',
  '1.D.1.3': 'g11-b2',
  '1.D.1.4': 'g11-b3',
  '1.D.1.5': 'g11-b4',
  '1.D.1.6': 'g11-b4',
  '1.D.2.1': 'g11-b5',
  '1.D.2.2': 'g11-b6',
  '1.D.2.3': 'g11-b7',
  '1.D.5.1': 'g11-b8',
  '1.D.5.2': 'g11-b9',
  '1.H.4.1': 'g11-b10',
  '1.H.4.2': 'g11-b11',
  '1.H.4.3': 'g11-b12',
  '1.H.4.4': 'g11-b13',
  '1.H.4.5': 'g11-b13',
  '1.H.4.6': 'g11-b14',
  '1.D.3.1': 'g11-b15',
  '1.D.3.2': 'g11-b16',
  '1.D.3.3': 'g11-b17',
  '1.D.6.1': 'g11-b18',
  '1.D.6.2': 'g11-b19',
  '1.D.6.3': 'g11-b20',
  '1.D.6.4': 'g11-b21',
  '1.D.6.5': 'g11-b21',
  '1.H.8.1': 'g11-b22',
  '1.H.8.2': 'g11-b23',
  '1.H.8.3': 'g11-b24',
  '1.H.8.6': 'g11-b24',
  '1.H.8.4': 'g11-b25',
  '1.H.8.5': 'g11-b26',
  '1.H.8.7': 'g11-b27',
  '1.D.9.1': 'g11-b30',
  '1.D.9.2': 'g11-b29',
  '1.D.7.1': 'g11-b31',
  '1.D.7.2': 'g11-b32',
  '1.D.7.3': 'g11-b33',

  // Lớp 12
  '2.D.1.1': 'g12-b1',
  '2.D.1.2': 'g12-b1',
  '2.D.1.3': 'g12-b2',
  '2.D.1.4': 'g12-b3',
  '2.D.1.5': 'g12-b4',
  '2.D.3.1': 'g12-b9',
  '2.D.3.2': 'g12-b10',
  '2.D.4.1': 'g12-b11',
  '2.D.4.2': 'g12-b12',
  '2.D.4.3': 'g12-b13',
  '2.H.2.1': 'g12-b6',
  '2.H.2.2': 'g12-b8',
  '2.H.5.1': 'g12-b14',
  '2.H.5.2': 'g12-b15',
  '2.H.5.3': 'g12-b17',
  '2.D.6.1': 'g12-b18',
  '2.D.6.2': 'g12-b19',
};

export function mapExambankMapIdToTopic(mapId = '') {
  const parts = String(mapId || '').split('.');
  for (let len = parts.length; len >= 3; len--) {
    const prefix = parts.slice(0, len).join('.');
    if (EXAMBANK_MAPID_TO_TOPIC[prefix]) {
      return EXAMBANK_MAPID_TO_TOPIC[prefix];
    }
  }
  if (parts[0] === '0') return 'g10-b1';
  if (parts[0] === '1') return 'g11-b1';
  if (parts[0] === '2') return 'g12-b1';
  return 'g12-b1';
}

export function mapExambankDifficultyToStage(diff = '') {
  const d = String(diff || '').toUpperCase();
  if (d === 'NB') return 1;
  if (d === 'TH') return 2;
  if (d === 'VD') return 3;
  if (d === 'VDC') return 4;
  return 2;
}

export function inferContentFocus(text = '', stage = 2) {
  const lower = String(text || '').toLowerCase();
  if (/(thực tế|chi phí|lợi nhuận|lãi suất|dân số|vận tốc|quãng đường|một người|một công ty|nhà máy|ống dẫn|tối ưu)/.test(lower)) {
    return 'toan_thuc_te';
  }
  if (stage === 1 && /(công thức|khẳng định nào|mệnh đề nào|tính chất nào|định nghĩa)/.test(lower)) {
    return 'ly_thuyet';
  }
  return stage === 1 ? 'ly_thuyet' : 'van_dung_nhanh';
}

export function convertExambankQuestionToArena(item, targetStatus = 'published') {
  if (!item || !item.content || !['TN', 'DS', 'TLN'].includes(item.type)) return null;
  const parsedList = parseLatexStringToQuestions(item.content);
  const parsed = parsedList[0];
  if (!parsed) return null;

  const gradeCode = String(item.mapId || '').split('.')[0];
  const grade = gradeCode === '0' ? 10 : gradeCode === '1' ? 11 : gradeCode === '2' ? 12 : null;
  if (!grade) return null;

  const topicId = mapExambankMapIdToTopic(item.mapId);
  const stage = mapExambankDifficultyToStage(item.difficulty);
  const difficulty = STAGE_TO_DIFFICULTY[stage] || 'thong_hieu';
  const contentFocus = inferContentFocus(parsed.content, stage);

  let type = 'mcq';
  let interaction_data = {};

  if (item.type === 'DS' || parsed.questionType === 'true_false') {
    type = 'swipe_true_false';
    const stmts = (parsed.options || []).map((opt, idx) => ({
      stmt_id: opt.key?.toLowerCase() || String.fromCharCode(97 + idx),
      text: opt.text || '',
      is_true: Boolean(opt.isCorrectTrue),
      explanation: '',
    }));
    if (stmts.length < 2) return null;
    interaction_data = { scoring_rule: 'thpt_2025', statements: stmts };
  } else if (item.type === 'TLN' || parsed.questionType === 'short_answer') {
    type = 'short_answer';
    const ans = String(parsed.correctAnswer || '').replace(/\{,\}/g, ',').replace(/\$/g, '').trim();
    if (!ans) return null;
    interaction_data = { accepted_answers: [ans], tolerance: 0, keypad_mode: 'standard' };
  } else {
    type = 'mcq';
    const opts = (parsed.options || []).map((opt) => ({
      id: opt.key,
      text: opt.text || '',
      is_true: opt.key === parsed.correctAnswer,
    }));
    if (opts.length < 2 || !opts.some((o) => o.is_true)) return null;
    interaction_data = { layout: 'list', options: opts };
  }

  return {
    id: item.id || `eb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    status: targetStatus,
    topic_id: topicId,
    stage,
    metadata: {
      id6: item.rawId || '',
      map_id: item.mapId || '',
      grade,
      difficulty,
      content_focus: contentFocus,
      xp_reward: stage === 1 ? 10 : stage === 2 ? 15 : stage === 3 ? 20 : 30,
      error_tags: [],
      source: item.source || '',
    },
    prompt: {
      text: parsed.content || '',
      assets: [],
    },
    interaction_data,
    socratic_hints: [],
    solution: {
      text: item.solution || parsed.explanation || '',
      assets: [],
    },
    feedback: {
      correct_message: 'Chính xác!',
      diagnostic_explanation: '',
    },
  };
}
