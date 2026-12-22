/**
 * documentService.js
 * CRUD + realtime sync for teacher documents via Supabase with localStorage cache.
 */
import supabase from '../lib/supabase';
import { broadcastGlobalEvent, subscribeGlobalEvent } from './realtimeSync';
import { runDedupedSync, invalidateSyncCache } from '../utils/syncThrottle';

const LOCAL_KEY = 'edumanager_teacher_documents';
const COVER_BUCKET = 'tikz-assets';
const COVER_FOLDER = 'doc-covers';

const isSupabaseReady = () =>
  Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

function notifyDocumentsUpdated(payload = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('documents_updated'));
  }
  broadcastGlobalEvent('documents_changed', payload);
}

function rowToDoc(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    subCategory: row.sub_category,
    subject: row.subject,
    coverUrl: row.cover_url || '',
    driveLink: row.drive_link || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

function docToRow(doc) {
  const nowIso = new Date().toISOString();
  const row = {
    id: String(doc.id),
    title: String(doc.title || '').trim(),
    category: doc.category || 'grade-12',
    sub_category: doc.subCategory || 'book',
    subject: String(doc.subject || '').trim(),
    cover_url: doc.coverUrl || null,
    drive_link: String(doc.driveLink || '').trim(),
    updated_at: doc.updatedAt || nowIso,
  };
  if (doc.createdAt) {
    row.created_at = doc.createdAt;
  }
  return row;
}

function setLocalDocuments(list) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('[documentService] Could not cache documents in localStorage:', e);
  }
}

export async function getDocuments(forceSync = false) {
  if (!forceSync) {
    const local = getLocalDocuments();
    if (local && local.length > 0) return local;
  }
  if (!isSupabaseReady()) {
    return getLocalDocuments();
  }

  return runDedupedSync('documents:full', async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (Array.isArray(data)) {
        const formatted = data.map(rowToDoc);
        setLocalDocuments(formatted);
        return formatted;
      }
      return getLocalDocuments();
    } catch (err) {
      console.error('[documentService] getDocuments error:', err);
      return getLocalDocuments();
    }
  }, 60000);
}

/**
 * Lightweight metadata-only fetch (excludes base64 cover_url) for notifications/checks.
 */
export async function getDocumentsMetadata() {
  if (!isSupabaseReady()) {
    return getLocalDocuments();
  }

  return runDedupedSync('documents:meta', async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('id, title, category, sub_category, subject, drive_link, created_at, updated_at')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (Array.isArray(data)) {
        return data.map(rowToDoc);
      }
      return getLocalDocuments();
    } catch (err) {
      console.error('[documentService] getDocumentsMetadata error:', err);
      return getLocalDocuments();
    }
  });
}

export async function saveDocument(doc) {
  const nowIso = new Date().toISOString();
  const docId = doc.id || `doc_${Date.now()}`;
  const fullDoc = {
    ...doc,
    id: String(docId),
    createdAt: doc.createdAt || nowIso,
    updatedAt: nowIso,
  };

  if (!isSupabaseReady()) {
    saveLocalDocument(fullDoc);
    notifyDocumentsUpdated({ id: fullDoc.id });
    return { success: true, document: fullDoc };
  }

  try {
    const row = docToRow(fullDoc);
    const { data, error } = await supabase
      .from('documents')
      .upsert(row, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;
    invalidateSyncCache('documents:');
    const savedDoc = rowToDoc(data);
    saveLocalDocument(savedDoc);
    notifyDocumentsUpdated({ id: savedDoc.id });
    return { success: true, document: savedDoc };
  } catch (err) {
    console.error('[documentService] saveDocument error:', err);
    return { success: false, error: err.message };
  }
}

export async function saveAllDocuments(docs) {
  setLocalDocuments(docs);
  if (!isSupabaseReady()) {
    notifyDocumentsUpdated();
    return { success: true };
  }
  if (!Array.isArray(docs) || docs.length === 0) {
    return { success: true };
  }

  try {
    const rows = docs.map(docToRow);
    const { error } = await supabase.from('documents').upsert(rows, { onConflict: 'id' });
    if (error) throw error;
    invalidateSyncCache('documents:');
    notifyDocumentsUpdated();
    return { success: true };
  } catch (err) {
    console.error('[documentService] saveAllDocuments error:', err);
    return { success: false, error: err.message };
  }
}

export async function deleteDocument(id) {
  if (!isSupabaseReady()) {
    deleteLocalDocument(id);
    notifyDocumentsUpdated({ id, deleted: true });
    return { success: true };
  }

  try {
    const { error } = await supabase.from('documents').delete().eq('id', String(id));
    if (error) throw error;
    invalidateSyncCache('documents:');
    deleteLocalDocument(id);
    notifyDocumentsUpdated({ id, deleted: true });
    return { success: true };
  } catch (err) {
    console.error('[documentService] deleteDocument error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Subscribe to real-time INSERT / UPDATE / DELETE changes on the documents table.
 * Returns an unsubscribe callback.
 */
export function subscribeToDocuments(onChange) {
  if (!isSupabaseReady() || typeof onChange !== 'function') return () => {};

  const channel = supabase
    .channel(`documents-live-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'documents' },
      (payload) => {
        invalidateSyncCache('documents:');
        onChange(payload);
      }
    )
    .subscribe();

  const unsubBroadcast = subscribeGlobalEvent('documents_changed', (payload) => {
    onChange(payload);
  });

  return () => {
    try {
      unsubBroadcast();
      supabase.removeChannel(channel);
    } catch {
      try {
        channel.unsubscribe();
      } catch {}
    }
  };
}

export function getLocalDocuments() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalDocument(doc) {
  const list = getLocalDocuments();
  const idx = list.findIndex((d) => String(d.id) === String(doc.id));
  if (idx >= 0) list[idx] = doc;
  else list.unshift(doc);
  setLocalDocuments(list);
}

function deleteLocalDocument(id) {
  const list = getLocalDocuments().filter((d) => String(d.id) !== String(id));
  setLocalDocuments(list);
}

/**
 * Upload a compressed document cover (WebP/PNG data URL) to Supabase Storage CDN
 * under `tikz-assets/doc-covers/` so it uses Cached Egress instead of DB Egress.
 * Falls back to returning the original dataUrl if upload fails or MIME is unsupported.
 */
export async function uploadDocumentCoverToCdn(dataUrl, docId = 'cover') {
  if (!dataUrl || typeof dataUrl !== 'string' || !isSupabaseReady()) {
    return dataUrl;
  }

  const match = dataUrl.match(/^data:(image\/(?:webp|png));base64,(.+)$/i);
  if (!match) {
    return dataUrl;
  }

  const contentType = match[1].toLowerCase();
  const ext = contentType === 'image/png' ? 'png' : 'webp';
  const safeId = String(docId || 'cover').replace(/[^a-zA-Z0-9_-]/g, '');
  const filePath = `${COVER_FOLDER}/${safeId}_${Date.now()}.${ext}`;

  try {
    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: contentType });

    const { error } = await supabase.storage
      .from(COVER_BUCKET)
      .upload(filePath, blob, {
        contentType,
        cacheControl: '31536000',
        upsert: true,
      });

    if (error) {
      console.warn('[documentService] Cover CDN upload failed, falling back to inline data URL:', error.message);
      return dataUrl;
    }

    const { data } = supabase.storage.from(COVER_BUCKET).getPublicUrl(filePath);
    return data?.publicUrl || dataUrl;
  } catch (err) {
    console.warn('[documentService] Cover CDN upload error, falling back to inline data URL:', err?.message);
    return dataUrl;
  }
}
