import { parseLatexStringToQuestions } from '../../../utils/latexQuestionParser';
import { decodeQuestionId } from '../../../utils/idDecoder';
import { STAGE_TO_DIFFICULTY } from '../constants/arenaConfig';

function mapId6LevelToStage(id6) {
  if (!id6) return null;
  const match = String(id6).trim().match(/^[0-9][DHC][0-9]([YNBHVKCG])/i);
  if (!match) return null;
  const code = match[1].toUpperCase();
  if (code === 'N' || code === 'Y') return 1;
  if (code === 'H' || code === 'B') return 2;
  if (code === 'V' || code === 'K') return 3;
  if (code === 'C' || code === 'G') return 4;
  return null;
}

export function convertLatexTextToArenaQuestions(
  latexText,
  {
    grade = 12,
    topicId = 'g12-b1',
    defaultStage = 2,
    contentFocus = 'van_dung_nhanh',
    status = 'draft',
  } = {}
) {
  const parsed = parseLatexStringToQuestions(latexText || '');
  const timestamp = Date.now();

  return parsed
    .map((q, idx) => {
      const id6 = (q.tags || []).find((t) => /^[0-9][DHC][0-9][YNBHVKCG]/i.test(t)) || '';
      const decoded = id6 ? decodeQuestionId(id6) : null;
      const detectedStage = mapId6LevelToStage(id6) || Number(defaultStage) || 2;
      const difficulty = STAGE_TO_DIFFICULTY[detectedStage] || 'thong_hieu';

      let type = 'mcq';
      let interaction_data = {};

      if (q.questionType === 'true_false') {
        type = 'swipe_true_false';
        interaction_data = {
          scoring_rule: 'thpt_2025',
          statements: (q.options || []).map((opt, sIdx) => ({
            stmt_id: opt.key?.toLowerCase() || String.fromCharCode(97 + sIdx),
            text: opt.text || '',
            is_true: Boolean(opt.isCorrectTrue),
            explanation: '',
          })),
        };
      } else if (q.questionType === 'short_answer') {
        type = 'short_answer';
        const ansClean = String(q.correctAnswer || '')
          .replace(/\{,\}/g, ',')
          .replace(/\$/g, '')
          .trim();
        interaction_data = {
          accepted_answers: ansClean ? [ansClean] : [],
          tolerance: 0,
          keypad_mode: 'standard',
        };
      } else if (q.questionType === 'essay') {
        return null;
      } else {
        type = 'mcq';
        interaction_data = {
          layout: 'list',
          options: (q.options || []).map((opt) => ({
            id: opt.key,
            text: opt.text || '',
            is_true: opt.key === q.correctAnswer,
          })),
        };
      }

      return {
        id: `tex_${timestamp}_${idx}`,
        type,
        status,
        topic_id: topicId,
        stage: detectedStage,
        metadata: {
          id6: id6 || undefined,
          grade: Number(grade),
          subject_code: decoded?.subjectCode || 'D',
          difficulty,
          content_focus: contentFocus,
          xp_reward: detectedStage === 1 ? 10 : detectedStage === 2 ? 15 : detectedStage === 3 ? 20 : 30,
          error_tags: [],
        },
        prompt: {
          text: q.content || '',
          shared_context: q.clusterContext || undefined,
          assets: [],
        },
        interaction_data,
        socratic_hints: [],
        solution: {
          text: q.explanation || '',
          assets: [],
        },
        feedback: {
          correct_message: 'Chính xác!',
          diagnostic_explanation: '',
        },
      };
    })
    .filter(Boolean);
}
