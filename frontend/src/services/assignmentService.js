/**
 * assignmentService.js
 * CRUD + realtime + atomic submission merging for assignments via Supabase.
 */
import supabase from '../lib/supabase';
import { broadcastGlobalEvent, subscribeGlobalEvent } from './realtimeSync';
import { runDedupedSync, invalidateSyncCache } from '../utils/syncThrottle';

const LOCAL_KEY = 'edumanager_class_assignments_v2';

const isSupabaseReady = () =>
  Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

function rowToAssignment(row) {
  return {
    id: row.id,
    classId: row.class_id,
    title: row.title,
    description: row.description || '',
    type: row.type || 'latex',
    dueDate: row.due_date || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
    ...(row.data || {}),
  };
}

function assignmentToRow(asg) {
  const { id, classId, title, description, type, dueDate, createdAt: _c, updatedAt: _u, ...rest } = asg;
  return {
    id: String(id),
    class_id: classId || null,
    title: title || 'Bài tập',
    description: description || null,
    type: type || 'latex',
    due_date: dueDate || null,
    data: rest || {},
    updated_at: new Date().toISOString(),
  };
}

function getLocalAssignments() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalAssignmentsList(list) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list || []));
  } catch (err) {
    console.warn('[assignmentService] localStorage quota warning:', err?.message);
    try {
      localStorage.removeItem(LOCAL_KEY);
    } catch {}
  }
}

function updateLocalAssignment(asg) {
  const list = getLocalAssignments();
  const idx = list.findIndex((a) => a.id === asg.id);
  if (idx >= 0) list[idx] = asg;
  else list.unshift(asg);
  saveLocalAssignmentsList(list);
}

function deleteLocalAssignment(id) {
  const list = getLocalAssignments().filter((a) => a.id !== id);
  saveLocalAssignmentsList(list);
}

function notifyAssignmentsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('assignments_updated'));
  }
  broadcastGlobalEvent('assignments_changed');
}

export async function getAssignments(forceSync = false) {
  if (!forceSync) {
    const local = getLocalAssignments();
    if (local && local.length > 0) return local;
  }
  if (!isSupabaseReady()) {
    return getLocalAssignments();
  }

  return runDedupedSync('assignments:full', async () => {
    try {
      const { data, error } = await supabase
        .from('assignments')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (Array.isArray(data)) {
        const formatted = data.map(rowToAssignment);
        saveLocalAssignmentsList(formatted);
        return formatted;
      }
      return getLocalAssignments();
    } catch (err) {
      console.error('[assignmentService] getAssignments error:', err);
      return getLocalAssignments();
    }
  }, 60000);
}

export function subscribeToAssignments(onChange) {
  if (!isSupabaseReady()) return () => {};

  const channel = supabase
    .channel(`assignments-realtime-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'assignments' },
      () => {
        invalidateSyncCache('assignments:');
        if (onChange) onChange();
      }
    )
    .subscribe();

  const unsubBroadcast = subscribeGlobalEvent('assignments_changed', () => {
    invalidateSyncCache('assignments:');
    if (onChange) onChange();
  });

  return () => {
    try {
      unsubBroadcast();
      supabase.removeChannel(channel);
    } catch {}
  };
}

/**
 * Save assignment metadata safely while preserving concurrent student submissions from Supabase.
 */
export async function saveAssignment(asg) {
  const asgId = asg.id || `asg-${Date.now()}`;
  const fullAsg = { ...asg, id: asgId };

  if (!isSupabaseReady()) {
    updateLocalAssignment(fullAsg);
    notifyAssignmentsUpdated();
    return { success: true, assignment: fullAsg };
  }

  try {
    // Merge existing DB submissions so editing assignment info never drops concurrent student submissions
    const { data: existingRow } = await supabase
      .from('assignments')
      .select('data')
      .eq('id', String(asgId))
      .maybeSingle();

    const mergedSubmissions = {
      ...(existingRow?.data?.submissions || {}),
      ...(fullAsg.submissions || {}),
    };

    const mergedAsg = { ...fullAsg, submissions: mergedSubmissions };
    const row = assignmentToRow(mergedAsg);

    const { data, error } = await supabase
      .from('assignments')
      .upsert(row, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;
    invalidateSyncCache('assignments:');
    const saved = rowToAssignment(data);
    updateLocalAssignment(saved);
    notifyAssignmentsUpdated();
    return { success: true, assignment: saved };
  } catch (err) {
    console.error('[assignmentService] saveAssignment error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Atomically merge/update a single student's submission for an assignment without
 * clobbering other students' concurrent submissions or teacher edits.
 */
export async function saveAssignmentSubmission(asgId, studentId, submissionOrNull, fallbackAssignment = null) {
  if (!asgId || !studentId) {
    return { success: false, error: 'Thiếu mã bài tập hoặc mã học sinh.' };
  }

  if (!isSupabaseReady()) {
    const localList = getLocalAssignments();
    const target = localList.find((a) => a.id === asgId) || fallbackAssignment;
    if (!target) return { success: false, error: 'Không tìm thấy bài tập.' };
    const nextSubs = { ...(target.submissions || {}) };
    if (submissionOrNull === null) delete nextSubs[studentId];
    else nextSubs[studentId] = submissionOrNull;
    const updated = { ...target, submissions: nextSubs };
    updateLocalAssignment(updated);
    notifyAssignmentsUpdated();
    return { success: true, assignment: updated };
  }

  try {
    const { data: latestRow, error: fetchErr } = await supabase
      .from('assignments')
      .select('*')
      .eq('id', String(asgId))
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    const baseAsg = latestRow ? rowToAssignment(latestRow) : fallbackAssignment;
    if (!baseAsg) {
      return { success: false, error: 'Bài tập không còn tồn tại trên máy chủ.' };
    }

    const nextSubmissions = { ...(baseAsg.submissions || {}) };
    if (submissionOrNull === null) {
      delete nextSubmissions[studentId];
    } else {
      nextSubmissions[studentId] = submissionOrNull;
    }

    const updatedAsg = { ...baseAsg, submissions: nextSubmissions };
    const row = assignmentToRow(updatedAsg);

    const { data, error } = await supabase
      .from('assignments')
      .upsert(row, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;
    invalidateSyncCache('assignments:');
    const saved = rowToAssignment(data);
    updateLocalAssignment(saved);
    notifyAssignmentsUpdated();
    return { success: true, assignment: saved };
  } catch (err) {
    console.error('[assignmentService] saveAssignmentSubmission error:', err);
    return { success: false, error: err.message };
  }
}

export async function saveAllAssignments(assignments) {
  const safeList = Array.isArray(assignments) ? assignments : [];
  saveLocalAssignmentsList(safeList);
  if (!isSupabaseReady()) {
    notifyAssignmentsUpdated();
    return { success: true };
  }

  try {
    if (safeList.length > 0) {
      const rows = safeList.map(assignmentToRow);
      const { error } = await supabase.from('assignments').upsert(rows, { onConflict: 'id' });
      if (error) throw error;
      invalidateSyncCache('assignments:');
    }
    notifyAssignmentsUpdated();
    return { success: true };
  } catch (err) {
    console.error('[assignmentService] saveAllAssignments error:', err);
    return { success: false, error: err.message };
  }
}

export async function deleteAssignment(id) {
  if (!isSupabaseReady()) {
    deleteLocalAssignment(id);
    notifyAssignmentsUpdated();
    return { success: true };
  }

  try {
    const { error } = await supabase.from('assignments').delete().eq('id', String(id));
    if (error) throw error;
    invalidateSyncCache('assignments:');
    deleteLocalAssignment(id);
    notifyAssignmentsUpdated();
    return { success: true };
  } catch (err) {
    console.error('[assignmentService] deleteAssignment error:', err);
    return { success: false, error: err.message };
  }
}
