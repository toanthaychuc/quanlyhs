/**
 * realtimeSync.js
 * Kênh đồng bộ thời gian thực qua Supabase Realtime Broadcast + Postgres Changes.
 * Giúp phòng thi trực tuyến, vi phạm, nộp bài, đề thi và bài tập cập nhật tức thì (~50ms).
 */
import supabase from '../lib/supabase';

const isSupabaseReady = () =>
  Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

const GLOBAL_CHANNEL_NAME = 'edu_realtime_sync_v1';
let globalChannel = null;
let globalChannelReadyPromise = null;
const globalListeners = new Map(); // event -> Set<Function>

function ensureGlobalChannel() {
  if (!isSupabaseReady()) return Promise.resolve(null);
  if (globalChannel && globalChannelReadyPromise) return globalChannelReadyPromise;

  const ch = supabase.channel(GLOBAL_CHANNEL_NAME, {
    config: { broadcast: { self: false } },
  });

  const dispatchToLocal = (eventName, payload) => {
    const handlers = globalListeners.get(eventName);
    if (!handlers) return;
    handlers.forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        console.warn(`[realtimeSync] handler error (${eventName}):`, err);
      }
    });
  };

  ['exams_changed', 'assignments_changed', 'exam_rooms_changed', 'notices_changed', 'documents_changed'].forEach((evt) => {
    ch.on('broadcast', { event: evt }, (msg) => dispatchToLocal(evt, msg?.payload));
  });

  globalChannel = ch;
  globalChannelReadyPromise = new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve(ch);
      }
    };
    const timeoutId = setTimeout(done, 1500);
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timeoutId);
        done();
      }
    });
  });

  return globalChannelReadyPromise;
}

/**
 * Phát tín hiệu broadcast toàn hệ thống (không chặn giao diện nếu offline).
 */
export async function broadcastGlobalEvent(event, payload = {}) {
  try {
    const ch = await ensureGlobalChannel();
    if (!ch) return;
    await ch.send({
      type: 'broadcast',
      event,
      payload: { ...payload, ts: Date.now() },
    });
  } catch (err) {
    console.warn(`[realtimeSync] broadcastGlobalEvent(${event}) error:`, err?.message);
  }
}

/**
 * Lắng nghe sự kiện broadcast toàn hệ thống.
 */
export function subscribeGlobalEvent(event, handler) {
  if (!isSupabaseReady() || typeof handler !== 'function') return () => {};
  if (!globalListeners.has(event)) {
    globalListeners.set(event, new Set());
  }
  globalListeners.get(event).add(handler);
  ensureGlobalChannel();

  return () => {
    const set = globalListeners.get(event);
    if (set) {
      set.delete(handler);
      if (set.size === 0) globalListeners.delete(event);
    }
  };
}

// ─── Shared ref-counted room channels (tránh double-subscribe cùng topic) ────
const roomChannels = new Map(); // roomId -> { channel, readyPromise, subs: Set<{ onSubmitted, onViolation, onRoomStatus }> }

function getOrCreateRoomEntry(roomId) {
  if (!isSupabaseReady() || !roomId) return null;
  if (roomChannels.has(roomId)) return roomChannels.get(roomId);

  const subs = new Set();
  const channel = supabase
    .channel(`room_live_${roomId}`, {
      config: { broadcast: { self: false } },
    })
    .on('broadcast', { event: 'submitted' }, (msg) => {
      if (msg?.payload) subs.forEach((s) => s.onSubmitted?.(msg.payload, 'broadcast'));
    })
    .on('broadcast', { event: 'violation' }, (msg) => {
      if (msg?.payload) subs.forEach((s) => s.onViolation?.(msg.payload, 'broadcast'));
    })
    .on('broadcast', { event: 'room_status' }, (msg) => {
      if (msg?.payload) subs.forEach((s) => s.onRoomStatus?.(msg.payload, 'broadcast'));
    })
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'system_settings', filter: `key=eq.exam_subs_${roomId}` },
      (payload) => {
        subs.forEach((s) => s.onSubmitted?.(payload?.new?.value || null, 'db'));
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'system_settings', filter: `key=eq.exam_violations_${roomId}` },
      (payload) => {
        subs.forEach((s) => s.onViolation?.(payload?.new?.value || null, 'db'));
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'system_settings', filter: `key=eq.exam_room_${roomId}` },
      (payload) => {
        if (payload?.new?.value) {
          subs.forEach((s) => s.onRoomStatus?.(payload.new.value, 'db'));
        }
      }
    );

  const readyPromise = new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve(channel);
      }
    };
    const timer = setTimeout(done, 1500);
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timer);
        done();
      }
    });
  });

  const entry = { channel, readyPromise, subs };
  roomChannels.set(roomId, entry);
  return entry;
}

/**
 * Phát sự kiện tức thì trong phòng thi (submitted, violation, room_status).
 */
export async function broadcastRoomEvent(roomId, event, payload = {}) {
  try {
    const entry = getOrCreateRoomEntry(roomId);
    if (!entry) return;
    const ch = await entry.readyPromise;
    await ch.send({
      type: 'broadcast',
      event,
      payload,
    });
  } catch (err) {
    console.warn(`[realtimeSync] broadcastRoomEvent(${roomId}, ${event}) error:`, err?.message);
  }
}

/**
 * Đăng ký theo dõi phòng thi theo thời gian thực (cả Broadcast tức thì lẫn Postgres Changes).
 */
export function subscribeRoomRealtime(roomId, callbacks = {}) {
  const entry = getOrCreateRoomEntry(roomId);
  if (!entry) return () => {};

  entry.subs.add(callbacks);

  return () => {
    entry.subs.delete(callbacks);
    if (entry.subs.size === 0) {
      roomChannels.delete(roomId);
      try {
        supabase.removeChannel(entry.channel);
      } catch {}
    }
  };
}
