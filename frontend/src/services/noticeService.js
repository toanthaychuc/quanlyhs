/**
 * noticeService.js
 * CRUD + realtime for teacher notices (thông báo trên Dashboard).
 */
import supabase from '../lib/supabase';
import { broadcastGlobalEvent, subscribeGlobalEvent } from './realtimeSync';
import { runDedupedSync, invalidateSyncCache } from '../utils/syncThrottle';

const LOCAL_KEY = 'edumanager_notices';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isSupabaseReady = () =>
  Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

function rowToNotice(r) {
  let extra = {};
  try {
    extra = typeof r.type === 'string' ? JSON.parse(r.type) : (r.type || {});
  } catch {}
  return {
    id: r.id,
    title: r.title,
    content: r.content,
    type: r.type,
    createdAt: r.created_at,
    updatedAt: r.updated_at || r.created_at,
    editedAt: extra.editedAt || null,
    isPinned: Boolean(extra.isPinned),
    targetClass: extra.targetClass || 'ALL',
    author: extra.author || 'Thầy Lê Công Chức',
    date: extra.date || 'Gần đây',
  };
}

function getNoticesFromLocal() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveNoticesListToLocal(notices) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(notices || []));
  } catch (err) {
    console.warn('[noticeService] localStorage quota warning:', err?.message);
    try {
      localStorage.removeItem(LOCAL_KEY);
    } catch {}
  }
}

function notifyNoticesUpdated(payload = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('notices_updated'));
  }
  broadcastGlobalEvent('notices_changed', payload);
}

export async function getNotices(forceSync = false) {
  if (!forceSync) {
    const local = getNoticesFromLocal();
    if (local && local.length > 0) return local;
  }
  if (!isSupabaseReady()) {
    return getNoticesFromLocal();
  }

  return runDedupedSync('notices:full', async () => {
    try {
      const { data, error } = await supabase
        .from('notices')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const notices = (data || []).map(rowToNotice);
      saveNoticesListToLocal(notices);
      return notices;
    } catch (err) {
      console.error('[noticeService] getNotices error:', err);
      return getNoticesFromLocal();
    }
  });
}

export function subscribeToNotices(onChange) {
  if (!isSupabaseReady()) return () => {};

  const channel = supabase
    .channel(`notices-realtime-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'notices' },
      () => {
        invalidateSyncCache('notices:');
        if (onChange) onChange();
      }
    )
    .subscribe();

  const unsubBroadcast = subscribeGlobalEvent('notices_changed', () => {
    if (onChange) onChange();
  });

  return () => {
    try {
      unsubBroadcast();
      supabase.removeChannel(channel);
    } catch {}
  };
}

export async function saveNotice(notice) {
  if (!isSupabaseReady()) {
    const res = saveNoticeToLocal(notice);
    if (res.success) notifyNoticesUpdated({ id: res.notice?.id });
    return res;
  }

  try {
    const nowIso = new Date().toISOString();
    const row = {
      title: notice.title,
      content: notice.content,
      type: JSON.stringify({
        isPinned: Boolean(notice.isPinned),
        targetClass: notice.targetClass || 'ALL',
        author: notice.author || 'Thầy Lê Công Chức',
        date: notice.date || 'Gần đây',
        editedAt: notice.editedAt || null,
      }),
      created_by: notice.createdBy || null,
      updated_at: notice.updatedAt || nowIso,
    };
    if (notice.createdAt) {
      row.created_at = notice.createdAt;
    }
    let queryResult;
    if (notice.id && UUID_RE.test(String(notice.id))) {
      row.id = String(notice.id);
      queryResult = await supabase.from('notices').upsert(row, { onConflict: 'id' }).select().single();
    } else {
      queryResult = await supabase.from('notices').insert(row).select().single();
    }

    const { data, error } = queryResult;
    if (error) {
      console.error('[noticeService] Supabase Error:', error);
      throw error;
    }

    invalidateSyncCache('notices:');
    const saved = rowToNotice(data);
    saveNoticeToLocal(saved);
    notifyNoticesUpdated({ id: saved.id });
    return { success: true, notice: saved };
  } catch (err) {
    console.error('[noticeService] saveNotice error:', err);
    return { success: false, error: err.message };
  }
}

export async function saveAllNotices(notices) {
  const safeList = Array.isArray(notices) ? notices : [];
  saveNoticesListToLocal(safeList);
  if (!isSupabaseReady()) {
    notifyNoticesUpdated();
    return { success: true };
  }

  try {
    const rows = safeList
      .filter((n) => n && n.id && UUID_RE.test(String(n.id)))
      .map((n) => ({
        id: String(n.id),
        title: n.title,
        content: n.content,
        type: JSON.stringify({
          isPinned: Boolean(n.isPinned),
          targetClass: n.targetClass || 'ALL',
          author: n.author || 'Thầy Lê Công Chức',
          date: n.date || 'Gần đây',
          editedAt: n.editedAt || null,
        }),
        created_by: n.createdBy || null,
        updated_at: n.updatedAt || n.createdAt || new Date().toISOString(),
      }));

    if (rows.length > 0) {
      const { error: upsertErr } = await supabase.from('notices').upsert(rows, { onConflict: 'id' });
      if (upsertErr) throw upsertErr;
      invalidateSyncCache('notices:');
    }

    notifyNoticesUpdated();
    return { success: true };
  } catch (err) {
    console.error('[noticeService] saveAllNotices error:', err);
    return { success: false, error: err.message };
  }
}

export async function deleteNotice(noticeId) {
  if (!isSupabaseReady()) {
    deleteNoticeFromLocal(noticeId);
    notifyNoticesUpdated();
    return { success: true };
  }

  try {
    if (noticeId && UUID_RE.test(String(noticeId))) {
      const { error } = await supabase.from('notices').delete().eq('id', String(noticeId));
      if (error) throw error;
      invalidateSyncCache('notices:');
    }
    deleteNoticeFromLocal(noticeId);
    notifyNoticesUpdated();
    return { success: true };
  } catch (err) {
    console.error('[noticeService] deleteNotice error:', err);
    return { success: false, error: err.message };
  }
}

function saveNoticeToLocal(notice) {
  try {
    const notices = getNoticesFromLocal();
    const saved = { ...notice, id: notice.id || `local-${Date.now()}` };
    const idx = notices.findIndex((n) => n.id === saved.id);
    if (idx >= 0) notices[idx] = saved;
    else notices.unshift(saved);
    saveNoticesListToLocal(notices);
    return { success: true, notice: saved };
  } catch {
    return { success: false };
  }
}

function deleteNoticeFromLocal(noticeId) {
  const notices = getNoticesFromLocal().filter((n) => n.id !== noticeId);
  saveNoticesListToLocal(notices);
}
