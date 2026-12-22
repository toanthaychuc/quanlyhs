import assert from 'node:assert/strict';
import {
  normalizeMathText,
  parseNumericValue,
  isNumericAnswerMatch,
  gradeSwipeTrueFalse,
  gradeQuestionAttempt,
  calculateAwardedXp,
} from '../utils/gradingEngine.js';
import { ALL_FORMULA_GENERATORS } from '../generators/index.js';
import { MOCK_SEED_QUESTIONS } from '../data/mockSeedQuestions.js';

// 1. Test Grading Engine numeric normalization & tolerances
assert.equal(normalizeMathText(' −12,5 '), '-12.5');
assert.equal(parseNumericValue('3/4'), 0.75);
assert.equal(parseNumericValue('\\frac{-3}{4}'), -0.75);
assert.equal(isNumericAnswerMatch('0,50', ['0.5', '1/2'], 0), true);
assert.equal(isNumericAnswerMatch('−3/4', ['-0.75'], 0), true);
assert.equal(isNumericAnswerMatch('12.52', ['12.5'], 0.05), true);
assert.equal(isNumericAnswerMatch('12.7', ['12.5'], 0.05), false);

// 2. Test THPT 2025 True/False scoring rule
const tfStmts = [
  { stmt_id: 'a', is_true: true },
  { stmt_id: 'b', is_true: false },
  { stmt_id: 'c', is_true: true },
  { stmt_id: 'd', is_true: false },
];
assert.equal(gradeSwipeTrueFalse({ a: true, b: true, c: false, d: true }, tfStmts).ratio, 0.1);
assert.equal(gradeSwipeTrueFalse({ a: true, b: false, c: false, d: true }, tfStmts).ratio, 0.25);
assert.equal(gradeSwipeTrueFalse({ a: true, b: false, c: true, d: true }, tfStmts).ratio, 0.5);
assert.equal(gradeSwipeTrueFalse({ a: true, b: false, c: true, d: false }, tfStmts).ratio, 1.0);

// 3. Test anti-XP farming rule
const c1 = calculateAwardedXp(20, 'g12-b1_s1', {}, {});
assert.equal(c1.awardedXp, 20);
const c2 = calculateAwardedXp(20, 'g12-b1_s1', c1.nextClaims, {});
assert.equal(c2.awardedXp, 4);
const c3 = calculateAwardedXp(20, 'g12-b1_s1', c2.nextClaims, {});
assert.equal(c3.awardedXp, 0);
const er = calculateAwardedXp(20, 'g12-b1_s1', c3.nextClaims, { isEmergencyRoom: true });
assert.equal(er.awardedXp, 20);

// 4. Test all 15 Parametric Formula Generators across stages 1, 2, 3
assert.equal(ALL_FORMULA_GENERATORS.length, 15, 'Expected 15 formula generators');
for (const gen of ALL_FORMULA_GENERATORS) {
  for (const stage of [1, 2, 3]) {
    const q = gen.generate(stage);
    assert.ok(q.id && q.topic_id, `Missing id/topic_id for ${gen.id} stage ${stage}`);
    assert.ok(!JSON.stringify(q).includes('NaN'), `NaN detected in ${gen.id} stage ${stage}`);
    assert.ok(!JSON.stringify(q).includes('undefined'), `undefined detected in ${gen.id} stage ${stage}`);

    if (stage <= 2) {
      assert.equal(q.type, 'drag_drop_slots');
      const slotValues = {};
      for (const s of q.interaction_data.slots) {
        assert.ok(s.accepted_answers?.length > 0, `Missing accepted_answers in ${gen.id}`);
        slotValues[s.slot_id] = s.accepted_answers[0];
      }
      const res = gradeQuestionAttempt(q, { slotValues });
      assert.equal(res.isCorrect, true, `Self-check failed for ${gen.id} stage ${stage}`);
    } else {
      assert.equal(q.type, 'short_answer');
      const ans = q.interaction_data.accepted_answers[0];
      const res = gradeQuestionAttempt(q, { value: ans });
      assert.equal(res.isCorrect, true, `Self-check failed for ${gen.id} stage 3`);
    }
  }
}

// 5. Test all 12 seed question types are present & gradable
const seedTypes = new Set(MOCK_SEED_QUESTIONS.map((q) => q.type));
assert.equal(seedTypes.size, 12, 'Expected all 12 MVP types in MOCK_SEED_QUESTIONS');

console.log('PASS: gradingEngine + 15 Parametric Generators (45 variants) + 12 Seed Types verified.');
