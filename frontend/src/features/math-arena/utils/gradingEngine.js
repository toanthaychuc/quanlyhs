/**
 * Bộ máy Chấm điểm chuẩn hóa (Grading Engine) cho Math Arena.
 * Hỗ trợ: số nguyên, thập phân (. và ,), dấu trừ Unicode (−), phân số (a/b), tolerance,
 * quy tắc Đúng/Sai THPT 2025 và chống cày XP ảo.
 */

export function normalizeMathText(raw) {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .trim()
    .replace(/\$/g, '')
    .replace(/\\left|\\right/g, '')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/\s+/g, '')
    .replace(/,/g, '.');
}

export function parseNumericValue(raw) {
  const clean = normalizeMathText(raw);
  if (!clean) return null;

  // Hỗ trợ dạng LaTeX \frac{a}{b} hoặc \dfrac{a}{b}
  const latexFrac = clean.match(/^(-?)\\d?frac\{(-?\d+(?:\.\d+)?)\}\{(-?\d+(?:\.\d+)?)\}$/);
  if (latexFrac) {
    const sign = latexFrac[1] === '-' ? -1 : 1;
    const num = Number(latexFrac[2]);
    const den = Number(latexFrac[3]);
    if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
      return (sign * num) / den;
    }
  }

  // Hỗ trợ dạng phân số a/b
  const plainFrac = clean.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
  if (plainFrac) {
    const num = Number(plainFrac[1]);
    const den = Number(plainFrac[2]);
    if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
      return num / den;
    }
  }

  if (/^[+-]?\d+(?:\.\d+)?$/.test(clean)) {
    const val = Number(clean);
    return Number.isFinite(val) ? val : null;
  }

  return null;
}

export function isNumericAnswerMatch(userInput, acceptedAnswers = [], tolerance = 0) {
  const normalizedInput = normalizeMathText(userInput);
  if (!normalizedInput) return false;

  const userNum = parseNumericValue(normalizedInput);
  const tol = Math.max(0, Number(tolerance) || 0);

  for (const rawExpected of acceptedAnswers || []) {
    const expectedNorm = normalizeMathText(rawExpected);
    if (!expectedNorm) continue;

    // Case-sensitive comparison: in math, uppercase vs lowercase symbols differ (e.g. F(x) vs f(x))
    if (normalizedInput === expectedNorm) {
      return true;
    }

    const expNum = parseNumericValue(expectedNorm);
    if (userNum !== null && expNum !== null) {
      const effectiveTol = tol > 0 ? tol : 1e-6;
      if (Math.abs(userNum - expNum) <= effectiveTol) {
        return true;
      }
    }
  }
  return false;
}

export function gradeSwipeTrueFalse(userMap = {}, statements = []) {
  const total = statements.length || 4;
  let correctCount = 0;
  const details = statements.map((stmt) => {
    const chosen = userMap[stmt.stmt_id];
    const isCorrect = typeof chosen === 'boolean' && chosen === Boolean(stmt.is_true);
    if (isCorrect) correctCount += 1;
    return { stmtId: stmt.stmt_id, isCorrect, chosen, expected: Boolean(stmt.is_true) };
  });

  // Quy đổi thang THPT 2025: 1 ý = 0.1, 2 ý = 0.25, 3 ý = 0.5, 4 ý = 1.0
  let ratio = 0;
  if (total === 4) {
    if (correctCount === 1) ratio = 0.1;
    else if (correctCount === 2) ratio = 0.25;
    else if (correctCount === 3) ratio = 0.5;
    else if (correctCount === 4) ratio = 1.0;
  } else if (total > 0) {
    ratio = correctCount / total;
  }

  return {
    correctCount,
    total,
    ratio,
    isFullyCorrect: correctCount === total,
    isPass: correctCount >= Math.ceil(total * 0.5),
    details,
  };
}

export function gradeQuestionAttempt(question, userResponse) {
  if (!question) return { isCorrect: false, scoreRatio: 0, slotResults: {} };
  const type = question.type;
  const data = question.interaction_data || {};

  if (type === 'mcq') {
    const chosenId = userResponse?.selectedId;
    const target = (data.options || []).find((o) => o.id === chosenId);
    const isCorrect = Boolean(target?.is_true);
    return { isCorrect, scoreRatio: isCorrect ? 1 : 0 };
  }

  if (type === 'short_answer') {
    const isCorrect = isNumericAnswerMatch(
      userResponse?.value ?? '',
      data.accepted_answers || [],
      data.tolerance ?? 0
    );
    return { isCorrect, scoreRatio: isCorrect ? 1 : 0 };
  }

  if (type === 'swipe_true_false') {
    const res = gradeSwipeTrueFalse(userResponse?.answers || {}, data.statements || []);
    return {
      isCorrect: res.isFullyCorrect,
      isPartial: res.correctCount > 0 && !res.isFullyCorrect,
      scoreRatio: res.ratio,
      details: res.details,
      correctCount: res.correctCount,
      total: res.total,
    };
  }

  if (type === 'ordering_steps') {
    const order = userResponse?.order || [];
    const expected = data.correct_order || [];
    const isCorrect =
      order.length === expected.length &&
      expected.every((id, idx) => order[idx] === id);
    return { isCorrect, scoreRatio: isCorrect ? 1 : 0 };
  }

  if (type === 'spot_the_mistake') {
    const isCorrect = Boolean(userResponse?.lineId && userResponse.lineId === data.mistake_line_id);
    return { isCorrect, scoreRatio: isCorrect ? 1 : 0 };
  }

  if (type === 'speed_match') {
    const pairs = data.pairs || [];
    const matched = userResponse?.matches || {};
    const allCorrect =
      pairs.length > 0 &&
      pairs.every((p) => matched[p.id] === p.id);
    return { isCorrect: allCorrect, scoreRatio: allCorrect ? 1 : 0 };
  }

  if (type === 'elimination_drill') {
    const selectedIds = Array.isArray(userResponse?.eliminatedIds) ? userResponse.eliminatedIds : [];
    const wrongIds = (data.options || []).filter((o) => o.is_obviously_wrong).map((o) => o.id);
    const needed = data.eliminate_count || wrongIds.length;
    const isCorrect =
      selectedIds.length === needed &&
      selectedIds.every((id) => wrongIds.includes(id));
    return { isCorrect, scoreRatio: isCorrect ? 1 : 0 };
  }

  if (type === 'drag_drop_slots') {
    const values = userResponse?.slotValues || {};
    const slots = data.slots || [];
    const slotResults = {};
    let correctSlots = 0;

    for (const slot of slots) {
      const val = values[slot.slot_id] ?? '';
      const ok = isNumericAnswerMatch(val, slot.accepted_answers || [], slot.tolerance ?? 0);
      slotResults[slot.slot_id] = ok;
      if (ok) correctSlots += 1;
    }

    const isCorrect = slots.length > 0 && correctSlots === slots.length;
    return {
      isCorrect,
      scoreRatio: slots.length > 0 ? correctSlots / slots.length : 0,
      slotResults,
    };
  }

  if (type === 'bucket_sorting') {
    const assignments = userResponse?.assignments || {};
    const items = data.items || [];
    const isCorrect =
      items.length > 0 &&
      items.every((item) => assignments[item.id] === item.correct_bucket_id);
    return { isCorrect, scoreRatio: isCorrect ? 1 : 0 };
  }

  if (type === 'counterexample_hunter') {
    const target = (data.candidates || []).find((c) => c.id === userResponse?.candidateId);
    const isCorrect = Boolean(target?.is_counterexample);
    return { isCorrect, scoreRatio: isCorrect ? 1 : 0 };
  }

  if (type === 'scaffolded_word_problem') {
    if (data.guided_proof) {
      const proof = data.guided_proof;
      const values = userResponse?.values || {};
      const slotResults = {};
      let total = 0;
      let correctCount = 0;

      for (const line of proof.lines || []) {
        if (line.kind === 'bbt') {
          for (const s of line.slots || []) {
            total += 1;
            const ok = String(values[s.id] ?? '').trim() === String(s.correct);
            slotResults[s.id] = ok;
            if (ok) correctCount += 1;
          }
        } else if (line.text) {
          const matches = [...line.text.matchAll(/\\placeholder\[([a-zA-Z0-9_-]+)\]\{[^}]*\}/g)];
          for (const m of matches) {
            const sid = m[1];
            const accepted = proof.slots?.[sid]?.accepted || [];
            total += 1;
            const ok = isNumericAnswerMatch(values[sid] ?? '', accepted, 0);
            slotResults[sid] = ok;
            if (ok) correctCount += 1;
          }
        }
      }

      const isCorrect = total > 0 && correctCount === total;
      return {
        isCorrect,
        scoreRatio: total > 0 ? correctCount / total : 0,
        slotResults,
      };
    }

    const isCorrect = Boolean(userResponse?.completedAll);
    const ratio = Number.isFinite(userResponse?.scoreRatio) ? userResponse.scoreRatio : (isCorrect ? 1 : 0);
    return { isCorrect, scoreRatio: ratio };
  }

  if (type === 'noise_filter_sufficiency') {
    const selected = Array.isArray(userResponse?.selectedIds) ? userResponse.selectedIds : [];
    const essentialIds = (data.segments || []).filter((s) => s.is_essential).map((s) => s.id);
    const isCorrect =
      essentialIds.length > 0 &&
      selected.length === essentialIds.length &&
      essentialIds.every((id) => selected.includes(id));
    return { isCorrect, scoreRatio: isCorrect ? 1 : 0 };
  }

  return { isCorrect: false, scoreRatio: 0 };
}

/**
 * Luật chống cày XP ảo:
 * - Lần 1 hoàn thành chặng: 100% XP
 * - Làm lại trong cùng ngày: 20% XP (tối đa 1 lần/chặng/ngày)
 * - Phòng cấp cứu lỗi sai: không giới hạn XP
 */
export function calculateAwardedXp(baseXp, stageKey, dailyClaims = {}, options = {}) {
  const { isEmergencyRoom = false, hintPenalty = 0, bonusXp = 0 } = options;
  const rawTotal = Math.max(0, Math.round(baseXp + bonusXp - hintPenalty));
  if (isEmergencyRoom || !stageKey) {
    return { awardedXp: rawTotal, multiplier: 1, nextClaims: dailyClaims };
  }

  const todayStr = new Date().toLocaleDateString('en-CA');
  const prevClaimsForDay = dailyClaims[todayStr] || {};
  const count = Number(prevClaimsForDay[stageKey] || 0);

  let multiplier = 1;
  if (count === 1) multiplier = 0.2;
  else if (count >= 2) multiplier = 0;

  const awardedXp = Math.round(rawTotal * multiplier);
  const nextClaims = {
    [todayStr]: {
      ...prevClaimsForDay,
      [stageKey]: count + 1,
    },
  };

  return { awardedXp, multiplier, nextClaims };
}
