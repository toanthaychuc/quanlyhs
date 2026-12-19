import supabase from '../lib/supabase';
import { getSetting, saveSetting } from '../services/settingService';
import { runDedupedSync, invalidateSyncCache } from '../utils/syncThrottle';

export const AVATAR_OPTIONS = [
  '/avatars/dino-green.jpg',
  '/avatars/dino-pink.jpg',
  '/avatars/bear-brown.jpg',
  '/avatars/bear-polar.jpg',
  '/avatars/bear-panda.jpg',
  '/avatars/bunny-pink.jpg',
  '/avatars/cat-cream.jpg',
  '/avatars/shiba-happy.jpg',
  '/avatars/capybara-yuzu.jpg',
  '/avatars/penguin-blue.jpg',
  '/avatars/frog-mint.svg',
  '/avatars/duck-yellow.jpg',
  '/avatars/koala-gray.svg',
  '/avatars/fox-orange.svg',
  '/avatars/piggy-pink.svg',
  '/avatars/whale-sky.svg',
  '/avatars/octopus-lavender.svg',
  '/avatars/alpaca-cream.svg',
  '/avatars/hedgehog-peach.svg',
  '/avatars/red-panda.svg',
  '/avatars/unicorn-pastel.svg',
  '/avatars/lion-sunny.svg',
  '/avatars/seal-milk.svg',
  '/avatars/otter-tea.svg',
];

export const DEFAULT_AVATAR = AVATAR_OPTIONS[0];

export const FRAME_OPTIONS = [
  { id: 'default', name: 'Mặc định', style: { border: '2px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' } },
  { id: 'gold', name: 'Vàng Kim', style: { border: '2px solid #fbbf24', boxShadow: '0 0 10px rgba(251, 191, 36, 0.5), inset 0 0 5px rgba(251, 191, 36, 0.3)' } },
  { id: 'neon', name: 'Neon', style: { border: '2px solid #22d3ee', boxShadow: '0 0 15px rgba(34, 211, 238, 0.6), inset 0 0 10px rgba(34, 211, 238, 0.4)' } },
  { id: 'rainbow', name: 'Cầu vồng', style: { padding: '3px', background: 'linear-gradient(45deg, #f87171, #fbbf24, #34d399, #60a5fa, #c084fc)', border: 'none' } }
];

const TEACHER_APPEARANCE_SETTING_KEY = 'teacher_profile_appearance';
const APPEARANCE_KEY_PREFIX = 'appearance_';
const ALL_APPEARANCES_CACHE_KEY = 'edumanager_all_appearances';

const isSupabaseReady = () =>
  Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

export function normalizeAvatarUrl(url) {
  if (!url || typeof url !== 'string') return DEFAULT_AVATAR;
  if (url.includes('api.dicebear.com') || url.includes('ui-avatars.com')) {
    return DEFAULT_AVATAR;
  }
  return AVATAR_OPTIONS.includes(url) ? url : DEFAULT_AVATAR;
}

export function getFrameStyle(frameId) {
  return FRAME_OPTIONS.find((f) => f.id === frameId)?.style || {};
}

function getTargetId(isTeacher, studentId) {
  if (isTeacher) return 'teacher';
  if (studentId && studentId !== 'khach_tudolamde@gmail.com') return String(studentId);
  return '';
}

function getScopedKeys(isTeacher, studentId) {
  if (isTeacher) {
    return { avatarKey: 'edumanager_teacher_avatar', frameKey: 'edumanager_teacher_frame' };
  }
  if (studentId) {
    return { avatarKey: `edumanager_student_avatar_${studentId}`, frameKey: `edumanager_student_frame_${studentId}` };
  }
  return { avatarKey: 'edumanager_avatar', frameKey: 'edumanager_frame' };
}

export function getCachedAppearances() {
  try {
    const raw = localStorage.getItem(ALL_APPEARANCES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {};
}

function updateCachedAppearanceEntry(targetId, appearance) {
  if (!targetId) return;
  try {
    const map = getCachedAppearances();
    map[targetId] = appearance;
    localStorage.setItem(ALL_APPEARANCES_CACHE_KEY, JSON.stringify(map));
  } catch {}
}

export function getProfileAppearance({ isTeacher, studentId } = {}) {
  const { avatarKey, frameKey } = getScopedKeys(isTeacher, studentId);
  try {
    const targetId = getTargetId(isTeacher, studentId);
    const cachedMap = getCachedAppearances();
    const fromMap = targetId ? cachedMap[targetId] : null;
    // Chỉ dùng key chung 'edumanager_avatar' khi không có targetId (chế độ khách),
    // tuyệt đối không dùng fallback từ avatar giáo viên sang học sinh.
    const rawAvatar =
      localStorage.getItem(avatarKey) ||
      fromMap?.avatar ||
      (!targetId ? localStorage.getItem('edumanager_avatar') : null) ||
      DEFAULT_AVATAR;
    const avatar = normalizeAvatarUrl(rawAvatar);
    const frame =
      localStorage.getItem(frameKey) ||
      fromMap?.frame ||
      (!targetId ? localStorage.getItem('edumanager_frame') : null) ||
      'default';
    return { avatar, frame };
  } catch {
    return { avatar: DEFAULT_AVATAR, frame: 'default' };
  }
}

export async function saveProfileAppearance({ avatar, frame, isTeacher, studentId }) {
  const { avatarKey, frameKey } = getScopedKeys(isTeacher, studentId);
  const safeAvatar = normalizeAvatarUrl(avatar);
  const safeFrame = frame || 'default';
  const targetId = getTargetId(isTeacher, studentId);
  const payload = { avatar: safeAvatar, frame: safeFrame };

  try {
    localStorage.setItem(avatarKey, safeAvatar);
    localStorage.setItem(frameKey, safeFrame);
    if (targetId) {
      updateCachedAppearanceEntry(targetId, payload);
    } else {
      localStorage.setItem('edumanager_avatar', safeAvatar);
      localStorage.setItem('edumanager_frame', safeFrame);
    }
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('avatar_updated', { detail: { targetId, ...payload } }));
  }

  if (targetId) {
    await saveSetting(`${APPEARANCE_KEY_PREFIX}${targetId}`, payload);
  }
  if (isTeacher) {
    await saveSetting(TEACHER_APPEARANCE_SETTING_KEY, payload);
  }
  invalidateSyncCache('appearances:');
}

export async function syncTeacherProfileAppearance() {
  return syncProfileAppearance({ isTeacher: true });
}

export async function syncProfileAppearance({ isTeacher, studentId } = {}) {
  const targetId = getTargetId(isTeacher, studentId);
  if (!targetId) return getProfileAppearance({ isTeacher, studentId });

  try {
    let cloud = await getSetting(`${APPEARANCE_KEY_PREFIX}${targetId}`, null, true);
    if ((!cloud || !cloud.avatar) && isTeacher) {
      cloud = await getSetting(TEACHER_APPEARANCE_SETTING_KEY, null, true);
    }

    if (cloud && typeof cloud === 'object' && cloud.avatar) {
      const safeAvatar = normalizeAvatarUrl(cloud.avatar);
      const safeFrame = cloud.frame || 'default';
      const { avatarKey, frameKey } = getScopedKeys(isTeacher, studentId);
      try {
        localStorage.setItem(avatarKey, safeAvatar);
        localStorage.setItem(frameKey, safeFrame);
        if (targetId) {
          updateCachedAppearanceEntry(targetId, { avatar: safeAvatar, frame: safeFrame });
        } else {
          localStorage.setItem('edumanager_avatar', safeAvatar);
          localStorage.setItem('edumanager_frame', safeFrame);
        }
      } catch {}
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('avatar_updated', { detail: { targetId, avatar: safeAvatar, frame: safeFrame } })
        );
      }
      return { avatar: safeAvatar, frame: safeFrame };
    }
  } catch {}
  return getProfileAppearance({ isTeacher, studentId });
}

/**
 * Fetch all users' customized avatars & frames from Supabase (`system_settings`).
 * Returns a map: { teacher?: { avatar, frame }, [studentId]: { avatar, frame } }.
 */
export async function getAllAppearances(forceSync = true) {
  if (!forceSync) {
    const cached = getCachedAppearances();
    if (Object.keys(cached).length > 0) return cached;
  }
  if (!isSupabaseReady()) {
    return getCachedAppearances();
  }

  return runDedupedSync('appearances:all', async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('key, value')
        .or(`key.like.${APPEARANCE_KEY_PREFIX}%,key.eq.${TEACHER_APPEARANCE_SETTING_KEY}`);

      if (error) throw error;

      const map = {};
      let legacyTeacher = null;

      for (const row of data || []) {
        const val = row?.value;
        if (!val || typeof val !== 'object' || !val.avatar) continue;
        const entry = {
          avatar: normalizeAvatarUrl(val.avatar),
          frame: val.frame || 'default',
        };
        if (row.key === TEACHER_APPEARANCE_SETTING_KEY) {
          legacyTeacher = entry;
        } else if (row.key?.startsWith(APPEARANCE_KEY_PREFIX)) {
          const id = row.key.slice(APPEARANCE_KEY_PREFIX.length);
          if (id) map[id] = entry;
        }
      }

      if (!map.teacher && legacyTeacher) {
        map.teacher = legacyTeacher;
      }

      try {
        localStorage.setItem(ALL_APPEARANCES_CACHE_KEY, JSON.stringify(map));
      } catch {}

      return map;
    } catch (err) {
      console.error('[avatarUtils] getAllAppearances error:', err);
      return getCachedAppearances();
    }
  }, 10000);
}

/**
 * Subscribe to realtime avatar/frame changes across all users in `system_settings`.
 */
export function subscribeToAppearances(onChange) {
  if (!isSupabaseReady()) return () => {};

  const channel = supabase
    .channel(`appearances-realtime-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'system_settings' },
      (payload) => {
        const key = payload?.new?.key || payload?.old?.key || '';
        if (key.startsWith(APPEARANCE_KEY_PREFIX) || key === TEACHER_APPEARANCE_SETTING_KEY) {
          invalidateSyncCache('appearances:');
          if (onChange) onChange(payload);
        }
      }
    )
    .subscribe();

  return () => {
    try {
      supabase.removeChannel(channel);
    } catch {}
  };
}
