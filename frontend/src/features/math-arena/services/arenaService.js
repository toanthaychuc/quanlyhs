import supabase from '../../../lib/supabase';
import { getGamification, updateGamification } from '../../../services/examService';
import { TIKZ_BUCKET } from '../../../services/tikzAssetService';
import { runDedupedSync, invalidateSyncCache } from '../../../utils/syncThrottle';
import { MOCK_SEED_QUESTIONS } from '../data/mockSeedQuestions';
import { resolveCanonicalTopicId } from '../constants/arenaCurriculum';
import { DIFFICULTY_TO_STAGE, STAGE_TO_DIFFICULTY } from '../constants/arenaConfig';
import { calculateAwardedXp } from '../utils/gradingEngine';

const QUESTIONS_KEY = 'edumanager_arena_questions_v1';
const PROFILES_KEY = 'edumanager_arena_profiles_v1';
const MASTERY_KEY = 'edumanager_arena_mastery_v1';
const ATTEMPTS_KEY = 'edumanager_arena_attempts_v1';
const EXAM_DATE_KEY = 'edumanager_arena_target_exam_date_v1';

const DEFAULT_TARGET_EXAM_DATE = '2027-06-26';
const ENABLE_LEGACY_ARENA_BANK = false;
const FALLBACK_V2_TOPICS = ['g10-b15', 'g10-b16', 'g10-b17', 'g10-b18', 'g10-c6', 'g10-b19', 'g10-b20', 'g10-b21', 'g10-b22', 'g10-c7', 'g10-b23', 'g10-b24', 'g10-b25', 'g10-c8', 'g10-b26', 'g10-b27', 'g10-c9', 'g11-b18', 'g11-b19', 'g11-b20', 'g11-b21', 'g11-c6', 'g11-b22', 'g11-b23', 'g11-b24', 'g11-b25', 'g11-b26', 'g11-b27', 'g11-c7', 'g11-b28', 'g11-b29', 'g11-b30', 'g11-c8', 'g11-b31', 'g11-b32', 'g11-b33', 'g11-c9', 'g12-b1', 'g12-b11', 'g12-b12', 'g12-b13', 'g12-c4', 'g12-b14', 'g12-b15', 'g12-b16', 'g12-b17', 'g12-c5', 'g12-b18', 'g12-b19', 'g12-c6'];
const staticBankCache = new Map();
const v2TopicBankCache = new Map();
let v2ManifestCache = null;
// Avoid hammering Supabase with failing 404 requests before arena SQL migration is applied
let arenaTablesMissing = false;

function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return code === 'PGRST205' || code === '42P01' || msg.includes('could not find the table') || msg.includes('404');
}

async function fetchV2ManifestTopics() {
  if (v2ManifestCache) return v2ManifestCache;
  if (typeof fetch !== 'function') return FALLBACK_V2_TOPICS;
  try {
    const res = await fetch('/arena_bank/v2/manifest.json');
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('json')) {
      v2ManifestCache = FALLBACK_V2_TOPICS;
      return v2ManifestCache;
    }
    const data = await res.json();
    const list = Array.isArray(data?.topics) ? data.topics.filter(Boolean) : FALLBACK_V2_TOPICS;
    v2ManifestCache = list;
    return list;
  } catch {
    v2ManifestCache = FALLBACK_V2_TOPICS;
    return v2ManifestCache;
  }
}

export async function fetchCuratedTopicBank(topicId) {
  const canonical = resolveCanonicalTopicId(topicId);
  if (!canonical) return [];
  if (v2TopicBankCache.has(canonical)) return v2TopicBankCache.get(canonical);
  if (typeof fetch !== 'function') return [];

  try {
    const res = await fetch(`/arena_bank/v2/${encodeURIComponent(canonical)}.json`);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('json')) {
      v2TopicBankCache.set(canonical, []);
      return [];
    }
    const data = await res.json();
    const rawList = Array.isArray(data) ? data : (Array.isArray(data?.questions) ? data.questions : []);
    const list = rawList.map(normalizeArenaQuestion).filter(Boolean);
    v2TopicBankCache.set(canonical, list);
    return list;
  } catch {
    v2TopicBankCache.set(canonical, []);
    return [];
  }
}

async function fetchStaticGradeBank(grade) {
  const g = Number(grade);
  if (![10, 11, 12].includes(g)) return [];
  if (staticBankCache.has(g)) return staticBankCache.get(g);
  if (typeof fetch !== 'function') return [];
  try {
    const res = await fetch(`/arena_bank/grade${g}.json`);
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data) ? data : [];
    staticBankCache.set(g, list);
    return list;
  } catch {
    return [];
  }
}

const isSupabaseReady = () =>
  Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function getMondayIsoDate(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toLocaleDateString('en-CA');
}

export function normalizeArenaQuestion(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const payload = raw.payload && typeof raw.payload === 'object' ? raw.payload : raw;
  const meta = payload.metadata || {};
  const difficulty = raw.difficulty || meta.difficulty || STAGE_TO_DIFFICULTY[raw.stage] || 'nhan_biet';
  const stage = Number(raw.stage || payload.stage || DIFFICULTY_TO_STAGE[difficulty] || 1);
  const topicId = resolveCanonicalTopicId(raw.topic_id || payload.topic_id || 'g12-b1');

  return {
    id: raw.id || payload.id || `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: raw.type || payload.type || 'mcq',
    status: raw.status || payload.status || 'published',
    topic_id: topicId,
    stage: Math.min(4, Math.max(1, stage)),
    metadata: {
      ...meta,
      id6: raw.id6 || meta.id6 || '',
      grade: Number(raw.grade || meta.grade || (topicId.startsWith('g10') ? 10 : topicId.startsWith('g11') ? 11 : 12)),
      difficulty,
      content_focus: raw.content_focus || meta.content_focus || 'van_dung_nhanh',
      xp_reward: Number(meta.xp_reward || (stage === 1 ? 10 : stage === 2 ? 15 : stage === 3 ? 20 : 30)),
      error_tags: Array.isArray(raw.error_tags) ? raw.error_tags : Array.isArray(meta.error_tags) ? meta.error_tags : [],
    },
    prompt: payload.prompt || { text: '', assets: [] },
    interaction_data: payload.interaction_data || {},
    socratic_hints: Array.isArray(payload.socratic_hints) ? payload.socratic_hints : [],
    solution: payload.solution || { text: '', assets: [] },
    feedback: payload.feedback || { correct_message: 'Chính xác!', diagnostic_explanation: '' },
  };
}

function questionToDbRow(q, createdBy = null) {
  const norm = normalizeArenaQuestion(q);
  return {
    id: norm.id,
    id6: norm.metadata.id6 || null,
    topic_id: norm.topic_id,
    grade: Number(norm.metadata.grade) || 12,
    stage: norm.stage,
    type: norm.type,
    status: norm.status || 'draft',
    difficulty: norm.metadata.difficulty || 'nhan_biet',
    content_focus: norm.metadata.content_focus || 'van_dung_nhanh',
    payload: norm,
    error_tags: norm.metadata.error_tags || [],
    created_by: createdBy,
    updated_at: new Date().toISOString(),
  };
}

// ─── QUESTIONS BANK ──────────────────────────────────────────────────────────

export async function getArenaQuestions({ grade = null, includeDrafts = false } = {}) {
  const localCustom = readJson(QUESTIONS_KEY, []);
  const byId = new Map();

  // Chỉ nạp bộ câu hỏi biên soạn chuẩn Duolingo (v2) theo manifest
  const v2Topics = await fetchV2ManifestTopics();
  const filteredV2Topics = grade
    ? v2Topics.filter((tid) => {
        const prefix = `g${Number(grade)}-`;
        return String(tid).startsWith(prefix);
      })
    : v2Topics;
  const v2Chunks = await Promise.all(filteredV2Topics.map((tid) => fetchCuratedTopicBank(tid)));
  for (const chunk of v2Chunks) {
    for (const item of chunk) {
      const n = normalizeArenaQuestion(item);
      if (n) byId.set(n.id, n);
    }
  }

  if (ENABLE_LEGACY_ARENA_BANK) {
    const gradesToLoad = grade ? [Number(grade)] : [10, 11, 12];
    const staticChunks = await Promise.all(gradesToLoad.map((g) => fetchStaticGradeBank(g)));
    for (const chunk of staticChunks) {
      for (const item of chunk) {
        const n = normalizeArenaQuestion(item);
        if (n) byId.set(n.id, n);
      }
    }

    for (const seed of MOCK_SEED_QUESTIONS) {
      const n = normalizeArenaQuestion(seed);
      if (n) byId.set(n.id, n);
    }
  }

  for (const item of Array.isArray(localCustom) ? localCustom : []) {
    const n = normalizeArenaQuestion(item);
    if (n) byId.set(n.id, n);
  }

  if (isSupabaseReady() && !arenaTablesMissing) {
    const cacheKey = `arena:questions:${grade ? Number(grade) : 'all'}:${includeDrafts ? 'drafts' : 'pub'}`;
    try {
      const data = await runDedupedSync(
        cacheKey,
        async () => {
          let query = supabase
            .from('game_questions')
            .select('id,id6,topic_id,grade,stage,type,status,difficulty,content_focus,payload,error_tags,created_at,updated_at')
            .order('created_at', { ascending: false });
          if (!includeDrafts) query = query.eq('status', 'published');
          if (grade) query = query.eq('grade', Number(grade));
          const { data: rows, error } = await query;
          if (isMissingTableError(error)) {
            arenaTablesMissing = true;
            return null;
          }
          if (error) return null;
          return Array.isArray(rows) ? rows : null;
        },
        300000
      );
      if (Array.isArray(data)) {
        for (const row of data) {
          const n = normalizeArenaQuestion(row);
          if (n) byId.set(n.id, n);
        }
      }
    } catch {}
  }

  const all = Array.from(byId.values());
  return includeDrafts ? all : all.filter((q) => q.status === 'published');
}

export async function upsertArenaQuestions(questionsList = [], createdBy = null) {
  const normalizedList = questionsList.map(normalizeArenaQuestion).filter(Boolean);
  if (normalizedList.length === 0) return { success: true, count: 0 };

  const localExisting = readJson(QUESTIONS_KEY, []);
  const localMap = new Map((Array.isArray(localExisting) ? localExisting : []).map((q) => [q.id, q]));
  for (const q of normalizedList) {
    localMap.set(q.id, q);
  }
  writeJson(QUESTIONS_KEY, Array.from(localMap.values()));

  if (isSupabaseReady()) {
    try {
      const rows = normalizedList.map((q) => questionToDbRow(q, createdBy));
      const { error } = await supabase.from('game_questions').upsert(rows, { onConflict: 'id' });
      if (error) {
        return { success: true, count: normalizedList.length, cloudWarning: error.message };
      }
      invalidateSyncCache('arena:questions:');
    } catch (err) {
      return { success: true, count: normalizedList.length, cloudWarning: err.message };
    }
  }

  return { success: true, count: normalizedList.length };
}

export async function deleteArenaQuestion(questionId) {
  if (!questionId) return { success: false };
  const localExisting = readJson(QUESTIONS_KEY, []);
  const filtered = (Array.isArray(localExisting) ? localExisting : []).filter((q) => q.id !== questionId);
  writeJson(QUESTIONS_KEY, filtered);

  if (isSupabaseReady()) {
    try {
      await supabase.from('game_questions').delete().eq('id', questionId);
      invalidateSyncCache('arena:questions:');
    } catch {}
  }
  return { success: true };
}

export async function uploadArenaSvgAsset(file) {
  if (!file || !isSupabaseReady()) {
    return { success: false, error: 'Chưa cấu hình Supabase Storage.' };
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `arena/${safeName}`;
  const { error } = await supabase.storage
    .from(TIKZ_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type || 'image/svg+xml',
      upsert: true,
    });
  if (error) return { success: false, error: error.message };

  const base = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  return {
    success: true,
    path: storagePath,
    url: `${base}/storage/v1/object/public/${TIKZ_BUCKET}/${storagePath}`,
  };
}

// ─── USER GAME PROFILE ───────────────────────────────────────────────────────

function createDefaultProfile(userId) {
  return {
    user_id: userId,
    current_streak: 0,
    longest_streak: 0,
    last_active_date: null,
    streak_freezes: 1,
    total_xp: 0,
    weekly_xp: 0,
    weekly_xp_reset_at: getMondayIsoDate(),
    league_tier: '8_plus',
    hearts: 3,
    pinned_topics: [],
    arena_badges: [],
    daily_stage_claims: {},
  };
}

function normalizeWeeklyReset(profile) {
  const monday = getMondayIsoDate();
  if (profile.weekly_xp_reset_at !== monday) {
    return {
      ...profile,
      weekly_xp: 0,
      weekly_xp_reset_at: monday,
    };
  }
  return profile;
}

export async function getUserArenaProfile(userId, isGuest = false) {
  const effectiveId = isGuest || !userId ? 'guest_local' : String(userId);
  const allLocal = readJson(PROFILES_KEY, {});
  let profile = allLocal[effectiveId]
    ? { ...createDefaultProfile(effectiveId), ...allLocal[effectiveId] }
    : createDefaultProfile(effectiveId);

  if (!isGuest && effectiveId !== 'guest_local' && isSupabaseReady() && !arenaTablesMissing) {
    try {
      const { data, error } = await supabase
        .from('user_game_profiles')
        .select('*')
        .eq('user_id', effectiveId)
        .single();
      if (isMissingTableError(error)) {
        arenaTablesMissing = true;
      } else if (!error && data) {
        profile = { ...profile, ...data };
      }
    } catch {}
  }

  profile = normalizeWeeklyReset(profile);
  allLocal[effectiveId] = profile;
  writeJson(PROFILES_KEY, allLocal);
  return profile;
}

export async function saveUserArenaProfile(profile, isGuest = false) {
  const effectiveId = isGuest || !profile?.user_id ? 'guest_local' : String(profile.user_id);
  const normalized = { ...createDefaultProfile(effectiveId), ...profile, user_id: effectiveId };
  const allLocal = readJson(PROFILES_KEY, {});
  allLocal[effectiveId] = normalized;
  writeJson(PROFILES_KEY, allLocal);

  if (!isGuest && effectiveId !== 'guest_local' && isSupabaseReady()) {
    try {
      await supabase
        .from('user_game_profiles')
        .upsert({ ...normalized, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    } catch {}
  }
  return normalized;
}

export async function getAllArenaProfiles() {
  const localMap = readJson(PROFILES_KEY, {});
  const merged = { ...localMap };
  if (isSupabaseReady()) {
    try {
      const { data, error } = await supabase.from('user_game_profiles').select('*');
      if (!error && Array.isArray(data)) {
        for (const row of data) {
          merged[row.user_id] = normalizeWeeklyReset({ ...createDefaultProfile(row.user_id), ...row });
        }
      }
    } catch {}
  }
  return Object.values(merged).filter((p) => p.user_id && p.user_id !== 'guest_local');
}

// ─── TOPIC MASTERY ───────────────────────────────────────────────────────────

export async function getUserTopicMasteryMap(userId, isGuest = false) {
  const effectiveId = isGuest || !userId ? 'guest_local' : String(userId);
  const allLocal = readJson(MASTERY_KEY, {});
  const map = { ...(allLocal[effectiveId] || {}) };

  if (!isGuest && effectiveId !== 'guest_local' && isSupabaseReady() && !arenaTablesMissing) {
    try {
      const { data, error } = await supabase
        .from('user_topic_mastery')
        .select('*')
        .eq('user_id', effectiveId);
      if (isMissingTableError(error)) {
        arenaTablesMissing = true;
      } else if (!error && Array.isArray(data)) {
        for (const row of data) {
          map[row.topic_id] = row;
        }
        allLocal[effectiveId] = map;
        writeJson(MASTERY_KEY, allLocal);
      }
    } catch {}
  }
  return map;
}

export async function updateTopicMasteryStage({
  userId,
  isGuest = false,
  topicId,
  completedStage,
  nodeId = null,
  totalNodes = 0,
  isExtendedPack = false,
  isLeapfrog = false,
}) {
  const effectiveId = isGuest || !userId ? 'guest_local' : String(userId);
  const canonicalId = resolveCanonicalTopicId(topicId);
  const allLocal = readJson(MASTERY_KEY, {});
  const userMap = { ...(allLocal[effectiveId] || {}) };
  const prev = userMap[canonicalId] || {
    user_id: effectiveId,
    topic_id: canonicalId,
    unlocked_stage: 1,
    mastery_percent: 0,
    has_master_crown: false,
    completed_stages: [],
    completed_nodes: [],
  };

  // Seed completed_nodes from legacy completed_stages if missing
  const completedNodes = new Set(
    Array.isArray(prev.completed_nodes)
      ? prev.completed_nodes
      : (prev.completed_stages || [])
          .map((s) => Number(s))
          .filter((n) => n >= 1 && n <= 4)
          .map((n) => `stage-${n}`)
  );

  const completedSet = new Set(prev.completed_stages || []);
  const effectiveNodeId = nodeId || (completedStage ? `stage-${Number(completedStage)}` : null);

  if (isLeapfrog && !isExtendedPack) {
    completedSet.add(1);
    completedSet.add(2);
    completedSet.add(3);
    completedNodes.add('stage-1');
    completedNodes.add('stage-2');
    completedNodes.add('stage-3');
  } else {
    if (effectiveNodeId) completedNodes.add(effectiveNodeId);
    // Only mark a core stage-N done when finishing that exact stage node
    if (effectiveNodeId && /^stage-[1-4]$/.test(effectiveNodeId)) {
      completedSet.add(Number(effectiveNodeId.slice(6)));
    } else if (!isExtendedPack && completedStage) {
      completedSet.add(Number(completedStage));
    }
  }

  let masteryPercent = 0;
  if (totalNodes > 0) {
    const cappedDone = Math.min(totalNodes, completedNodes.size);
    masteryPercent = Math.round((cappedDone / totalNodes) * 100);
  } else {
    const coreDoneCount = [1, 2, 3, 4].filter((s) => completedSet.has(s)).length;
    masteryPercent = Math.round((coreDoneCount / 4) * 100);
  }
  const hasMasterCrown = prev.has_master_crown || completedNodes.has('stage-4') || completedSet.has(4);

  let nextUnlocked = prev.unlocked_stage || 1;
  if (isLeapfrog && !isExtendedPack) nextUnlocked = 4;
  else if (
    effectiveNodeId &&
    /^stage-[1-4]$/.test(effectiveNodeId) &&
    Number(effectiveNodeId.slice(6)) >= nextUnlocked &&
    nextUnlocked < 4
  ) {
    nextUnlocked = Math.min(4, Number(effectiveNodeId.slice(6)) + 1);
  }

  const nextRecord = {
    user_id: effectiveId,
    topic_id: canonicalId,
    unlocked_stage: nextUnlocked,
    mastery_percent: masteryPercent,
    has_master_crown: hasMasterCrown,
    completed_stages: Array.from(completedSet).sort((a, b) => a - b),
    completed_nodes: Array.from(completedNodes),
    updated_at: new Date().toISOString(),
  };

  userMap[canonicalId] = nextRecord;
  allLocal[effectiveId] = userMap;
  writeJson(MASTERY_KEY, allLocal);

  if (!isGuest && effectiveId !== 'guest_local' && isSupabaseReady()) {
    try {
      await supabase.from('user_topic_mastery').upsert(nextRecord, { onConflict: 'user_id,topic_id' });
    } catch {}
  }

  return { record: nextRecord, fullMap: userMap };
}

// ─── ATTEMPTS & EMERGENCY ROOM ───────────────────────────────────────────────

export async function recordQuestionAttempt({
  userId,
  isGuest = false,
  question,
  isCorrect,
  hintsUsed = 0,
  isEmergencyResolve = false,
}) {
  const effectiveId = isGuest || !userId ? 'guest_local' : String(userId);
  const allLocal = readJson(ATTEMPTS_KEY, {});
  const list = Array.isArray(allLocal[effectiveId]) ? [...allLocal[effectiveId]] : [];

  const attempt = {
    id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    user_id: effectiveId,
    question_id: question.id,
    topic_id: resolveCanonicalTopicId(question.topic_id),
    is_correct: Boolean(isCorrect),
    hints_used: Number(hintsUsed) || 0,
    triggered_error_tags: !isCorrect ? question.metadata?.error_tags || [] : [],
    is_resolved: Boolean(isCorrect),
    created_at: new Date().toISOString(),
  };

  // Nếu đang sửa câu ở Phòng cấp cứu và làm đúng -> đánh dấu resolved các lần sai trước của câu này
  if (isEmergencyResolve && isCorrect) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].question_id === question.id && !list[i].is_resolved) {
        list[i] = { ...list[i], is_resolved: true };
      }
    }
  }

  list.unshift(attempt);
  allLocal[effectiveId] = list.slice(0, 500);
  writeJson(ATTEMPTS_KEY, allLocal);

  if (!isGuest && effectiveId !== 'guest_local' && isSupabaseReady()) {
    try {
      if (isEmergencyResolve && isCorrect) {
        await supabase
          .from('user_question_attempts')
          .update({ is_resolved: true })
          .eq('user_id', effectiveId)
          .eq('question_id', question.id)
          .eq('is_resolved', false);
      }
      await supabase.from('user_question_attempts').insert({
        user_id: effectiveId,
        question_id: attempt.question_id,
        topic_id: attempt.topic_id,
        is_correct: attempt.is_correct,
        hints_used: attempt.hints_used,
        triggered_error_tags: attempt.triggered_error_tags,
        is_resolved: attempt.is_resolved,
      });
      invalidateSyncCache(`arena:attempts:${effectiveId}`);
    } catch {}
  }

  return attempt;
}

export async function getUserAttempts(userId, isGuest = false, { localOnly = false } = {}) {
  const effectiveId = isGuest || !userId ? 'guest_local' : String(userId);
  const allLocal = readJson(ATTEMPTS_KEY, {});
  const localList = Array.isArray(allLocal[effectiveId]) ? allLocal[effectiveId] : [];

  if (!localOnly && !isGuest && effectiveId !== 'guest_local' && isSupabaseReady() && !arenaTablesMissing) {
    try {
      const data = await runDedupedSync(
        `arena:attempts:${effectiveId}`,
        async () => {
          const { data: rows, error } = await supabase
            .from('user_question_attempts')
            .select('id,user_id,question_id,topic_id,is_correct,hints_used,triggered_error_tags,is_resolved,created_at')
            .eq('user_id', effectiveId)
            .order('created_at', { ascending: false })
            .limit(200);
          if (isMissingTableError(error)) {
            arenaTablesMissing = true;
            return null;
          }
          if (error) return null;
          return Array.isArray(rows) ? rows : null;
        },
        60000
      );
      if (Array.isArray(data)) {
        allLocal[effectiveId] = data;
        writeJson(ATTEMPTS_KEY, allLocal);
        return data;
      }
    } catch {}
  }
  return localList;
}

export async function getAttemptsForUsers(userIds = []) {
  const idSet = new Set(userIds.map(String));
  const allLocal = readJson(ATTEMPTS_KEY, {});
  let combined = [];
  for (const uid of idSet) {
    if (Array.isArray(allLocal[uid])) combined.push(...allLocal[uid]);
  }

  if (isSupabaseReady() && userIds.length > 0) {
    try {
      const { data, error } = await supabase
        .from('user_question_attempts')
        .select('*')
        .in('user_id', Array.from(idSet))
        .order('created_at', { ascending: false })
        .limit(1000);
      if (!error && Array.isArray(data)) {
        combined = data;
      }
    } catch {}
  }
  return combined;
}

// ─── UNIFIED XP & STREAK BRIDGE (SYNC WITH RANK CÚ) ────────────────────────

export async function completeArenaSessionAndSync({
  userId,
  isGuest = false,
  isTeacher = false,
  stageKey = null,
  baseXp = 20,
  resilienceBonus = 0,
  hintPenalty = 0,
  isEmergencyRoom = false,
  resolvedErrorCount = 0,
  recoveredHearts = 0,
}) {
  const profile = await getUserArenaProfile(userId, isGuest);
  const { awardedXp, multiplier, nextClaims } = calculateAwardedXp(
    baseXp,
    stageKey,
    profile.daily_stage_claims || {},
    { isEmergencyRoom, hintPenalty, bonusXp: resilienceBonus }
  );

  const today = new Date();
  const todayStr = today.toLocaleDateString('en-CA');
  const isWeekend = today.getDay() === 0 || today.getDay() === 6;

  let nextStreak = profile.current_streak || 0;
  let nextFreezes = Number(profile.streak_freezes ?? 1);
  let lastActive = profile.last_active_date;

  if (!lastActive) {
    nextStreak = 1;
  } else if (lastActive !== todayStr) {
    const diffDays = Math.round(
      (new Date(todayStr).getTime() - new Date(lastActive).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 1) {
      nextStreak += 1;
    } else if (diffDays === 2 && nextFreezes > 0) {
      // Dùng 1 Bùa giữ lửa tự động nếu nghỉ đúng 1 ngày
      nextFreezes -= 1;
      nextStreak += 1;
    } else if (diffDays > 1) {
      nextStreak = 1;
    }
  }

  // Tặng Bùa giữ lửa khi ôn cuối tuần hoặc tự sửa >= 3 lỗi
  if ((isWeekend && lastActive !== todayStr) || resolvedErrorCount >= 3) {
    nextFreezes = Math.min(5, nextFreezes + 1);
  }

  const nextLongest = Math.max(profile.longest_streak || 0, nextStreak);
  const nextHearts = Math.min(3, Math.max(0, (profile.hearts ?? 3) + recoveredHearts));

  // Tự động mở khóa một số huy hiệu thực chiến đơn giản
  const badgeSet = new Set(profile.arena_badges || []);
  if (resolvedErrorCount >= 1) badgeSet.add('rescue_hero');

  const updatedProfile = await saveUserArenaProfile(
    {
      ...profile,
      current_streak: nextStreak,
      longest_streak: nextLongest,
      last_active_date: todayStr,
      streak_freezes: nextFreezes,
      total_xp: (profile.total_xp || 0) + awardedXp,
      weekly_xp: (profile.weekly_xp || 0) + awardedXp,
      hearts: nextHearts,
      arena_badges: Array.from(badgeSet),
      daily_stage_claims: nextClaims,
    },
    isGuest
  );

  // Đồng bộ 1 nguồn XP & Streak sang bảng `gamification` (Rank Cú + Bảng Xếp hạng chung) cho HS chính thức
  if (!isGuest && !isTeacher && userId && awardedXp > 0) {
    try {
      const currentGami = await getGamification(userId);
      await updateGamification(userId, {
        ...currentGami,
        xp: (currentGami?.xp || 0) + awardedXp,
        streak: Math.max(currentGami?.streak || 0, nextStreak),
        lastActiveDate: todayStr,
      });
    } catch (err) {
      console.warn('[arenaService] Không thể đồng bộ gamification:', err);
    }
  }

  return {
    profile: updatedProfile,
    awardedXp,
    xpMultiplier: multiplier,
    streakCount: nextStreak,
  };
}

export function getArenaTargetExamDate() {
  try {
    return localStorage.getItem(EXAM_DATE_KEY) || DEFAULT_TARGET_EXAM_DATE;
  } catch {
    return DEFAULT_TARGET_EXAM_DATE;
  }
}

export function saveArenaTargetExamDate(isoDate) {
  try {
    if (isoDate) localStorage.setItem(EXAM_DATE_KEY, isoDate);
  } catch {}
}

export function getDaysUntilExam(targetIsoDate = getArenaTargetExamDate()) {
  const today = new Date();
  const target = new Date(targetIsoDate);
  if (Number.isNaN(target.getTime())) return 0;
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}
