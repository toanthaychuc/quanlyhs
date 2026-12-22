const SESSION_STORAGE_KEY = 'edumanager_arena_session_v1';

export function saveArenaSessionSnapshot(snapshot) {
  try {
    if (!snapshot) return;
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        ...snapshot,
        savedAt: Date.now(),
      })
    );
  } catch {}
}

export function loadArenaSessionSnapshot(expectedKey = null) {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    // Hết hạn sau 12 giờ
    if (parsed.savedAt && Date.now() - parsed.savedAt > 12 * 60 * 60 * 1000) {
      clearArenaSessionSnapshot();
      return null;
    }
    if (expectedKey && parsed.sessionKey !== expectedKey) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearArenaSessionSnapshot() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {}
}
