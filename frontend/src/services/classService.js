/**
 * classService.js
 * CRUD operations for classes and students via Supabase.
 * Falls back gracefully if Supabase is not configured.
 */
import supabase from '../lib/supabase';
import { runDedupedSync, invalidateSyncCache } from '../utils/syncThrottle';
const LOCAL_KEY = 'edumanager_classes_data_v2';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Check whether Supabase is properly configured */
const isSupabaseReady = () =>
  Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

/** Trích xuất Mã HS gốc do giáo viên nhập trong danh sách lớp (bỏ tiền tố classId_) */
export function getDisplayStudentCode(student, fallbackClassId) {
  const sid = student?.id || '';
  const cid = student?.classId || fallbackClassId;
  if (cid && sid.startsWith(`${cid}_`)) {
    return sid.slice(cid.length + 1);
  }
  return sid.replace(/^cls_\d+_[a-z0-9]+_/i, '');
}

/** Normalize a DB row → app shape */
function rowToClass(row) {
  return {
    id: row.id,
    name: row.name,
    school: row.school,
    schoolFullName: row.school_full_name,
    grade: row.grade,
    academicYear: row.academic_year,
    teacher: row.teacher || 'Thầy Lê Công Chức',
    subject: row.subject,
    color: row.color,
    scoreColumns: row.score_columns || [],
    students: [],  // students loaded separately
  };
}

/** Normalize a student DB row → app shape */
function rowToStudent(row) {
  const { _gender, _dob, _email, _note, _address, ...realScores } = row.scores || {};
  return {
    id: row.id,
    name: row.name,
    phone: row.phone || '',
    scores: realScores,
    notes: row.notes || '',
    note: _note || row.notes || '',
    gender: _gender || 'Nam',
    dob: _dob || '',
    email: _email || '',
    address: _address || '',
  };
}

function saveClassesToLocalList(classes) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(classes || []));
  } catch (err) {
    console.warn('[classService] localStorage quota warning:', err?.message);
    try {
      localStorage.removeItem(LOCAL_KEY);
    } catch {}
  }
}

function notifyClassesUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('classes_updated'));
  }
}

export async function getClasses(forceSync = false) {
  if (!forceSync) {
    const local = getClassesFromLocal();
    if (local && local.length > 0) return local;
  }
  if (!isSupabaseReady()) {
    return getClassesFromLocal();
  }

  return runDedupedSync('classes:full', async () => {
    try {
      const [classRes, studentRes] = await Promise.all([
        supabase.from('classes').select('*').order('created_at'),
        supabase.from('students').select('*').order('created_at', { ascending: true }).order('id', { ascending: true }),
      ]);

      if (classRes.error) throw classRes.error;
      if (studentRes.error) throw studentRes.error;

      const dbClasses = classRes.data || [];
      const dbStudents = studentRes.data || [];

      // Map students by class_id from DB
      const studentsByClass = {};
      for (const s of dbStudents) {
        if (!studentsByClass[s.class_id]) studentsByClass[s.class_id] = [];
        studentsByClass[s.class_id].push(rowToStudent(s));
      }

      // Base result from DB
      const mergedClasses = dbClasses.map(row => {
        const classStudents = studentsByClass[row.id] || [];
        // Sort students by the explicitly saved order index to perfectly preserve Excel order
        classStudents.sort((a, b) => {
           const orderA = a.scores?._order !== undefined ? Number(a.scores._order) : 999999;
           const orderB = b.scores?._order !== undefined ? Number(b.scores._order) : 999999;
           return orderA - orderB;
        });
        return {
          ...rowToClass(row),
          students: classStudents,
        };
      });

      saveClassesToLocalList(mergedClasses);
      return mergedClasses;
    } catch (err) {
      console.error('[classService] getClasses error, using localStorage fallback:', err);
      return getClassesFromLocal();
    }
  }, 60000);
}

export function subscribeToClasses(onChange) {
  if (!isSupabaseReady()) return () => {};

  const channel = supabase
    .channel(`classes-realtime-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'classes' },
      () => {
        invalidateSyncCache('classes:');
        if (onChange) onChange();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'students' },
      () => {
        invalidateSyncCache('classes:');
        if (onChange) onChange();
      }
    )
    .subscribe();

  return () => {
    try {
      supabase.removeChannel(channel);
    } catch {}
  };
}

function getClassesFromLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map(c => ({ ...c, teacher: 'Thầy Lê Công Chức' }));
      }
    }
  } catch {}
  return [];
}

/**
 * Save (upsert) an entire class object (metadata + all students).
 */
export async function saveClass(cls) {
  if (!isSupabaseReady()) {
    invalidateSyncCache('classes:');
    saveClassToLocal(cls);
    notifyClassesUpdated();
    return { success: true };
  }

  try {
    // 1. Upsert class metadata
    const classRow = {
      id: cls.id,
      name: cls.name,
      school: cls.school,
      school_full_name: cls.schoolFullName,
      grade: cls.grade,
      academic_year: cls.academicYear,
      teacher: cls.teacher || 'Thầy Lê Công Chức',
      subject: cls.subject,
      color: cls.color,
      score_columns: cls.scoreColumns,
      updated_at: new Date().toISOString(),
    };
    const { error: classErr } = await supabase
      .from('classes')
      .upsert(classRow, { onConflict: 'id' });
    if (classErr) throw classErr;

    // 2. Replace all students for this class
    if (cls.students && cls.students.length > 0) {
      const quotedIds = cls.students.map(s => `"${String(s.id).replace(/"/g, '')}"`).join(',');
      const { error: delErr } = await supabase
        .from('students')
        .delete()
        .eq('class_id', cls.id)
        .not('id', 'in', `(${quotedIds})`);
      if (delErr) throw delErr;

      // Upsert current students
      const studentRows = cls.students.map((s, index) => {
        const enrichedScores = { ...s.scores, _order: index };
        if (s.gender) enrichedScores._gender = s.gender;
        if (s.dob) enrichedScores._dob = s.dob;
        if (s.email) enrichedScores._email = s.email;
        if (s.note) enrichedScores._note = s.note;
        if (s.address) enrichedScores._address = s.address;

        return {
          id: s.id,
          class_id: cls.id,
          name: s.name,
          phone: s.phone || null,
          scores: enrichedScores,
          notes: s.notes || s.note || null,
          updated_at: new Date().toISOString(),
        };
      });
      const { error: stuErr } = await supabase
        .from('students')
        .upsert(studentRows, { onConflict: 'id' });
      if (stuErr) throw stuErr;
    } else {
      const { error: clearErr } = await supabase.from('students').delete().eq('class_id', cls.id);
      if (clearErr) throw clearErr;
    }

    invalidateSyncCache('classes:');
    saveClassToLocal(cls);
    notifyClassesUpdated();
    return { success: true };
  } catch (err) {
    console.error('[classService] saveClass error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Save multiple classes at once (batch upsert).
 */
export async function saveAllClasses(classes) {
  const safeList = Array.isArray(classes) ? classes : [];
  if (!isSupabaseReady()) {
    saveClassesToLocalList(safeList);
    notifyClassesUpdated();
    return { success: true };
  }

  try {
    const results = await Promise.all(safeList.map(cls => saveClass(cls)));
    const failed = results.find(r => r && r.success === false);
    if (failed) {
      throw new Error(failed.error || 'Không thể đồng bộ toàn bộ lớp học lên máy chủ');
    }
    saveClassesToLocalList(safeList);
    notifyClassesUpdated();
    return { success: true };
  } catch (err) {
    console.error('[classService] saveAllClasses error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Delete a class and all its students (cascade handled by DB).
 */
export async function deleteClass(classId) {
  if (!isSupabaseReady()) {
    deleteClassFromLocal(classId);
    notifyClassesUpdated();
    return { success: true };
  }

  try {
    const { error } = await supabase.from('classes').delete().eq('id', classId);
    if (error) throw error;
    invalidateSyncCache('classes:');
    deleteClassFromLocal(classId);
    notifyClassesUpdated();
    return { success: true };
  } catch (err) {
    console.error('[classService] deleteClass error:', err);
    return { success: false, error: err.message };
  }
}

function saveClassToLocal(cls) {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const classes = raw ? JSON.parse(raw) : [];
    const idx = classes.findIndex(c => c.id === cls.id);
    if (idx >= 0) classes[idx] = cls;
    else classes.push(cls);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(classes));
  } catch {}
}

function deleteClassFromLocal(classId) {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return;
    const classes = JSON.parse(raw).filter(c => c.id !== classId);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(classes));
  } catch {}
}
