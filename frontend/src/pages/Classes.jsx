import React, { useState, useEffect, useRef } from 'react';
import { motion, LayoutGroup } from 'framer-motion';
import { 
  Users,
  UserRound,
  Plus, 
  Search, 
  FileSpreadsheet, 
  Download, 
  Upload, 
  Trash2, 
  Edit2, 
  CheckCircle2, 
  AlertCircle, 
  School, 
  GraduationCap, 
  X, 
  UserMinus,
  FileDown,
  RotateCcw,
  UserX,
  ChevronLeft,
  ChevronRight,
  Lock,
  BarChart3
} from 'lucide-react';
import { useRole } from '../context/RoleContext';
import StudentName from '../components/StudentName';
import AnimatedPopup from '../components/AnimatedPopup';
import { exportStudentsToExcel, downloadTemplateExcel, parseStudentExcelFile } from '../utils/excelUtils';
import { getClasses, saveAllClasses, deleteClass, subscribeToClasses } from '../services/classService';
import { getSetting, saveSetting } from '../services/settingService';
import {
  DEFAULT_AVATAR,
  getAllAppearances,
  getCachedAppearances,
  getFrameStyle,
  getProfileAppearance,
  subscribeToAppearances,
} from '../utils/avatarUtils';
import './Classes.css';

const DEFAULT_SCORE_COLUMNS = [
  { id: 'regular1', name: 'TX 1', weight: 1 },
  { id: 'regular2', name: 'TX 2', weight: 1 },
  { id: 'midterm', name: 'Giữa Kỳ', weight: 2 },
  { id: 'final', name: 'Cuối Kỳ', weight: 3 }
];

const sortStudentsByVietnameseName = (students) => {
  if (!Array.isArray(students)) return [];
  
  const getFirstName = (fullName) => {
    const parts = (fullName || '').trim().split(' ');
    return parts.length > 0 ? parts[parts.length - 1] : '';
  };

  const getLastName = (fullName) => {
    const parts = (fullName || '').trim().split(' ');
    return parts.slice(0, -1).join(' ');
  };

  return [...students].sort((a, b) => {
    const nameA = getFirstName(a.name);
    const nameB = getFirstName(b.name);
    const nameCompare = nameA.localeCompare(nameB, 'vi');
    if (nameCompare !== 0) return nameCompare;
    
    const lastA = getLastName(a.name);
    const lastB = getLastName(b.name);
    return lastA.localeCompare(lastB, 'vi');
  });
};

const LOCAL_STORAGE_KEY = 'edumanager_classes_data_v2';

const Classes = () => {
  const { isTeacher, isStudent, currentStudentId } = useRole();

  // State danh sách lớp học — khởi tạo từ localStorage cache, sau đó sync từ Supabase
  const [classes, setClasses] = useState(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map(c => ({ 
            ...c, 
            teacher: 'Thầy Lê Công Chức',
            students: c.students
          }));
        }
      } catch (e) {
        console.error('Failed to parse classes from localStorage', e);
      }
    }
    return [];
  });

  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const isRemoteSyncRef = useRef(false);

  // Tải & đồng bộ realtime dữ liệu lớp học từ Supabase
  useEffect(() => {
    let active = true;

    const applyCloudClasses = async () => {
      try {
        const [freshData, orderList] = await Promise.all([
          getClasses(true),
          getSetting('classes_order', [], true),
        ]);
        if (!active || !Array.isArray(freshData)) return;

        const sortData = (list) => {
          if (!orderList || orderList.length === 0) return list;
          return [...list].sort((a, b) => {
            const idxA = orderList.indexOf(a.id);
            const idxB = orderList.indexOf(b.id);
            if (idxA === -1 && idxB === -1) return 0;
            if (idxA === -1) return 1;
            if (idxB === -1) return -1;
            return idxA - idxB;
          });
        };

        isRemoteSyncRef.current = true;
        setClasses(
          sortData(freshData).map((c) => ({
            ...c,
            teacher: 'Thầy Lê Công Chức',
            students: (c.students || []).map((s) => ({
              ...s,
              name: s.name || `Học sinh ${s.id}`,
            })),
          }))
        );
        setIsCloudSynced(true);
      } catch (err) {
        console.error('Background sync getClasses error:', err);
      }
    };

    getClasses(false).then(async (data) => {
      if (!active || !Array.isArray(data) || data.length === 0) return;
      const orderList = await getSetting('classes_order', []);
      const sortData = (list) => {
        if (!orderList || orderList.length === 0) return list;
        return [...list].sort((a, b) => {
          const idxA = orderList.indexOf(a.id);
          const idxB = orderList.indexOf(b.id);
          if (idxA === -1 && idxB === -1) return 0;
          if (idxA === -1) return 1;
          if (idxB === -1) return -1;
          return idxA - idxB;
        });
      };
      isRemoteSyncRef.current = true;
      setClasses(sortData(data).map(c => ({
        ...c,
        teacher: 'Thầy Lê Công Chức',
        students: c.students
      })));
    }).catch(err => console.error('Local getClasses error:', err));

    applyCloudClasses();

    const unsubClasses = subscribeToClasses(() => {
      applyCloudClasses();
    });
    const handleClassesEvent = () => applyCloudClasses();
    const handleVisible = () => {
      if (document.visibilityState === 'visible') applyCloudClasses();
    };

    window.addEventListener('classes_updated', handleClassesEvent);
    window.addEventListener('focus', handleVisible);
    document.addEventListener('visibilitychange', handleVisible);
    const pollId = setInterval(() => {
      if (!document.hidden) applyCloudClasses();
    }, 15000);

    return () => {
      active = false;
      unsubClasses();
      window.removeEventListener('classes_updated', handleClassesEvent);
      window.removeEventListener('focus', handleVisible);
      document.removeEventListener('visibilitychange', handleVisible);
      clearInterval(pollId);
    };
  }, []);

  // Lưu cache localStorage an toàn & CHỈ đồng bộ ngược lên Supabase khi GIÁO VIÊN thực sự thay đổi dữ liệu
  const skipInitialClassesCacheRef = useRef(true);
  useEffect(() => {
    if (skipInitialClassesCacheRef.current) {
      skipInitialClassesCacheRef.current = false;
      return;
    }
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(classes || []));
    } catch {}

    if (!isTeacher || !isCloudSynced || !Array.isArray(classes) || classes.length === 0) {
      return;
    }

    if (isRemoteSyncRef.current) {
      isRemoteSyncRef.current = false;
      return;
    }

    saveAllClasses(classes).then((res) => {
      if (res && res.success === false) {
        console.error('Auto-sync classes failed:', res.error);
      }
    }).catch(err => console.error('Auto-sync error:', err));
  }, [classes, isCloudSynced, isTeacher]);

  const [appearancesMap, setAppearancesMap] = useState(() => getCachedAppearances());

  useEffect(() => {
    let active = true;
    const syncAppearances = async () => {
      const map = await getAllAppearances(true);
      if (active && map) setAppearancesMap(map);
    };

    syncAppearances();
    const unsub = subscribeToAppearances(syncAppearances);
    const handleLocalUpdate = () => {
      setAppearancesMap(getCachedAppearances());
      syncAppearances();
    };
    const handleFocus = () => {
      if (document.visibilityState === 'visible') syncAppearances();
    };

    window.addEventListener('avatar_updated', handleLocalUpdate);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    const pollId = setInterval(() => {
      if (!document.hidden) syncAppearances();
    }, 15000);

    return () => {
      active = false;
      unsub();
      window.removeEventListener('avatar_updated', handleLocalUpdate);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
      clearInterval(pollId);
    };
  }, []);

  // Tìm lớp của học sinh đang đăng nhập
  const myEnrolledClass = classes.find(cls => 
    (cls.students || []).some(s => s.id === currentStudentId)
  ) || classes[0];

  // Tìm thông tin cá nhân của học sinh đang đăng nhập
  const myStudentProfile = myEnrolledClass?.students?.find(s => s.id === currentStudentId);

  // Tab lọc trường: 'ALL', 'NP', 'THTH'
  const [selectedSchool, setSelectedSchool] = useState('ALL');
  // Lớp đang được chọn xem danh sách
  const [activeClassId, setActiveClassId] = useState(() => {
    return classes[0]?.id || 'np-10t8';
  });

  // State for editing academic year
  const [isEditingYear, setIsEditingYear] = useState(false);
  const [tempYear, setTempYear] = useState('');

  // Tự động chuyển activeClassId sang đúng lớp của học sinh khi ở chế độ Student
  useEffect(() => {
    if (isStudent && myEnrolledClass) {
      setActiveClassId(myEnrolledClass.id);
    }
  }, [isStudent, currentStudentId, myEnrolledClass?.id]);

  // Tìm kiếm học sinh
  const [searchTerm, setSearchTerm] = useState('');

  // Lọc lớp theo trường và phân quyền học sinh
  const filteredClasses = (selectedSchool === 'ALL' 
    ? classes 
    : classes.filter(c => c.school === selectedSchool)
  ).filter(c => {
    if (isTeacher) return true;
    if (isStudent && currentStudentId) {
      return c.students?.some(s => s.id === currentStudentId);
    }
    return false;
  });

  // Lớp hiện tại
  const currentClass = classes.find(c => c.id === activeClassId) || filteredClasses[0];

  // Học sinh của lớp hiện tại
  const currentStudents = currentClass?.students || [];

  // Lọc học sinh theo tìm kiếm
  const filteredStudents = currentStudents.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // State sắp xếp học sinh
  const [sortOrder, setSortOrder] = useState('excel');

  // Sắp xếp danh sách đã lọc
  let sortedAndFilteredStudents = [...filteredStudents];
  if (sortOrder === 'name_asc') {
    sortedAndFilteredStudents = sortStudentsByVietnameseName(sortedAndFilteredStudents);
  } else if (sortOrder === 'score_asc') {
    sortedAndFilteredStudents.sort((a, b) => (parseFloat(a.scores?.avg) || 0) - (parseFloat(b.scores?.avg) || 0));
  } else if (sortOrder === 'score_desc') {
    sortedAndFilteredStudents.sort((a, b) => (parseFloat(b.scores?.avg) || 0) - (parseFloat(a.scores?.avg) || 0));
  }

  // Selected students for batch delete
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  const [studentForm, setStudentForm] = useState({
    id: '', name: '', dob: '', gender: 'Nam', phone: '', email: '', note: '', scores: {}
  });

  // State Cấu hình cột điểm
  const [showScoreConfigModal, setShowScoreConfigModal] = useState(false);
  const [tempScoreColumns, setTempScoreColumns] = useState([...DEFAULT_SCORE_COLUMNS]);

  // State Điểm danh
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [attendanceDate, setAttendanceDate] = useState('');
  const [attendanceData, setAttendanceData] = useState({});
  
  // State Import Excel
  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState([]);
  const [newScoreColumnsFromExcel, setNewScoreColumnsFromExcel] = useState([]);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [importMode, setImportMode] = useState('merge');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);


  // State Thêm / Sửa Lớp Học Mới
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [editingClassId, setEditingClassId] = useState(null);
  const [newClassForm, setNewClassForm] = useState({
    name: '',
    school: 'NP',
    customSchool: '',
    grade: '10',
    academicYear: '2025 - 2026',
    color: '#9d5c63'
  });

  // Handler: Mở modal sửa lớp học
  const handleOpenEditClass = (cls, e) => {
    e?.stopPropagation();
    setEditingClassId(cls.id);
    const isStandardSchool = ['NP', 'THTH'].includes(cls.school);
    setNewClassForm({
      name: cls.name,
      school: isStandardSchool ? cls.school : 'OTHER',
      customSchool: isStandardSchool ? '' : (cls.schoolFullName || cls.school),
      grade: String(cls.grade || '10'),
      academicYear: cls.academicYear || '2025 - 2026',
      color: cls.color || '#9d5c63'
    });
    setShowAddClassModal(true);
  };

  // Handler: Mở modal thêm lớp học
  const handleOpenAddClass = () => {
    setEditingClassId(null);
    setNewClassForm({
      name: '',
      school: 'NP',
      customSchool: '',
      grade: '10',
      academicYear: '2025 - 2026',
      color: '#9d5c63'
    });
    setShowAddClassModal(true);
  };

  // Handler: Di chuyển thứ tự lớp học
  const handleMoveClass = (classId, direction, e) => {
    e?.stopPropagation();
    const index = classes.findIndex(c => c.id === classId);
    if (index === -1) return;

    let newClasses = [...classes];
    if (direction === 'left' && index > 0) {
      const temp = newClasses[index - 1];
      newClasses[index - 1] = newClasses[index];
      newClasses[index] = temp;
      setClasses(newClasses);
    } else if (direction === 'right' && index < classes.length - 1) {
      const temp = newClasses[index + 1];
      newClasses[index + 1] = newClasses[index];
      newClasses[index] = temp;
      setClasses(newClasses);
    }
    
    // Lưu lại thứ tự mảng vào settings để giữ nguyên khi reload
    const orderList = newClasses.map(c => c.id);
    saveSetting('classes_order', orderList).catch(err => console.error('Save classes_order err', err));
  };

  // Handler: Xóa lớp học (Cho phép xóa sạch toàn bộ các lớp)
  const handleDeleteClass = async (classId, className, e) => {
    e?.stopPropagation();
    if (window.confirm(`⚠️ CẢNH BÁO: Bạn có chắc chắn muốn xóa lớp "${className}" cùng toàn bộ dữ liệu học sinh của lớp này?`)) {
      try {
        await deleteClass(classId);
        const remainingClasses = classes.filter(c => c.id !== classId);
        setClasses(remainingClasses);
        if (activeClassId === classId) {
          setActiveClassId(remainingClasses[0]?.id || '');
        }
      } catch (err) {
        console.error('Lỗi xóa lớp:', err);
        alert('Không thể xóa lớp. Vui lòng thử lại.');
      }
    }
  };

  // Handler: Thêm hoặc Cập nhật lớp học
  const handleSaveNewClass = (e) => {
    e.preventDefault();
    if (!newClassForm.name.trim()) return;

    const schoolCode = newClassForm.school === 'OTHER' 
      ? (newClassForm.customSchool.trim().toUpperCase() || 'TRUONG') 
      : newClassForm.school;

    const schoolFullName = schoolCode === 'NP' 
      ? 'Trung tâm NP (NP)' 
      : schoolCode === 'THTH' 
        ? 'Trường Trung học Thực hành (THTH)' 
        : (newClassForm.customSchool.trim() || 'Trường học');

    if (editingClassId) {
      // Cập nhật lớp đã có
      setClasses(prev => prev.map(c => {
        if (c.id !== editingClassId) return c;
        return {
          ...c,
          name: newClassForm.name.trim(),
          school: schoolCode,
          schoolFullName: schoolFullName,
          grade: newClassForm.grade,
          academicYear: newClassForm.academicYear || '2025 - 2026',
          color: newClassForm.color || c.color || '#9d5c63',
        };
      }));
    } else {
      // Thêm lớp mới
      const newClassObj = {
        id: `cls_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        name: newClassForm.name.trim(),
        school: schoolCode,
        schoolFullName: schoolFullName,
        grade: newClassForm.grade,
        academicYear: newClassForm.academicYear || '2025 - 2026',
        teacher: 'Thầy Lê Công Chức',
        subject: 'Toán học',
        color: newClassForm.color || '#9d5c63',
        scoreColumns: DEFAULT_SCORE_COLUMNS,
        students: []
      };

      setClasses(prev => [...prev, newClassObj]);
      setActiveClassId(newClassObj.id);
    }

    setShowAddClassModal(false);
    setEditingClassId(null);
    setNewClassForm({
      name: '',
      school: 'NP',
      customSchool: '',
      grade: '10',
      academicYear: '2025 - 2026',
      color: '#9d5c63'
    });
  };

  // Handler: Mở modal thêm/sửa học sinh
  const handleOpenStudentModal = (student = null) => {
    if (student) {
      setEditingStudent(student);
      setStudentForm({ 
        ...student,
        scores: student.scores || {}
      });
    } else {
      setEditingStudent(null);
      setStudentForm({
        id: `HS${String((currentClass?.students?.length || 0) + 1).padStart(2, '0')}`,
        name: '',
        gender: 'Nam',
        dob: '',
        phone: '',
        email: '',
        address: '',
        note: '',
        scores: {}
      });
    }
    setShowAddModal(true);
  };

  // Handler: Lưu học sinh (Thêm mới hoặc Cập nhật)
  const handleSaveStudent = (e) => {
    e.preventDefault();
    if (!studentForm.name.trim()) return;

    // Tính điểm trung bình tự động dựa trên scoreColumns
    const activeColumns = currentClass?.scoreColumns || DEFAULT_SCORE_COLUMNS;
    let totalWeightedScore = 0;
    let totalWeight = 0;
    let hasAnyScore = false;

    activeColumns.forEach(col => {
       const val = parseFloat(studentForm.scores?.[col.id]);
       if (!isNaN(val)) {
          totalWeightedScore += val * col.weight;
          totalWeight += col.weight;
          hasAnyScore = true;
       }
    });

    let avg = '';
    if (hasAnyScore && totalWeight > 0) {
      avg = (totalWeightedScore / totalWeight).toFixed(1);
    }

    const finalScores = {
      ...studentForm.scores,
      avg: avg
    };

    setClasses(prevClasses => prevClasses.map(cls => {
      if (cls.id !== currentClass.id) return cls;

      let updatedStudents;
      if (editingStudent) {
        // Edit
        let finalId = studentForm.id.trim();
        if (!finalId.startsWith(`${cls.id}_`)) {
           finalId = `${cls.id}_${finalId}`;
        }
        updatedStudents = cls.students.map(s => s.id === editingStudent.id ? { ...studentForm, id: finalId, scores: finalScores } : s);
      } else {
        // Add
        let finalId = studentForm.id.trim() || `HS-${Date.now().toString().slice(-4)}`;
        if (!finalId.startsWith(`${cls.id}_`)) {
           finalId = `${cls.id}_${finalId}`;
        }
        const newStudent = {
          ...studentForm,
          scores: finalScores,
          id: finalId,
          status: 'active'
        };
        updatedStudents = [...cls.students, newStudent];
      }

      return { ...cls, students: updatedStudents };
    }));

    setShowAddModal(false);
  };

  // Handler: Xóa 1 học sinh cụ thể
  const handleDeleteStudent = (student) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa học sinh "${student.name}" (Mã: ${student.id}) ra khỏi lớp ${currentClass.name}?`)) {
      setClasses(prevClasses => prevClasses.map(cls => {
        if (cls.id !== currentClass.id) return cls;
        return {
          ...cls,
          students: cls.students.filter(s => s.id !== student.id)
        };
      }));
      setSelectedStudentIds(prev => prev.filter(id => id !== student.id));
    }
  };

  // Handler: Xóa hàng loạt học sinh đã chọn
  const handleBatchDelete = () => {
    if (selectedStudentIds.length === 0) return;
    if (window.confirm(`Bạn có chắc chắn muốn xóa ${selectedStudentIds.length} học sinh đã chọn ra khỏi lớp ${currentClass.name}?`)) {
      setClasses(prevClasses => prevClasses.map(cls => {
        if (cls.id !== currentClass.id) return cls;
        return {
          ...cls,
          students: cls.students.filter(s => !selectedStudentIds.includes(s.id))
        };
      }));
      setSelectedStudentIds([]);
    }
  };

  // Handler: Xóa toàn bộ học sinh trong lớp
  const handleClearAllStudents = () => {
    if (window.confirm(`⚠️ CẢNH BÁO: Bạn có chắc chắn muốn xóa TOÀN BỘ học sinh trong lớp ${currentClass.name}?`)) {
      setClasses(prevClasses => prevClasses.map(cls => {
        if (cls.id !== currentClass.id) return cls;
        return {
          ...cls,
          students: []
        };
      }));
      setSelectedStudentIds([]);
    }
  };

  // Handler: Khôi phục danh sách học sinh mẫu ban đầu
  const handleResetToDefault = () => {
    if (window.confirm('Khôi phục danh sách lớp và học sinh về dữ liệu mặc định ban đầu?')) {
      setClasses(INITIAL_CLASSES_DATA);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_CLASSES_DATA));
      saveAllClasses(INITIAL_CLASSES_DATA);
      setSelectedStudentIds([]);
    }
  };

  // Handler: Toggle chọn tất cả học sinh đang hiển thị
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const allIds = filteredStudents.map(s => s.id);
      setSelectedStudentIds(allIds);
    } else {
      setSelectedStudentIds([]);
    }
  };

  // Handler: Toggle chọn 1 học sinh
  const handleToggleSelectStudent = (id) => {
    setSelectedStudentIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Xử lý đọc file từ input hoặc drag drop
  const processUploadedFile = async (file) => {
    if (!file) return;
    setImportFile(file);
    setImportError('');
    setImportSuccess('');

    try {
      const { parsedStudents, newScoreColumns } = await parseStudentExcelFile(file);
      if (parsedStudents.length === 0) {
        setImportError('File không có dữ liệu học sinh hoặc sai định dạng!');
      } else {
        setImportPreview(parsedStudents);
        setNewScoreColumnsFromExcel(newScoreColumns);
        
        // Cảnh báo trùng mã số học sinh
        const existingIds = new Set((currentClass?.students || []).map(s => 
          s.id.startsWith(`${currentClass?.id}_`) ? s.id.replace(`${currentClass?.id}_`, '') : s.id
        ));
        const duplicateCount = parsedStudents.filter(s => existingIds.has(s.id)).length;
        if (duplicateCount > 0) {
          setImportError(`⚠️ Có ${duplicateCount} học sinh trong file bị trùng mã với học sinh đang có trong lớp. Khi Xác nhận, hệ thống sẽ CHỈ GHI ĐÈ / CẬP NHẬT điểm cho các học sinh này.`);
        }
      }
    } catch (err) {
      console.error(err);
      setImportError('Có lỗi khi đọc file. Vui lòng kiểm tra lại định dạng file Excel (.xlsx, .xls, .csv)!');
    }
  };

  // Handler: Chọn file qua dialog
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      processUploadedFile(file);
    }
  };

  // Handler: Drag and drop
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      processUploadedFile(file);
      e.dataTransfer.clearData();
    }
  };

  // Handler: Xác nhận Import dữ liệu học sinh vào lớp
  const handleConfirmImport = () => {
    if (importPreview.length === 0) return;

    setClasses(prevClasses => prevClasses.map(cls => {
      if (cls.id !== currentClass.id) return cls;

      let existingCols = cls.scoreColumns || DEFAULT_SCORE_COLUMNS;
      let updatedScoreColumns = newScoreColumnsFromExcel.map(newCol => {
         const existing = existingCols.find(c => c.id === newCol.id);
         return {
            ...newCol,
            weight: newCol.weight !== null ? newCol.weight : (existing ? existing.weight : 1)
         };
      });

      // Add back any columns that were in the class but NOT in the excel file
      existingCols.forEach(oldCol => {
         if (!updatedScoreColumns.some(c => c.id === oldCol.id)) {
            updatedScoreColumns.push(oldCol);
         }
      });

      const processedPreview = importPreview.map(s => ({
        ...s,
        id: s.id.startsWith(`${cls.id}_`) ? s.id : `${cls.id}_${s.id}`
      }));

      if (importMode === 'replace') {
        // Thay thế toàn bộ danh sách lớp bằng file mới
        return {
          ...cls,
          students: processedPreview,
          scoreColumns: updatedScoreColumns
        };
      } else {
        // Gộp thêm vào danh sách lớp hiện tại (ưu tiên giữ đúng thứ tự của file Excel)
        const existingMap = new Map(cls.students.map(s => [s.id, s]));
        
        // Tạo map từ danh sách mới (để đảm bảo thứ tự)
        const newMap = new Map(processedPreview.map(s => [s.id, s]));
        const mergedStudents = [];

        // 1. Thêm các học sinh có trong file Excel (theo ĐÚNG thứ tự của file Excel)
        processedPreview.forEach(s => {
          mergedStudents.push({ 
            ...(existingMap.get(s.id) || {}), 
            ...s, 
            scores: { ...(existingMap.get(s.id)?.scores || {}), ...s.scores }
          });
        });

        // 2. Thêm những học sinh cũ KHÔNG có trong file Excel vào cuối danh sách
        cls.students.forEach(s => {
          if (!newMap.has(s.id)) {
            mergedStudents.push(s);
          }
        });

        return {
          ...cls,
          students: mergedStudents,
          scoreColumns: updatedScoreColumns
        };
      }
    }));

    setImportSuccess(`Đã cập nhật ${importPreview.length} học sinh vào ${currentClass.name}!`);
    setTimeout(() => {
      setShowImportModal(false);
      setImportFile(null);
      setImportPreview([]);
      setImportSuccess('');
    }, 1200);
  };

  // Handler: Xuất Excel danh sách học sinh lớp hiện tại
  const handleExportExcel = () => {
    if (!currentClass || !(currentClass?.students?.length || 0)) {
      alert('Lớp học chưa có học sinh để xuất danh sách!');
      return;
    }
    exportStudentsToExcel(currentClass.students, currentClass.name, currentClass.scoreColumns);
  };

  const activeColumns = currentClass?.scoreColumns || DEFAULT_SCORE_COLUMNS;
  const isAllSelected = filteredStudents.length > 0 && filteredStudents.every(s => selectedStudentIds.includes(s.id));

  return (
    <div className="classes-page">
      {/* Top Header & School Tabs */}
      <div className="classes-header">
        <div className="classes-title-area">
          <h1>
            <UserRound className="text-primary" size={28} />
            QUẢN LÝ LỚP HỌC
          </h1>

        </div>

        {isTeacher && (
          <div className="flex items-center gap-2 flex-wrap">
            <LayoutGroup id="classes-school-tabs">
              <div className="school-tabs">
                {[
                  { id: 'ALL', label: 'Tất cả', showIcon: false },
                  { id: 'NP', label: 'Trung tâm NP (NP)', showIcon: true },
                  { id: 'THTH', label: 'TH Thực hành (THTH)', showIcon: true },
                ].map((sch) => {
                  const isSchActive = selectedSchool === sch.id;
                  return (
                    <button
                      key={sch.id}
                      className={`school-tab-btn ${isSchActive ? 'active' : ''}`}
                      onClick={() => setSelectedSchool(sch.id)}
                    >
                      {isSchActive && (
                        <motion.span
                          layoutId="classes-school-pill"
                          className="school-tab-active-bg"
                          transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.78 }}
                        />
                      )}
                      {sch.showIcon && <School size={16} />}
                      <span>{sch.label}</span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>

            <button 
              className="btn btn-primary flex items-center gap-1.5"
              style={{ padding: '0.55rem 1.15rem', borderRadius: 'var(--radius-md)', fontWeight: 600 }}
              onClick={handleOpenAddClass}
            >
              <Plus size={16} /> Thêm Lớp Học
            </button>
          </div>
        )}
      </div>

      <div className="classes-scroll-body">
      {/* Grid Danh Sách Lớp Học */}
      {filteredClasses.length === 0 ? (
        <div key={`empty-${selectedSchool}`} className="empty-classes-card tab-panel-smooth" style={{
          textAlign: 'center',
          padding: '3rem 2rem',
          background: 'var(--surface-color)',
          borderRadius: 'var(--radius-lg, 16px)',
          border: '1px dashed var(--border-color)',
          margin: '1.5rem 0',
          color: 'var(--text-secondary)'
        }}>
          <School size={48} style={{ margin: '0 auto 1rem', opacity: 0.65, color: 'var(--primary-color)' }} />
          <h3 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '0.5rem' }}>
            Chưa Có Lớp Học Nào
          </h3>
          <p style={{ maxWidth: '400px', margin: '0 auto 1.5rem', fontSize: '0.9rem' }}>
            Hệ thống hiện tại chưa có lớp học nào. Hãy nhấn nút bên dưới để tạo lớp học đầu tiên của thầy!
          </p>
          {isTeacher && (
            <button 
              className="btn btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', margin: '0 auto' }}
              onClick={handleOpenAddClass}
            >
              <Plus size={16} /> Thêm Lớp Học
            </button>
          )}
        </div>
      ) : isTeacher ? (
        <LayoutGroup id="classes-grid-group">
          <div key={`grid-${selectedSchool}`} className="classes-grid tab-panel-smooth">
            {filteredClasses.map((cls) => {
              const isSelected = cls.id === activeClassId;
              const globalIndex = classes.findIndex(c => c.id === cls.id);
              return (
                <div 
                  key={cls.id} 
                  className={`class-card ${isSelected ? 'active' : ''}`}
                  onClick={() => setActiveClassId(cls.id)}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="classes-active-card-ring"
                      className="class-card-active-ring"
                      transition={{ type: 'spring', stiffness: 400, damping: 32, mass: 0.8 }}
                    />
                  )}
                  <div className="class-card-top">
                  <span 
                    className="class-badge" 
                    style={{ 
                      backgroundColor: cls.school === 'NP' ? '#e0e7ff' : (cls.school === 'THTH' ? '#ecfdf5' : '#fef3c7'),
                      color: cls.school === 'NP' ? '#4338ca' : (cls.school === 'THTH' ? '#047857' : '#b45309')
                    }}
                  >
                    Trường {cls.school}
                  </span>
                  <span className="text-xs text-gray-500 font-semibold">Khối {cls.grade}</span>
                </div>
                
                <div className="class-name">{cls.name}</div>
                <div className="class-school-desc">{cls.schoolFullName}</div>

                <div className="class-card-stats">
                  <div className="stat-item">
                    <GraduationCap size={15} />
                    <span>Sĩ số: <strong>{cls.students?.length || 0}</strong></span>
                  </div>
                  <div className="stat-item">
                    <img
                      src={appearancesMap.teacher?.avatar || DEFAULT_AVATAR}
                      alt="GV"
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        backgroundColor: 'white',
                        ...getFrameStyle(appearancesMap.teacher?.frame),
                      }}
                    />
                    <span>GV: <strong>{cls.teacher || 'Thầy Lê Công Chức'}</strong></span>
                  </div>
                </div>

                {/* Điều chỉnh thứ tự lớp, Sửa lớp & Xóa lớp (Dành cho Giáo viên) */}
                {isTeacher && (
                  <div className="class-card-actions" onClick={(e) => e.stopPropagation()}>
                    <button 
                      type="button" 
                      className="class-action-btn"
                      title="Di chuyển sang trái / lên trước"
                      onClick={(e) => handleMoveClass(cls.id, 'left', e)}
                      disabled={globalIndex === 0}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button 
                      type="button" 
                      className="class-action-btn"
                      title="Di chuyển sang phải / về sau"
                      onClick={(e) => handleMoveClass(cls.id, 'right', e)}
                      disabled={globalIndex === classes.length - 1}
                    >
                      <ChevronRight size={16} />
                    </button>
                    <button 
                      type="button" 
                      className="class-action-btn"
                      style={{ marginLeft: 'auto', marginRight: '0.25rem', color: 'var(--primary-color)' }}
                      title={`Chỉnh sửa thông tin lớp ${cls.name}`}
                      onClick={(e) => handleOpenEditClass(cls, e)}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      type="button" 
                      className="class-action-btn btn-delete"
                      title={`Xóa lớp ${cls.name}`}
                      onClick={(e) => handleDeleteClass(cls.id, cls.name, e)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          </div>
        </LayoutGroup>
      ) : null}

      {/* Banner Cá Nhân Dành Riêng Cho Học Sinh Đang Đăng Nhập */}
      {isStudent && myStudentProfile && currentClass && (() => {
        const myApp = appearancesMap[myStudentProfile.id] || getProfileAppearance({ isTeacher: false, studentId: myStudentProfile.id });
        const teacherApp = appearancesMap.teacher;
        return (
        <div className="student-banner">
          <div className="student-banner-left">
            <div
              className="student-banner-avatar"
              style={{
                overflow: 'hidden',
                padding: myApp?.frame === 'rainbow' ? '3px' : 0,
                background: 'white',
                ...getFrameStyle(myApp?.frame),
              }}
            >
              {myApp?.avatar ? (
                <img
                  src={myApp.avatar}
                  alt={myStudentProfile.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                />
              ) : (
                myStudentProfile.name ? myStudentProfile.name.charAt(myStudentProfile.name.lastIndexOf(' ') + 1) || myStudentProfile.name.charAt(0) : 'H'
              )}
            </div>
            <div className="student-banner-info">
              <h3>{myStudentProfile.name} <span style={{ fontSize: '0.85rem', opacity: 0.85 }}>({myStudentProfile.id.startsWith(`${currentClass.id}_`) ? myStudentProfile.id.replace(`${currentClass.id}_`, '') : myStudentProfile.id})</span></h3>
              <p style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <span>Lớp: <strong>{currentClass.name}</strong> • Trường: <strong>{currentClass.schoolFullName}</strong> • GV:</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <img
                    src={teacherApp?.avatar || DEFAULT_AVATAR}
                    alt="GV"
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      backgroundColor: 'white',
                    }}
                  />
                  <strong>{currentClass.teacher}</strong>
                </span>
              </p>
            </div>
          </div>

          <div className="student-banner-right">
            {activeColumns.map(col => (
               <div key={col.id} className="student-score-stat">
                 <span className="label">{col.name}</span>
                 <span className="val">{myStudentProfile.scores?.[col.id] || '—'}</span>
               </div>
            ))}
            <div className="student-score-stat" style={{ borderLeft: '1px solid rgba(255,255,255,0.3)', paddingLeft: '0.75rem' }}>
              <span className="label" style={{ color: '#fef08a' }}>ĐTB Môn</span>
              <span className="val" style={{ color: '#fef08a', fontWeight: 900 }}>
                {myStudentProfile.scores?.avg || '—'}
              </span>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Chi Tiết Lớp Học & Bảng Quản Lý Danh Sách Học Sinh */}
      {currentClass && (
        <div key={currentClass.id} className="class-detail-container subtab-panel-smooth">
          {/* Header Chi Tiết Lớp */}
          <div className="detail-header">
            <div className="detail-title-group">
              <h2>
                <GraduationCap size={24} color={currentClass.school === 'NP' ? 'var(--primary-color)' : '#10b981'} />
                Danh Sách Lớp {currentClass.name}
              </h2>
              <div className="detail-meta-info">
                <span>Đơn vị: <strong>{currentClass.schoolFullName}</strong></span>
                <span>•</span>
                <span style={{ display: 'inline-flex', alignItems: 'center' }}>Niên khóa: 
                  {isEditingYear && isTeacher ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: '4px' }}>
                      <input
                        type="text"
                        value={tempYear}
                        onChange={(e) => setTempYear(e.target.value)}
                        onBlur={() => {
                          setClasses(prev => prev.map(c => c.id === currentClass.id ? { ...c, academicYear: tempYear } : c));
                          setIsEditingYear(false);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setClasses(prev => prev.map(c => c.id === currentClass.id ? { ...c, academicYear: tempYear } : c));
                            setIsEditingYear(false);
                          }
                        }}
                        autoFocus
                        className="input"
                        style={{ padding: '2px 4px', width: '100px', fontSize: '0.85rem' }}
                      />
                    </span>
                  ) : (
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: '4px' }}>
                      {currentClass.academicYear}
                      {isTeacher && (
                        <button 
                          onClick={() => {
                            setTempYear(currentClass.academicYear || '2025 - 2026');
                            setIsEditingYear(true);
                          }}
                          style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '0', display: 'flex' }}
                          title="Sửa niên khóa"
                        >
                          <Edit2 size={12} />
                        </button>
                      )}
                    </strong>
                  )}
                </span>
                <span>•</span>
                <span>Sĩ số: <strong>{(currentClass?.students?.length || 0)} học sinh</strong></span>
              </div>
            </div>

            {/* Nút hành động (Chỉ giáo viên mới thấy) */}
            {isTeacher && (
              <div className="detail-actions">
                <button 
                  className="btn btn-secondary" 
                  onClick={handleExportExcel}
                  title="Tải về danh sách học sinh định dạng Excel (.xlsx)"
                >
                  <Download size={16} />
                  <span>Xuất Excel</span>
                </button>

                <button 
                  className="btn btn-secondary"
                  style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}
                  onClick={() => {
                    const today = new Date().toISOString().split('T')[0];
                    setAttendanceDate(today);
                    const existingRecord = currentClass?.attendance?.[today];
                    if (existingRecord) {
                      setAttendanceData(existingRecord);
                    } else {
                      const initialData = {};
                      currentClass?.students?.forEach(s => {
                        initialData[s.id] = 'present'; // Default to present
                      });
                      setAttendanceData(initialData);
                    }
                    setShowAttendanceModal(true);
                  }}
                  title="Điểm danh buổi học"
                >
                  <CheckCircle2 size={16} />
                  <span>Điểm Danh</span>
                </button>

                <button 
                  className="btn btn-secondary"
                  onClick={() => {
                    setImportFile(null);
                    setImportPreview([]);
                    setNewScoreColumnsFromExcel([]);
                    setImportError('');
                    setImportSuccess('');
                    setImportMode('merge');
                    setShowImportModal(true);
                  }}
                  title="Nhập danh sách học sinh từ file Excel (.xlsx, .xls, .csv)"
                >
                  <FileSpreadsheet size={16} className="text-emerald-600" />
                  <span>Nhập từ Excel</span>
                </button>

                <button 
                  className="btn btn-primary"
                  onClick={() => handleOpenStudentModal()}
                >
                  <Plus size={16} />
                  <span>Thêm Học Sinh</span>
                </button>
              </div>
            )}
          </div>

          {/* Thanh công cụ tìm kiếm, lọc và các nút xóa */}
          <div className="filter-toolbar">
            <div className="search-box">
              <Search size={16} />
              <input 
                type="text" 
                className="input" 
                placeholder="Tìm học sinh theo tên, mã số, SĐT..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="filter-group">
              <select 
                className="input" 
                style={{ minWidth: '180px', padding: '0.4rem 0.75rem', fontSize: '0.9rem' }}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                title="Sắp xếp danh sách học sinh"
              >
                <option value="excel">Sắp xếp: Thứ tự nhập (Excel)</option>
                <option value="name_asc">Sắp xếp: Theo Tên (A-Z)</option>
                <option value="score_desc">Sắp xếp: Điểm TB giảm dần</option>
                <option value="score_asc">Sắp xếp: Điểm TB tăng dần</option>
              </select>
              {/* Batch Actions khi chọn nhiều học sinh */}
              {selectedStudentIds.length > 0 && isTeacher && (
                <button 
                  className="btn" 
                  style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', padding: '0.4rem 0.8rem', fontSize: '0.825rem' }}
                  onClick={handleBatchDelete}
                  title="Xóa các học sinh đã chọn"
                >
                  <UserMinus size={15} />
                  <span>Xóa {selectedStudentIds.length} học sinh đã chọn</span>
                </button>
              )}

              {isTeacher && (currentClass?.students?.length || 0) > 0 && (
                <button 
                  className="btn-icon delete" 
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem', border: '1px solid #fee2e2', color: '#dc2626' }}
                  onClick={handleClearAllStudents}
                  title="Xóa toàn bộ danh sách lớp này"
                >
                  <UserX size={15} />
                  <span style={{ marginLeft: '4px' }}>Xóa hết</span>
                </button>
              )}



              <span className="text-xs text-gray-500" style={{ marginLeft: '0.5rem' }}>
                Hiển thị <strong>{sortedAndFilteredStudents.length}</strong> / {(currentClass?.students?.length || 0)} HS
              </span>
            </div>
          </div>

          {/* Bảng danh sách học sinh (Desktop) */}
          <div className="table-responsive desktop-students-table">
            {sortedAndFilteredStudents.length > 0 ? (
              <table className="students-table">
                <thead>
                  <tr>
                    {isTeacher && (
                      <th style={{ width: '40px', textAlign: 'center' }}>
                        <input 
                          type="checkbox" 
                          checked={isAllSelected}
                          onChange={handleSelectAll}
                          title="Chọn tất cả"
                          style={{ cursor: 'pointer' }}
                        />
                      </th>
                    )}
                    <th style={{ width: '50px' }}>STT</th>
                    <th style={{ width: '90px' }}>Mã HS</th>
                    <th>Họ và Tên</th>
                    <th style={{ width: '80px' }}>Giới Tính</th>
                    {activeColumns.map(col => (
                      <th key={col.id} style={{ width: '75px', textAlign: 'center' }}>{col.name}</th>
                    ))}
                    <th style={{ width: '75px', textAlign: 'center' }}>ĐTB</th>
                    <th style={{ width: '90px', textAlign: 'center' }}>Chuyên Cần</th>
                    <th>Ghi Chú</th>
                    {isTeacher && <th style={{ width: '100px', textAlign: 'center' }}>Thao tác</th>}
                  </tr>
                </thead>
                <tbody>
                  {sortedAndFilteredStudents.map((student, idx) => {
                    const isChecked = selectedStudentIds.includes(student.id);
                    const isMe = isStudent && student.id === currentStudentId;
                    const canSeeScore = isTeacher || isMe;

                    return (
                      <tr 
                        key={student.id || idx} 
                        className={`${isMe ? 'my-row-highlight' : ''} ${isChecked ? 'row-selected' : ''}`}
                      >
                        {isTeacher && (
                          <td style={{ textAlign: 'center' }}>
                            <input 
                              type="checkbox" 
                              checked={isChecked}
                              onChange={() => handleToggleSelectStudent(student.id)}
                              style={{ cursor: 'pointer' }}
                            />
                          </td>
                        )}
                        <td style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>{idx + 1}</td>
                        <td>
                          {canSeeScore ? (
                            <span style={{ fontFamily: 'monospace', fontWeight: '600', color: 'var(--primary-color)' }}>
                              {student.id.startsWith(`${currentClass?.id}_`) ? student.id.replace(`${currentClass?.id}_`, '') : student.id}
                            </span>
                          ) : (
                            <span className="score-hidden" style={{ fontSize: '0.775rem' }}>
                              <Lock size={12} /> Ẩn
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            {(() => {
                              const studentApp = appearancesMap[student.id] || (isMe ? getProfileAppearance({ isTeacher: false, studentId: student.id }) : null);
                              if (studentApp?.avatar) {
                                return (
                                  <div
                                    className="student-avatar"
                                    style={{
                                      overflow: 'hidden',
                                      background: 'white',
                                      flexShrink: 0,
                                      ...getFrameStyle(studentApp.frame),
                                    }}
                                  >
                                    <img
                                      src={studentApp.avatar}
                                      alt={student.name}
                                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                                    />
                                  </div>
                                );
                              }
                              return (
                                <div className="student-avatar" style={isMe ? { background: 'var(--btn-primary-bg, var(--primary-color))', color: 'var(--btn-primary-text, #fff)' } : {}}>
                                  {student.name ? student.name.charAt(student.name.lastIndexOf(' ') + 1) || student.name.charAt(0) : 'H'}
                                </div>
                              );
                            })()}
                            <div>
                              <StudentName 
                                studentId={student.id} 
                                name={student.name} 
                                style={{ fontWeight: isMe ? '700' : '600', color: isMe ? 'var(--primary-color)' : 'inherit' }} 
                              />
                              {isMe && <span style={{ marginLeft: '6px', fontSize: '0.75rem', background: 'var(--sub-heading-bg)', color: 'var(--sub-heading-color)', padding: '1px 6px', borderRadius: '4px', verticalAlign: 'middle', fontWeight: 600 }}>Chính bạn</span>}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`gender-badge ${student.gender === 'Nữ' ? 'nu' : 'nam'}`}>
                            {student.gender || 'Nam'}
                          </span>
                        </td>

                        {activeColumns.map(col => (
                           <td key={col.id} style={{ textAlign: 'center' }}>
                             {canSeeScore ? (
                               <span className="score-badge">{student.scores?.[col.id] || '—'}</span>
                             ) : (
                               <span className="score-hidden"><Lock size={12} /> Ẩn</span>
                             )}
                           </td>
                        ))}

                        {/* Điểm Trung Bình Môn */}
                        <td style={{ textAlign: 'center' }}>
                          {canSeeScore ? (
                            <span className={`score-badge ${Number(student.scores?.avg) >= 8 ? 'high' : Number(student.scores?.avg) >= 6.5 ? 'medium' : 'low'}`}>
                              {student.scores?.avg || '—'}
                            </span>
                          ) : (
                            <span className="score-hidden"><Lock size={12} /> Ẩn</span>
                          )}
                        </td>

                        {/* Chuyên cần */}
                        <td style={{ textAlign: 'center' }}>
                          {(() => {
                            const attendanceRecords = currentClass?.attendance || {};
                            const totalSessions = Object.keys(attendanceRecords).length;
                            if (totalSessions === 0) return <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>—</span>;
                            
                            let presentCount = 0;
                            Object.values(attendanceRecords).forEach(session => {
                               if (session[student.id] === 'present' || session[student.id] === 'excused') presentCount++;
                            });
                            
                            const percent = Math.round((presentCount / totalSessions) * 100);
                            let color = '#22c55e'; // Green
                            if (percent < 80) color = '#ef4444'; // Red
                            else if (percent < 90) color = '#f59e0b'; // Orange
                            
                            return (
                              <span style={{ fontWeight: 'bold', color: color, fontSize: '0.85rem' }}>
                                {percent}%
                              </span>
                            );
                          })()}
                        </td>

                        <td>
                          {student.note ? (
                            <span style={{ 
                              background: '#fef3c7', 
                              color: '#92400e', 
                              padding: '0.15rem 0.5rem', 
                              borderRadius: '4px',
                              fontSize: '0.75rem',
                              fontWeight: '500'
                            }}>
                              {student.note}
                            </span>
                          ) : '—'}
                        </td>
                        {isTeacher && (
                          <td>
                            <div className="action-btns" style={{ justifyContent: 'center' }}>
                              <button 
                                className="btn-icon edit" 
                                onClick={() => handleOpenStudentModal(student)}
                                title="Chỉnh sửa thông tin & điểm số"
                              >
                                <Edit2 size={15} />
                              </button>
                              <button 
                                className="btn-icon delete" 
                                onClick={() => handleDeleteStudent(student)}
                                title={`Xóa ${student.name} khỏi lớp`}
                                style={{ color: '#ef4444' }}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Users size={36} />
                </div>
                <h3>Không có học sinh nào</h3>
                <p>
                  {searchTerm ? 'Không tìm thấy học sinh khớp với từ khóa tìm kiếm.' : 'Lớp học hiện tại đang trống.'}
                </p>
                {isTeacher && !searchTerm && (
                  <div className="flex gap-2">
                    <button className="btn btn-primary" onClick={() => handleOpenStudentModal()}>
                      <Plus size={16} />
                      <span>Thêm học sinh</span>
                    </button>
                    <button className="btn btn-secondary" onClick={handleResetToDefault}>
                      <RotateCcw size={16} />
                      <span>Nạp danh sách mẫu</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Danh sách học sinh dạng thẻ di động (Mobile Contact Cards) */}
          <div className="mobile-student-cards">
            {sortedAndFilteredStudents.length > 0 ? (
              sortedAndFilteredStudents.map((student, idx) => {
                const isChecked = selectedStudentIds.includes(student.id);
                const isMe = isStudent && student.id === currentStudentId;
                const canSeeScore = isTeacher || isMe;
                const studentApp = appearancesMap[student.id] || (isMe ? getProfileAppearance({ isTeacher: false, studentId: student.id }) : null);
                const displayCode = student.id.startsWith(`${currentClass?.id}_`) ? student.id.replace(`${currentClass?.id}_`, '') : student.id;
                const attendanceRecords = currentClass?.attendance || {};
                const totalSessions = Object.keys(attendanceRecords).length;
                let presentCount = 0;
                if (totalSessions > 0) {
                  Object.values(attendanceRecords).forEach(session => {
                    if (session[student.id] === 'present' || session[student.id] === 'excused') presentCount++;
                  });
                }
                const attPercent = totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : null;

                return (
                  <div
                    key={`m-${student.id || idx}`}
                    className={`mobile-student-card ${isMe ? 'is-me' : ''} ${isChecked ? 'is-selected' : ''}`}
                  >
                    <div className="m-student-card-main">
                      {isTeacher && (
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelectStudent(student.id)}
                          className="m-student-checkbox"
                          aria-label={`Chọn ${student.name}`}
                        />
                      )}

                      {studentApp?.avatar ? (
                        <div
                          className="student-avatar m-student-avatar"
                          style={{
                            overflow: 'hidden',
                            background: 'white',
                            flexShrink: 0,
                            ...getFrameStyle(studentApp.frame),
                          }}
                        >
                          <img
                            src={studentApp.avatar}
                            alt={student.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                          />
                        </div>
                      ) : (
                        <div className="student-avatar m-student-avatar" style={isMe ? { background: 'var(--btn-primary-bg, var(--primary-color))', color: 'var(--btn-primary-text, #fff)' } : {}}>
                          {student.name ? student.name.charAt(student.name.lastIndexOf(' ') + 1) || student.name.charAt(0) : 'H'}
                        </div>
                      )}

                      <div className="m-student-info">
                        <div className="m-student-name-row">
                          <span className="m-student-idx">#{idx + 1}</span>
                          <StudentName
                            studentId={student.id}
                            name={student.name}
                            style={{ fontWeight: 700, fontSize: '0.92rem', color: isMe ? 'var(--primary-color)' : 'var(--text-primary)' }}
                          />
                          {isMe && <span className="m-me-tag">Bạn</span>}
                        </div>
                        <div className="m-student-meta">
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                            {canSeeScore ? displayCode : <><Lock size={11} /> Ẩn mã</>}
                          </span>
                          <span>•</span>
                          <span>{student.gender || 'Nam'}</span>
                          {canSeeScore && student.scores?.avg && (
                            <>
                              <span>•</span>
                              <span className={`m-score-chip ${Number(student.scores.avg) >= 8 ? 'high' : Number(student.scores.avg) >= 6.5 ? 'medium' : 'low'}`}>
                                ĐTB {student.scores.avg}
                              </span>
                            </>
                          )}
                          {attPercent !== null && (
                            <>
                              <span>•</span>
                              <span style={{ fontWeight: 700, color: attPercent < 80 ? '#ef4444' : attPercent < 90 ? '#f59e0b' : '#10b981' }}>
                                CC {attPercent}%
                              </span>
                            </>
                          )}
                        </div>
                        {student.note && (
                          <div className="m-student-note">{student.note}</div>
                        )}
                      </div>

                      {isTeacher && (
                        <div className="m-student-actions">
                          <button
                            type="button"
                            className="btn-icon edit"
                            onClick={() => handleOpenStudentModal(student)}
                            title="Sửa"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon delete"
                            onClick={() => handleDeleteStudent(student)}
                            title="Xóa"
                            style={{ color: '#ef4444' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                <Users size={30} style={{ opacity: 0.45, marginBottom: '0.5rem' }} />
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {searchTerm ? 'Không tìm thấy học sinh phù hợp.' : 'Lớp học hiện tại đang trống.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
      </div>

      {/* Modal: Thêm / Sửa Học Sinh */}
      <AnimatedPopup
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
      >
            <div className="modal-header">
              <h3>{editingStudent ? 'Chỉnh Sửa Thông Tin Học Sinh' : `Thêm Học Sinh Vào ${currentClass?.name}`}</h3>
              <button className="btn-icon" onClick={() => setShowAddModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSaveStudent}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Mã Học Sinh (Dùng đăng nhập) *</label>
                    <input 
                      type="text" 
                      className="input" 
                      value={studentForm.id.startsWith(`${currentClass?.id}_`) ? studentForm.id.replace(`${currentClass?.id}_`, '') : studentForm.id}
                      onChange={(e) => {
                        const val = e.target.value;
                        setStudentForm({ ...studentForm, id: val, phone: studentForm.phone || val });
                      }}
                      placeholder="Trùng với Số điện thoại (VD: 0984746761)"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Giới Tính</label>
                    <select 
                      className="input"
                      value={studentForm.gender}
                      onChange={(e) => setStudentForm({ ...studentForm, gender: e.target.value })}
                    >
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Họ và Tên Học Sinh *</label>
                  <input 
                    type="text" 
                    className="input" 
                    value={studentForm.name}
                    onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                    placeholder="VD: Nguyễn Văn An"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Ngày Sinh</label>
                    <input 
                      type="date" 
                      className="input" 
                      value={studentForm.dob}
                      onChange={(e) => setStudentForm({ ...studentForm, dob: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Số Điện Thoại (Mã đăng nhập) *</label>
                    <input 
                      type="tel" 
                      className="input" 
                      value={studentForm.phone}
                      onChange={(e) => {
                        const val = e.target.value;
                        setStudentForm({ 
                          ...studentForm, 
                          phone: val, 
                          // Tự động đồng bộ Mã HS nếu chưa nhập hoặc đang trùng
                          id: (!studentForm.id || studentForm.id === studentForm.phone) ? val : studentForm.id 
                        });
                      }}
                      placeholder="VD: 0984746761"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Email Liên Hệ</label>
                  <input 
                    type="email" 
                    className="input" 
                    value={studentForm.email}
                    onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                    placeholder="VD: hocsinh@gmail.com"
                  />
                </div>

                <div className="form-group">
                  <label>Ghi Chú / Chức Vụ</label>
                  <input 
                    type="text" 
                    className="input" 
                    value={studentForm.note}
                    onChange={(e) => setStudentForm({ ...studentForm, note: e.target.value })}
                    placeholder="VD: Lớp trưởng, Tổ trưởng..."
                  />
                </div>

                {/* Phần Nhập Điểm Số Môn Học */}
                <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px dashed #cbd5e1' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <label style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary-color)', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <BarChart3 size={16} /> Bảng Điểm Môn Toán
                    </label>
                    <button 
                      type="button"
                      className="btn btn-secondary" 
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                      onClick={() => {
                        setTempScoreColumns([...(currentClass?.scoreColumns || DEFAULT_SCORE_COLUMNS)]);
                        setShowScoreConfigModal(true);
                      }}
                    >
                      <Edit2 size={12} style={{ marginRight: '4px' }}/> Cấu hình cột điểm
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '0.75rem' }}>
                    {activeColumns.map(col => (
                       <div key={col.id} className="form-group" style={{ margin: 0 }}>
                         <label style={{ fontSize: '0.75rem' }}>{col.name} (x{col.weight})</label>
                         <input 
                           type="number" 
                           step="0.1" min="0" max="10"
                           className="input" 
                           value={studentForm.scores?.[col.id] ?? ''}
                           onChange={(e) => setStudentForm({ 
                             ...studentForm, 
                             scores: { ...studentForm.scores, [col.id]: e.target.value } 
                           })}
                           placeholder="0.0"
                         />
                       </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Hủy Bỏ
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingStudent ? 'Cập Nhật' : 'Thêm Vào Lớp'}
                </button>
              </div>
            </form>
      </AnimatedPopup>

      {/* Modal: Nhập từ Excel / CSV */}
      <AnimatedPopup
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
      >
            <div className="modal-header">
              <h3>Nhập Danh Sách Học Sinh Từ Excel</h3>
              <button className="btn-icon" onClick={() => setShowImportModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Đang nhập cho lớp: <strong style={{ color: 'var(--text-primary)' }}>{currentClass?.name} ({currentClass?.school})</strong>
              </p>

              {/* Tải file mẫu */}
              <div style={{ 
                background: '#f8fafc', 
                border: '1px solid var(--border-color)', 
                borderRadius: 'var(--radius-md)', 
                padding: '0.75rem 1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1rem'
              }}>
                <div style={{ fontSize: '0.85rem' }}>
                  <strong>Tải file mẫu Excel chuẩn:</strong>
                  <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.75rem' }}>File Excel định dạng .xlsx có sẵn các cột tiêu chuẩn</p>
                </div>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                  onClick={() => downloadTemplateExcel(currentClass?.name, currentClass?.scoreColumns)}
                >
                  <FileDown size={14} />
                  <span>Tải Excel Mẫu</span>
                </button>
              </div>

              {/* Tùy chọn chế độ nhập */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                  Chế độ nhập:
                </label>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input 
                      type="radio" 
                      name="importMode" 
                      value="merge" 
                      checked={importMode === 'merge'} 
                      onChange={() => setImportMode('merge')} 
                    />
                    <span>Thêm mới / Cập nhật (giữ HS cũ)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input 
                      type="radio" 
                      name="importMode" 
                      value="replace" 
                      checked={importMode === 'replace'} 
                      onChange={() => setImportMode('replace')} 
                    />
                    <span>Thay thế toàn bộ danh sách lớp</span>
                  </label>
                </div>
              </div>

              {/* Vùng thả file */}
              <input 
                type="file" 
                ref={fileInputRef} 
                accept=".xlsx, .xls, .csv" 
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              
              <div 
                className={`upload-dropzone ${isDragging ? 'dragover' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <Upload size={40} color={isDragging ? 'var(--primary-hover)' : 'var(--primary-color)'} style={{ transform: isDragging ? 'scale(1.12)' : 'scale(1)', transition: 'transform 0.2s' }} />
                <div>
                  <strong>{isDragging ? 'Thả file Excel vào đây ngay!' : 'Kéo thả file Excel vào đây hoặc bấm để chọn file'}</strong>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                    Hỗ trợ định dạng <strong>.xlsx, .xls, .csv</strong> (tất cả phiên bản Excel)
                  </p>
                </div>
              </div>

              {importFile && (
                <div className="file-info-preview">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet size={20} color="#10b981" />
                    <div>
                      <strong style={{ fontSize: '0.85rem' }}>{importFile.name}</strong>
                      <p style={{ fontSize: '0.75rem', color: '#15803d', margin: 0 }}>
                        Đã đọc thành công {importPreview.length} học sinh
                      </p>
                    </div>
                  </div>
                  <CheckCircle2 size={20} color="#10b981" />
                </div>
              )}

              {importError && (
                <div style={{ 
                  marginTop: '0.75rem', 
                  padding: '0.75rem', 
                  background: '#fef2f2', 
                  border: '1px solid #fecaca', 
                  borderRadius: 'var(--radius-md)', 
                  color: '#b91c1c', 
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <AlertCircle size={16} />
                  <span>{importError}</span>
                </div>
              )}

              {importSuccess && (
                <div style={{ 
                  marginTop: '0.75rem', 
                  padding: '0.75rem', 
                  background: '#f0fdf4', 
                  border: '1px solid #bbf7d0', 
                  borderRadius: 'var(--radius-md)', 
                  color: '#15803d', 
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <CheckCircle2 size={16} />
                  <span>{importSuccess}</span>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setShowImportModal(false)}
              >
                Đóng
              </button>
              <button 
                type="button" 
                className="btn btn-primary"
                disabled={!importPreview.length}
                onClick={handleConfirmImport}
              >
                <Upload size={16} />
                <span>Xác nhận nhập ({importPreview.length} HS)</span>
              </button>
            </div>
      </AnimatedPopup>

      {/* Modal: Cấu Hình Cột Điểm */}
      <AnimatedPopup
        isOpen={showScoreConfigModal}
        onClose={() => setShowScoreConfigModal(false)}
        overlayStyle={{ zIndex: 1100 }}
        containerStyle={{ maxWidth: '500px' }}
      >
            <div className="modal-header">
              <h3>Cấu Hình Cột Điểm</h3>
              <button className="btn-icon" onClick={() => setShowScoreConfigModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' }}>
                Thay đổi này sẽ áp dụng cho lớp <strong>{currentClass?.name}</strong>. Các cột điểm sẽ đồng bộ khi xuất/nhập Excel.
              </p>
              
              {tempScoreColumns.map((col, index) => (
                <div key={col.id} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '0.25rem' }}>Tên Cột</label>
                    <input 
                      type="text" 
                      className="input" 
                      value={col.name} 
                      onChange={(e) => {
                         const newCols = [...tempScoreColumns];
                         newCols[index].name = e.target.value;
                         setTempScoreColumns(newCols);
                      }}
                    />
                  </div>
                  <div style={{ width: '80px' }}>
                    <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '0.25rem' }}>Hệ Số</label>
                    <input 
                      type="number" 
                      className="input" 
                      min="1" step="0.5"
                      value={col.weight} 
                      onChange={(e) => {
                         const newCols = [...tempScoreColumns];
                         newCols[index].weight = parseFloat(e.target.value) || 1;
                         setTempScoreColumns(newCols);
                      }}
                    />
                  </div>
                  <div style={{ marginTop: '1.25rem' }}>
                    <button 
                      className="btn-icon delete"
                      onClick={() => {
                        const newCols = tempScoreColumns.filter((_, i) => i !== index);
                        setTempScoreColumns(newCols);
                      }}
                      style={{ color: '#ef4444' }}
                      title="Xóa cột này"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
              
              <button 
                type="button"
                className="btn btn-secondary" 
                style={{ width: '100%', marginTop: '0.5rem', borderStyle: 'dashed' }}
                onClick={() => {
                  setTempScoreColumns([
                    ...tempScoreColumns, 
                    { id: `col_${Date.now()}`, name: 'Cột mới', weight: 1 }
                  ]);
                }}
              >
                <Plus size={16} /> Thêm Cột Điểm
              </button>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowScoreConfigModal(false)}>
                Hủy Bỏ
              </button>
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={() => {
                  setClasses(prev => prev.map(c => c.id === currentClass.id ? { ...c, scoreColumns: tempScoreColumns } : c));
                  setShowScoreConfigModal(false);
                }}
              >
                Lưu Cấu Hình
              </button>
            </div>
      </AnimatedPopup>

      {/* Modal: Điểm Danh */}
      <AnimatedPopup
        isOpen={Boolean(showAttendanceModal && isTeacher)}
        onClose={() => setShowAttendanceModal(false)}
        overlayStyle={{ zIndex: 1100 }}
        containerStyle={{ maxWidth: '600px', width: '95%' }}
      >
            <div className="modal-header">
              <h3>Điểm Danh Lớp {currentClass?.name}</h3>
              <button className="btn-icon" onClick={() => setShowAttendanceModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto', padding: '1rem' }}>
              <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <label style={{ fontWeight: 600, fontSize: '0.9rem' }}>Ngày điểm danh:</label>
                <input 
                  type="date" 
                  className="input" 
                  value={attendanceDate}
                  onChange={(e) => {
                    const newDate = e.target.value;
                    setAttendanceDate(newDate);
                    const existingRecord = currentClass?.attendance?.[newDate];
                    if (existingRecord) {
                      setAttendanceData(existingRecord);
                    } else {
                      const initialData = {};
                      currentClass?.students?.forEach(s => {
                        initialData[s.id] = 'present';
                      });
                      setAttendanceData(initialData);
                    }
                  }}
                  style={{ width: '150px' }}
                />
              </div>

              <div className="table-responsive" style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                <table className="students-table" style={{ width: '100%', borderCollapse: 'collapse', margin: 0 }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: '#f8fafc' }}>
                    <tr>
                      <th style={{ width: '50px', textAlign: 'center' }}>STT</th>
                      <th>Họ và Tên</th>
                      <th style={{ width: '90px', textAlign: 'center' }}>Có Mặt</th>
                      <th style={{ width: '90px', textAlign: 'center' }}>Có Phép</th>
                      <th style={{ width: '110px', textAlign: 'center' }}>Không Phép</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentClass?.students?.map((s, i) => (
                      <tr key={s.id}>
                        <td style={{ textAlign: 'center' }}>{i + 1}</td>
                        <td>
                          <strong style={{ fontSize: '0.9rem' }}>{s.name}</strong>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{s.id}</div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <input 
                            type="radio" 
                            name={`att_${s.id}`} 
                            checked={attendanceData[s.id] === 'present'}
                            onChange={() => setAttendanceData(prev => ({ ...prev, [s.id]: 'present' }))}
                            style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#22c55e' }}
                          />
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <input 
                            type="radio" 
                            name={`att_${s.id}`} 
                            checked={attendanceData[s.id] === 'excused'}
                            onChange={() => setAttendanceData(prev => ({ ...prev, [s.id]: 'excused' }))}
                            style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#f59e0b' }}
                          />
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <input 
                            type="radio" 
                            name={`att_${s.id}`} 
                            checked={attendanceData[s.id] === 'absent'}
                            onChange={() => setAttendanceData(prev => ({ ...prev, [s.id]: 'absent' }))}
                            style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#ef4444' }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowAttendanceModal(false)}>
                Hủy Bỏ
              </button>
              <button 
                type="button" 
                className="btn btn-primary"
                style={{ backgroundColor: '#22c55e', borderColor: '#16a34a' }}
                onClick={() => {
                  setClasses(prev => prev.map(c => {
                    if (c.id !== currentClass.id) return c;
                    const newAttendance = { ...(c.attendance || {}) };
                    newAttendance[attendanceDate] = attendanceData;
                    return { ...c, attendance: newAttendance };
                  }));
                  setShowAttendanceModal(false);
                }}
              >
                Lưu Điểm Danh
              </button>
            </div>
      </AnimatedPopup>

      {/* Modal Thêm / Chỉnh Sửa Lớp Học */}
      <AnimatedPopup
        isOpen={showAddClassModal}
        onClose={() => setShowAddClassModal(false)}
        containerStyle={{ maxWidth: '520px' }}
      >
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <School size={22} color="var(--primary-color)" />
                <h3>{editingClassId ? 'Chỉnh Sửa Thông Tin Lớp Học' : 'Thêm Lớp Học Mới'}</h3>
              </div>
              <button className="btn-icon" onClick={() => setShowAddClassModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveNewClass}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label>1. Tên Lớp Học * (VD: Lớp 10A1, Lớp 12T6, Lớp Luyện Đề...)</label>
                  <input
                    type="text"
                    className="input"
                    value={newClassForm.name}
                    onChange={(e) => setNewClassForm({ ...newClassForm, name: e.target.value })}
                    placeholder="Nhập tên lớp học..."
                    required
                    autoFocus
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>2. Đơn Vị / Trường Học *</label>
                    <select
                      className="input"
                      value={newClassForm.school}
                      onChange={(e) => setNewClassForm({ ...newClassForm, school: e.target.value })}
                    >
                      <option value="NP">Trung tâm NP (NP)</option>
                      <option value="THTH">TH Thực hành (THTH)</option>
                      <option value="OTHER">Trường / Đơn vị khác...</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>3. Khối Lớp *</label>
                    <select
                      className="input"
                      value={newClassForm.grade}
                      onChange={(e) => setNewClassForm({ ...newClassForm, grade: e.target.value })}
                    >
                      <option value="10">Khối 10</option>
                      <option value="11">Khối 11</option>
                      <option value="12">Khối 12</option>
                    </select>
                  </div>
                </div>

                {newClassForm.school === 'OTHER' && (
                  <div className="form-group">
                    <label>Nhập Tên Trường / Đơn Vị Mới *</label>
                    <input
                      type="text"
                      className="input"
                      value={newClassForm.customSchool}
                      onChange={(e) => setNewClassForm({ ...newClassForm, customSchool: e.target.value })}
                      placeholder="VD: Trường THPT Lê Hồng Phong..."
                      required
                    />
                  </div>
                )}

                <div className="form-group">
                  <label>4. Niên Khóa</label>
                  <input
                    type="text"
                    className="input"
                    value={newClassForm.academicYear}
                    onChange={(e) => setNewClassForm({ ...newClassForm, academicYear: e.target.value })}
                    placeholder="VD: 2025 - 2026"
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddClassModal(false)}>
                  Hủy Bỏ
                </button>
                <button type="submit" className="btn btn-primary flex items-center gap-1.5">
                  {editingClassId ? <CheckCircle2 size={16} /> : <Plus size={16} />}
                  <span>{editingClassId ? 'Lưu Thay Đổi' : 'Tạo Lớp Học'}</span>
                </button>
              </div>
            </form>
      </AnimatedPopup>

    </div>
  );
};

export default Classes;
