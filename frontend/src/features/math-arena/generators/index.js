import { GRADE_10_GENERATORS } from './grade10Generators.js';
import { GRADE_11_GENERATORS } from './grade11Generators.js';
import { GRADE_12_GENERATORS } from './grade12Generators.js';

export const ALL_FORMULA_GENERATORS = [
  ...GRADE_10_GENERATORS,
  ...GRADE_11_GENERATORS,
  ...GRADE_12_GENERATORS,
];

export function getGeneratorsByGrade(grade) {
  return ALL_FORMULA_GENERATORS.filter((g) => Number(g.grade) === Number(grade));
}

export function getGeneratorsForTopic(topicId, generatorIds = null) {
  if (Array.isArray(generatorIds) && generatorIds.length > 0) {
    const linked = ALL_FORMULA_GENERATORS.filter((g) => generatorIds.includes(g.id));
    if (linked.length > 0) return linked;
  }
  if (!topicId) return [];
  return ALL_FORMULA_GENERATORS.filter((g) => g.topicId === topicId);
}

export function generateDrillQuestions({
  generatorIds = null,
  grade = 12,
  stage = 1,
  count = 5,
  allowGradeFallback = true,
} = {}) {
  let pool = [];
  if (Array.isArray(generatorIds) && generatorIds.length > 0) {
    pool = ALL_FORMULA_GENERATORS.filter((g) => generatorIds.includes(g.id));
  } else if (allowGradeFallback && grade) {
    pool = getGeneratorsByGrade(grade);
  }
  if (pool.length === 0) return [];

  const list = [];
  for (let i = 0; i < count; i++) {
    const gen = pool[i % pool.length];
    const q = gen.generate(stage);
    list.push({
      ...q,
      id: `${q.id}_${i}`,
    });
  }
  return list;
}
