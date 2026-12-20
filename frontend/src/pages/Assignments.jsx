import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, LayoutGroup } from 'framer-motion';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import imageCompression from 'browser-image-compression';
import { 
  BookOpen, 
  Plus, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  Users, 
  ChevronDown, 
  ChevronUp, 
  Trash2, 
  Play, 
  Check, 
  BarChart2, 
  FileText, 
  Clock,
  School,
  X,
  Code2,
  UploadCloud,
  FileCheck,
  Eye,
  EyeOff,
  Edit,
  Paperclip
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useRole } from '../context/RoleContext';
import { getClasses, subscribeToClasses } from '../services/classService';
import { createFocusVisibilityHandler } from '../utils/syncThrottle';
import {
  getAssignments,
  saveAssignment,
  saveAssignmentSubmission,
  deleteAssignment,
  subscribeToAssignments,
} from '../services/assignmentService';
import { supabase } from '../lib/supabase';
import MathView from '../components/MathView';
import LatexCodeEditor from '../components/LatexCodeEditor';
import ExamAnswerKeyTable from '../components/ExamAnswerKeyTable';
import AnimatedPopup from '../components/AnimatedPopup';
import {
  parseLatexStringToQuestions,
  groupQuestionsBySection,
  LATEX_QUESTION_PLACEHOLDER,
} from '../utils/latexQuestionParser';
import {
  extractTikzBlocks,
  compileTikzBlocksToCdn,
  checkBackendHealth,
  warmUpCompilerBackend,
} from '../utils/tikzCacheUtils';
import './Assignments.css';

const getDownloadUrl = (url, fileName) => {
  if (!url) return url;
  try {
    const urlObj = new URL(url);
    urlObj.searchParams.set('download', fileName);
    return urlObj.toString();
  } catch {
    return url;
  }
};

const ASSIGNMENTS_STORAGE_KEY = 'edumanager_class_assignments_v3';

const renderTextWithLinks = (text) => {
  if (!text) return null;
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  return text.split(urlRegex).map((part, i) => {
    if (part.match(urlRegex)) {
      return (
        <a 
          key={i} 
          href={part} 
          target="_blank" 
          rel="noopener noreferrer" 
          style={{ color: '#2563eb', textDecoration: 'underline' }}
          onClick={(e) => e.stopPropagation()}
        >
          {part}
        </a>
      );
    }
    return part;
  });
};

const Assignments = () => {
  const location = useLocation();
  const { isTeacher, isStudent, currentStudentId } = useRole();

  const [classesList, setClassesList] = useState([]);
  const [activeClassId, setActiveClassId] = useState('np-10t8');
  const [isSavingAssignment, setIsSavingAssignment] = useState(false);
  const [tikzCompileStatus, setTikzCompileStatus] = useState('');
  const gradeTimersRef = useRef({});

  // Tự động chuyển lớp và cuộn đến bài tập khi click từ thông báo
  useEffect(() => {
    const targetAsgId = location.state?.targetAssignmentId;
    const targetClassId = location.state?.targetClassId;
    if (targetClassId) {
      setActiveClassId(targetClassId);
    }
    if (targetAsgId) {
      const timer = setTimeout(() => {
        const el = document.getElementById(`asg-${targetAsgId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('highlight-target-asg');
          setTimeout(() => el.classList.remove('highlight-target-asg'), 3500);
        }
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [location.state]);
  
  const [assignments, setAssignments] = useState(() => {
    try {
      const saved = localStorage.getItem(ASSIGNMENTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  // Tải & đồng bộ realtime danh sách bài tập từ Supabase
  useEffect(() => {
    let active = true;
    const syncAssignmentsFromCloud = async () => {
      try {
        const freshData = await getAssignments(true);
        if (active && Array.isArray(freshData)) {
          setAssignments(freshData);
        }
      } catch (err) {
        console.error('Background sync assignments error:', err);
      }
    };

    getAssignments(false).then(data => {
      if (active && Array.isArray(data) && data.length > 0) setAssignments(data);
    }).catch(err => console.error('Local assignments error:', err));

    syncAssignmentsFromCloud();

    const unsubAsg = subscribeToAssignments(syncAssignmentsFromCloud);
    const handleAsgUpdated = () => syncAssignmentsFromCloud();
    const handleVisible = createFocusVisibilityHandler(() => syncAssignmentsFromCloud(), 30000);

    window.addEventListener('assignments_updated', handleAsgUpdated);
    window.addEventListener('focus', handleVisible);
    document.addEventListener('visibilitychange', handleVisible);

    return () => {
      active = false;
      unsubAsg();
      window.removeEventListener('assignments_updated', handleAsgUpdated);
      window.removeEventListener('focus', handleVisible);
      document.removeEventListener('visibilitychange', handleVisible);
    };
  }, []);

  // Tải & đồng bộ danh sách lớp từ Supabase
  useEffect(() => {
    let active = true;
    const handleClasses = (cls) => {
      if (active && cls && cls.length > 0) {
        setClassesList(cls);
        if (isStudent) {
          const myCls = cls.find(c => (c.students || []).some(s => s.id === currentStudentId));
          if (myCls) setActiveClassId(myCls.id);
        } else {
          setActiveClassId(prev => (cls.some(c => c.id === prev) ? prev : cls[0].id));
        }
      }
    };
    const syncClasses = () => {
      getClasses(true).then(handleClasses).catch(err => console.error(err));
    };

    getClasses(false).then(handleClasses).catch(err => console.error(err));
    syncClasses();

    const unsubClasses = subscribeToClasses(syncClasses);
    window.addEventListener('classes_updated', syncClasses);
    return () => {
      active = false;
      unsubClasses();
      window.removeEventListener('classes_updated', syncClasses);
    };
  }, [isStudent, currentStudentId]);

  // Cache localStorage an toàn (bỏ qua lần mount đầu vừa đọc từ cache)
  const skipInitialAsgCacheRef = useRef(true);
  useEffect(() => {
    if (skipInitialAsgCacheRef.current) {
      skipInitialAsgCacheRef.current = false;
      return;
    }
    try {
      localStorage.setItem(ASSIGNMENTS_STORAGE_KEY, JSON.stringify(assignments));
    } catch {}
  }, [assignments]);

  // Modal nộp file của học sinh
  const [submittingFileAsg, setSubmittingFileAsg] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]); // [{ file, name, size }]
  const [isCompressing, setIsCompressing] = useState(false);

  // Kéo thả & Nạp file LaTeX
  const texFileInputRef = useRef(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const processUploadedTexFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = String(event.target.result || '').normalize('NFC');
      initialAsgSeedRef.current = content;
      setFormData(prev => ({ ...prev, latexCode: content }));
      alert(`Đã nạp thành công mã nguồn từ file "${file.name}"!`);
    };
    reader.readAsText(file);
  };

  const handleUploadTexFile = (e) => {
    const file = e.target.files?.[0];
    processUploadedTexFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processUploadedTexFile(file);
    }
  };

  // Form giao bài tập
  const [formData, setFormData] = useState({
    classId: 'np-10t8',
    type: 'online_latex', // 'online_latex' | 'file_upload'
    title: '',
    description: '',
    deadline: '',
    duration: 45,
    questionsCount: 20,
    latexCode: ''
  });
  const initialAsgSeedRef = useRef(null);
  const debouncedAsgLatex = useDebouncedValue(formData.latexCode, 260);
  const effectiveAsgLatex = initialAsgSeedRef.current !== null ? initialAsgSeedRef.current : debouncedAsgLatex;
  const parsedPreviewQuestions = useMemo(() => {
    if (formData.type !== 'online_latex') return [];
    return parseLatexStringToQuestions(effectiveAsgLatex, { defaultExplanation: '' });
  }, [formData.type, effectiveAsgLatex]);

  // Modal tạo / chỉnh sửa bài tập
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [mobileAsgPane, setMobileAsgPane] = useState('code');
  const [editingAssignmentId, setEditingAssignmentId] = useState(null);
  const [expandedProgressId, setExpandedProgressId] = useState(null);

  useEffect(() => {
    if (showCreateModal && formData.type === 'online_latex') {
      warmUpCompilerBackend();
    }
  }, [showCreateModal, formData.type]);

  const currentClass = classesList.find(c => c.id === activeClassId) || classesList[0];
  
  // Lọc nhiệm vụ: Nếu là học sinh chỉ thấy các bài tập ĐÃ CÔNG KHAI (isPublic !== false); Giáo viên thấy toàn bộ
  const currentClassAssignments = assignments.filter(asg => {
    if (asg.classId !== activeClassId) return false;
    if (isStudent && asg.isHidden) return false;
    return true;
  });
  
  const totalStudentsInClass = currentClass?.students?.length || 1;

  // Mở modal tạo bài tập mới
  const handleOpenCreateModal = () => {
    initialAsgSeedRef.current = '';
    setEditingAssignmentId(null);
    setFormData({
      classId: activeClassId,
      type: 'online_latex',
      title: '',
      description: '',
      deadline: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 16),
      duration: 45,
      questionsCount: 20,
      latexCode: ''
    });
    setShowCreateModal(true);
  };

  // Mở modal chỉnh sửa đề bài đã có
  const handleOpenEditAssignment = (asg) => {
    initialAsgSeedRef.current = asg.latexCode || '';
    setEditingAssignmentId(asg.id);
    setFormData({
      classId: asg.classId,
      type: asg.type || 'online_latex',
      title: asg.title,
      description: asg.description || '',
      deadline: asg.deadline || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 16),
      duration: asg.duration || 45,
      questionsCount: asg.questionsCount || 20,
      latexCode: asg.latexCode || ''
    });
    setShowCreateModal(true);
  };

  // Bật / Tắt trạng thái Ẩn / Hiện (Public / Hide) bài tập
  const handleToggleAssignmentVisibility = async (asgId) => {
    const target = assignments.find(a => a.id === asgId);
    if (!target) return;
    const updated = { ...target, isHidden: !target.isHidden };
    setAssignments(prev => prev.map(a => (a.id === asgId ? updated : a)));

    const res = await saveAssignment(updated);
    if (!res?.success) {
      setAssignments(prev => prev.map(a => (a.id === asgId ? target : a)));
      alert(`Không thể cập nhật trạng thái ẩn/hiện bài tập: ${res?.error || 'Vui lòng thử lại.'}`);
    } else if (res.assignment) {
      setAssignments(prev => prev.map(a => (a.id === asgId ? res.assignment : a)));
    }
  };

  // Lưu bài tập (Tạo mới hoặc Cập nhật)
  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    if (isSavingAssignment) return;
    if (!formData.title.trim()) return;

    const targetCls = classesList.find(c => c.id === formData.classId);
    const existingAsg = editingAssignmentId ? assignments.find(a => a.id === editingAssignmentId) : null;

    const payload = existingAsg
      ? {
          ...existingAsg,
          classId: formData.classId,
          className: targetCls?.name || existingAsg.className,
          school: targetCls?.school || existingAsg.school,
          type: formData.type,
          title: formData.title.trim(),
          description: formData.description.trim(),
          deadline: formData.deadline,
          duration: Number(formData.duration) || 45,
          questionsCount: Number(formData.questionsCount) || (formData.type === 'online_latex' ? 10 : 5),
          latexCode: formData.type === 'online_latex' ? formData.latexCode : '',
        }
      : {
          id: `asg-${Date.now()}`,
          classId: formData.classId,
          className: targetCls?.name || 'Lớp học',
          school: targetCls?.school || 'NP',
          type: formData.type,
          title: formData.title.trim(),
          description: formData.description.trim(),
          deadline: formData.deadline,
          duration: Number(formData.duration) || 45,
          questionsCount: Number(formData.questionsCount) || (formData.type === 'online_latex' ? 10 : 5),
          latexCode: formData.type === 'online_latex' ? formData.latexCode : '',
          createdAt: new Date().toISOString(),
          assignedAt: new Date().toISOString(),
          isHidden: false,
          submissions: {}
        };

    setIsSavingAssignment(true);
    setTikzCompileStatus('');
    try {
      if (payload.type === 'online_latex' && payload.latexCode) {
        const blocks = extractTikzBlocks(payload.latexCode);
        if (blocks.length > 0 && (await checkBackendHealth())) {
          setTikzCompileStatus(`Đang biên dịch hình TikZ (0/${blocks.length})...`);
          const tikzRes = await compileTikzBlocksToCdn(
            blocks,
            existingAsg?.cached_svgs || {},
            null,
            (done, total) => setTikzCompileStatus(`Đang biên dịch hình TikZ (${done}/${total})...`)
          );
          if (tikzRes.bucketMissing && Object.keys(tikzRes.fallbackCache || {}).length > 0) {
            payload.cached_svgs = { ...(existingAsg?.cached_svgs || {}), ...tikzRes.fallbackCache };
          }
        }
      }
      setTikzCompileStatus('Đang lưu bài tập...');

      const saveRes = await saveAssignment(payload);
      if (!saveRes?.success) {
        alert(`⚠️ Không thể lưu bài tập lên máy chủ: ${saveRes?.error || 'Lỗi kết nối'}.\nVui lòng thử lại!`);
        return;
      }

      const savedAsg = saveRes.assignment || payload;
      if (editingAssignmentId) {
        setAssignments(prev => prev.map(a => (a.id === editingAssignmentId ? savedAsg : a)));
      } else {
        setAssignments(prev => [savedAsg, ...prev.filter(a => a.id !== savedAsg.id)]);
      }

      setShowCreateModal(false);
      setEditingAssignmentId(null);
    } finally {
      setIsSavingAssignment(false);
      setTikzCompileStatus('');
    }
  };

  // Xóa bài tập
  const handleDeleteAssignment = async (asgId) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa nhiệm vụ bài tập này khỏi lớp?')) {
      try {
        const res = await deleteAssignment(asgId);
        if (!res?.success) {
          throw new Error(res?.error || 'Không thể xóa trên máy chủ');
        }
        setAssignments(prev => prev.filter(a => a.id !== asgId));
      } catch (err) {
        console.error('Lỗi khi xóa bài tập:', err);
        alert('Không thể xóa bài tập: ' + (err.message || 'Vui lòng thử lại.'));
      }
    }
  };

  // Học sinh nộp file PDF / Hình ảnh
  const handleStudentFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files || files.length === 0) return;
    
    setIsCompressing(true);
    const newFiles = [];
    
    const MAX_NON_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB limit for PDF/non-image uploads
    const skippedOversized = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      let finalFile = file;
      
      if (file.type.startsWith('image/')) {
        try {
          const options = {
            maxSizeMB: 0.2, // ~200KB
            maxWidthOrHeight: 1920,
            useWebWorker: true
          };
          finalFile = await imageCompression(file, options);
        } catch (error) {
          console.error('Lỗi khi nén ảnh:', error);
        }
      } else if (file.size > MAX_NON_IMAGE_FILE_SIZE_BYTES) {
        skippedOversized.push(`${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`);
        continue;
      }

      newFiles.push({
        file: finalFile,
        name: finalFile.name,
        size: (finalFile.size / (1024 * 1024)).toFixed(2) + ' MB'
      });
    }

    if (skippedOversized.length > 0) {
      alert(
        `Các file sau vượt quá giới hạn tối đa 5 MB và không được thêm:\n- ${skippedOversized.join('\n- ')}\nVui lòng nén nhỏ file hoặc chụp ảnh bài làm.`
      );
    }

    setUploadedFiles(prev => [...prev, ...newFiles]);
    setIsCompressing(false);
    
    // Clear input so same files can be selected again if needed
    e.target.value = null;
  };

  const handleConfirmSubmitFile = async () => {
    if (uploadedFiles.length === 0) {
      alert('Vui lòng chọn ít nhất một file PDF hoặc hình ảnh bài làm trước khi nộp!');
      return;
    }

    setIsCompressing(true);
    const uploadedUrls = [];

    try {
      for (const uf of uploadedFiles) {
        const fileExt = uf.name.split('.').pop();
        const uniqueName = `${currentStudentId}_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${submittingFileAsg.id}/${uniqueName}`;

        const { error } = await supabase.storage
          .from('assignments')
          .upload(filePath, uf.file);

        if (error) {
          throw error;
        }

        const { data: publicUrlData } = supabase.storage
          .from('assignments')
          .getPublicUrl(filePath, { download: uf.name });
        
        uploadedUrls.push({
          fileName: uf.name,
          fileSize: uf.size,
          fileUrl: publicUrlData.publicUrl
        });
      }
    } catch (err) {
      console.error('Lỗi upload file:', err);
      alert('Có lỗi xảy ra khi tải file lên máy chủ (Vui lòng kiểm tra lại cấu hình Supabase Storage Bucket).');
      setIsCompressing(false);
      return;
    }

    const existingSub = submittingFileAsg.submissions?.[currentStudentId];
    let existingFiles = existingSub?.files ? [...existingSub.files] : [];
    if (!existingFiles.length && existingSub?.fileName) {
      existingFiles.push({
        fileName: existingSub.fileName,
        fileSize: existingSub.fileSize || '',
        fileUrl: existingSub.fileUrl
      });
    }
    const mergedFiles = [...existingFiles, ...uploadedUrls];

    const newSubmission = {
      ...existingSub,
      submittedAt: new Date().toLocaleString('vi-VN'),
      score: existingSub?.score !== undefined ? existingSub.score : null,
      status: 'submitted',
      type: 'file',
      files: mergedFiles,
      fileName: mergedFiles[0]?.fileName,
      fileSize: mergedFiles[0]?.fileSize,
      fileUrl: mergedFiles[0]?.fileUrl
    };

    const saveRes = await saveAssignmentSubmission(
      submittingFileAsg.id,
      currentStudentId,
      newSubmission,
      submittingFileAsg
    );
    setIsCompressing(false);

    if (!saveRes?.success) {
      alert(`⚠️ Đã tải file lên nhưng lưu bài nộp thất bại: ${saveRes?.error || 'Lỗi kết nối'}. Vui lòng thử lại!`);
      return;
    }

    const updatedAsg = saveRes.assignment;
    setAssignments(prev => prev.map(a => (a.id === submittingFileAsg.id && updatedAsg ? updatedAsg : a)));
    alert(`🎉 Đã tải lên và nộp thành công ${uploadedUrls.length} file!`);
    setSubmittingFileAsg(null);
    setUploadedFiles([]);
  };

  const handleDeleteSubmittedFile = async (asgId, fileIndex) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa file này khỏi bài nộp?")) return;

    const targetAsg = assignments.find(a => a.id === asgId);
    const existingSub = targetAsg?.submissions?.[currentStudentId];
    if (!targetAsg || !existingSub) return;

    let existingFiles = existingSub.files ? [...existingSub.files] : [];
    if (!existingFiles.length && existingSub.fileName) {
      existingFiles.push({
        fileName: existingSub.fileName,
        fileSize: existingSub.fileSize || '',
        fileUrl: existingSub.fileUrl
      });
    }

    const newFiles = existingFiles.filter((_, i) => i !== fileIndex);
    const nextSubmission = newFiles.length === 0
      ? null
      : {
          ...existingSub,
          files: newFiles,
          fileName: newFiles[0]?.fileName,
          fileSize: newFiles[0]?.fileSize,
          fileUrl: newFiles[0]?.fileUrl
        };

    const res = await saveAssignmentSubmission(asgId, currentStudentId, nextSubmission, targetAsg);
    if (!res?.success) {
      alert(`Không thể xóa file khỏi bài nộp trên máy chủ: ${res?.error || 'Vui lòng thử lại.'}`);
      return;
    }

    if (res.assignment) {
      setAssignments(prev => prev.map(a => (a.id === asgId ? res.assignment : a)));
    }
    alert("Đã xóa file khỏi bài nộp thành công.");
  };

  const removeUploadedFile = (index) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Giáo viên chấm điểm (đồng bộ nguyên tử theo từng bài nộp của học sinh)
  const handleGradeSubmission = (asgId, studentId, newScore) => {
    const parsedScore = newScore === '' ? null : Number(newScore);
    const targetAsg = assignments.find(a => a.id === asgId);
    const prevSub = targetAsg?.submissions?.[studentId] || {};
    const updatedSub = { ...prevSub, score: parsedScore };

    setAssignments(prev => prev.map(a => {
      if (a.id !== asgId) return a;
      return {
        ...a,
        submissions: {
          ...a.submissions,
          [studentId]: updatedSub
        }
      };
    }));

    const key = `${asgId}::${studentId}`;
    if (gradeTimersRef.current[key]) clearTimeout(gradeTimersRef.current[key]);
    gradeTimersRef.current[key] = setTimeout(async () => {
      const res = await saveAssignmentSubmission(asgId, studentId, updatedSub, targetAsg);
      if (!res?.success) {
        console.error('Lỗi lưu điểm bài tập:', res?.error);
      } else if (res.assignment) {
        setAssignments(prev => prev.map(a => (a.id === asgId ? res.assignment : a)));
      }
    }, 500);
  };

  // Học sinh làm bài online trực tiếp
  const handleStudentDoOnline = async (asg) => {
    const onlineSub = {
      submittedAt: new Date().toLocaleString('vi-VN'),
      score: null,
      status: 'submitted',
      type: 'online'
    };

    const res = await saveAssignmentSubmission(asg.id, currentStudentId, onlineSub, asg);
    if (!res?.success) {
      alert(`Không thể lưu bài nộp lên máy chủ: ${res?.error || 'Vui lòng thử lại.'}`);
      return;
    }

    if (res.assignment) {
      setAssignments(prev => prev.map(a => (a.id === asg.id ? res.assignment : a)));
    }
    alert(`🎉 Bạn đã nộp bài tập trực tuyến thành công!`);
  };

  return (
    <div className="assignments-page">
      {/* Header */}
      <div className="assignments-header">
        <div className="assignments-title-area">
          <h1>
            <BookOpen className="text-primary" size={28} />
            BÀI TẬP
          </h1>

        </div>

        {isTeacher && (
          <button className="btn btn-primary" onClick={handleOpenCreateModal}>
            <Plus size={18} />
            <span>Giao Bài Tập</span>
          </button>
        )}
      </div>

      <div className="assignments-scroll-body">
      {/* Tabs chọn lớp cho Giáo viên */}
      {isTeacher && classesList.length > 0 && (
        <LayoutGroup id="assignments-class-tabs">
          <div className="class-selector-tabs">
            {classesList.map(cls => {
              const count = assignments.filter(a => a.classId === cls.id).length;
              const isActiveCls = activeClassId === cls.id;
              return (
                <button
                  key={cls.id}
                  className={`class-tab-item ${isActiveCls ? 'active' : ''}`}
                  onClick={() => setActiveClassId(cls.id)}
                >
                  {isActiveCls && (
                    <motion.span
                      layoutId="assignments-class-pill-bg"
                      className="class-tab-active-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.78 }}
                    />
                  )}
                  <School size={16} />
                  <span>{cls.name} ({cls.school})</span>
                  <span className="class-tab-badge">{count} bài</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      )}

      {/* Thống kê tiến độ */}
      <div className="assignment-stats-grid">
        <div className="asg-stat-card">
          <div className="asg-stat-icon" style={{ background: '#e0e7ff', color: '#4338ca' }}>
            <BookOpen size={22} />
          </div>
          <div>
            <h3 className="asg-stat-val">{currentClassAssignments.length}</h3>
            <p className="asg-stat-lbl">Nhiệm vụ đã giao ({currentClass?.name})</p>
          </div>
        </div>

        <div className="asg-stat-card">
          <div className="asg-stat-icon" style={{ background: '#ecfdf5', color: '#047857' }}>
            <Users size={22} />
          </div>
          <div>
            <h3 className="asg-stat-val">{totalStudentsInClass} học sinh</h3>
            <p className="asg-stat-lbl">Sĩ số lớp hiện tại</p>
          </div>
        </div>

        <div className="asg-stat-card">
          <div className="asg-stat-icon" style={{ background: '#fef3c7', color: '#b45309' }}>
            <BarChart2 size={22} />
          </div>
          <div>
            <h3 className="asg-stat-val">
              {currentClassAssignments.length > 0 && totalStudentsInClass > 0 ? (
                Math.round(
                  (currentClassAssignments.reduce((acc, a) => {
                    const classStudents = currentClass?.students || [];
                    const submitted = classStudents.filter(st => {
                      return !!(a.submissions?.[st.id] || 
                                a.submissions?.[st.id?.replace('10T8-', 'HS')] || 
                                a.submissions?.[st.id?.replace('HS', '10T8-')] ||
                                (st.id?.startsWith('HS') ? a.submissions?.[`10T8-${st.id.replace('HS', '')}`] : null));
                    }).length;
                    return acc + submitted;
                  }, 0) / (currentClassAssignments.length * totalStudentsInClass)) * 100
                ) + '%'
              ) : '0%'}
            </h3>
            <p className="asg-stat-lbl">Tỷ lệ nộp bài trung bình</p>
          </div>
        </div>
      </div>

      {/* Danh sách nhiệm vụ */}
      <div key={activeClassId} className="assignments-list tab-panel-smooth">
        {currentClassAssignments.length > 0 ? (
          currentClassAssignments.map((asg) => {
            const classStudents = currentClass?.students || [];
            // Đếm chính xác số học sinh trong lớp này đã có bài nộp
            const submittedStudents = classStudents.filter(st => {
              const sub = asg.submissions?.[st.id] || asg.submissions?.[st.id.replace('10T8-', 'HS')] || asg.submissions?.[st.id.replace('HS', '10T8-')];
              return !!sub;
            });
            const submittedCount = submittedStudents.length;
            const submitPercent = totalStudentsInClass > 0 ? Math.min(100, Math.round((submittedCount / totalStudentsInClass) * 100)) : 0;
            const isDrawerOpen = expandedProgressId === asg.id;

            const mySubmission = asg.submissions?.[currentStudentId] || asg.submissions?.[currentStudentId?.replace('10T8-', 'HS')] || asg.submissions?.[currentStudentId?.replace('HS', '10T8-')];
            const hasSubmitted = !!mySubmission;
            const isOnline = asg.type === 'online_latex';

            return (
              <div key={asg.id} id={`asg-${asg.id}`} className="assignment-item-card">
                <div className="assignment-top-row">
                  <div className="assignment-title-group">
                    <div className="assignment-type-icon" style={isOnline ? undefined : { background: 'rgba(245, 158, 11, 0.16)', color: 'var(--warning-color, #b45309)' }}>
                      {isOnline ? <Code2 size={20} /> : <UploadCloud size={20} />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2" style={{ marginBottom: '0.2rem' }}>

                        <h3 className="assignment-name" style={{ margin: 0 }}>{asg.title}</h3>
                      </div>
                      <div className="assignment-meta-tags">
                        <span>Lớp: <strong>{asg.className}</strong></span>
                        <span>•</span>
                        <span>Thời lượng: {asg.duration} phút</span>
                        <span className="flex items-center gap-1">
                          <Calendar size={13} />
                          Hạn nộp: <strong>{new Date(asg.deadline).toLocaleString('vi-VN')}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {isStudent && (
                    <div>
                      {hasSubmitted ? (
                        <span className="badge-tag active">
                          ✓ Đã nộp bài{mySubmission.score !== null ? ` (${mySubmission.score}/10đ)` : ''}
                        </span>
                      ) : (
                        <span className="badge-tag urgent" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} /> Chưa nộp bài
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {asg.description && (
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {renderTextWithLinks(asg.description)}
                  </p>
                )}

                {/* Khung xem trước đề LaTeX nếu là dạng trực tuyến */}
                {isOnline && asg.latexCode && (
                  <div style={{ background: 'var(--surface-raised, var(--bg-color))', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem' }}>
                    <div className="flex items-center gap-1 text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                      <FileText size={14} color="var(--primary-color)" />
                      Nội dung đề bài LaTeX hiển thị công thức:
                    </div>
                    <div style={{ fontSize: '1.05rem', lineHeight: 1.6 }}>
                      <MathView text={asg.latexCode} cachedSvgs={asg.cached_svgs || null} />
                    </div>
                  </div>
                )}

                {/* Báo cáo tiến độ (Giáo viên) / Trạng thái (Học sinh) */}
                {isTeacher ? (
                  <div className="assignment-progress-section">
                    <div className="progress-header-row">
                      <span>
                        Báo cáo tiến độ nộp bài: <strong>{submittedCount}/{totalStudentsInClass} học sinh</strong> ({submitPercent}%)
                      </span>

                    </div>

                    <div className="progress-track" style={{ height: '8px' }}>
                      <div 
                        className="progress-fill" 
                        style={{ 
                          width: `${submitPercent}%`, 
                          backgroundColor: submitPercent >= 80 ? '#10b981' : 'var(--primary-color)' 
                        }} 
                      />
                    </div>
                  </div>
                ) : (
                  <div className={`assignment-progress-section student-status ${hasSubmitted ? 'submitted' : 'pending'}`}>
                    {hasSubmitted ? (
                      <div className="flex flex-col gap-2" style={{ color: '#16a34a', fontSize: '0.9rem' }}>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 size={18} />
                          <span>Bạn đã nộp bài thành công.</span>
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#475569', marginLeft: '26px' }}>
                          <strong>Thời gian nộp:</strong> {mySubmission.submittedAt}
                        </div>
                        <div style={{ marginLeft: '26px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {mySubmission.files ? (
                            mySubmission.files.map((f, i) => (
                              <div key={i} className="flex items-center gap-2">
                                <div className="flex items-center gap-1">
                                  <FileCheck size={14} color="#0284c7" />
                                  {f.fileUrl ? (
                                    <a href={getDownloadUrl(f.fileUrl, f.fileName)} target="_blank" rel="noopener noreferrer" download={f.fileName} style={{ color: '#0284c7', textDecoration: 'underline', fontSize: '0.85rem' }}><strong>{f.fileName}</strong> ({f.fileSize})</a>
                                  ) : (
                                    <strong style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '0.85rem' }}>{f.fileName} (Bản cũ - Không xem được)</strong>
                                  )}
                                </div>
                                <button 
                                  onClick={() => handleDeleteSubmittedFile(asg.id, i)}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                  title="Xóa file này"
                                >
                                  <X size={14} color="#dc2626" />
                                </button>
                              </div>
                            ))
                          ) : (
                            mySubmission.fileName && (
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1">
                                  <FileCheck size={14} color="#0284c7" />
                                  {mySubmission.fileUrl ? (
                                    <a href={getDownloadUrl(mySubmission.fileUrl, mySubmission.fileName)} target="_blank" rel="noopener noreferrer" download={mySubmission.fileName} style={{ color: '#0284c7', textDecoration: 'underline', fontSize: '0.85rem' }}><strong>{mySubmission.fileName}</strong></a>
                                  ) : (
                                    <strong style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '0.85rem' }}>{mySubmission.fileName} (Bản cũ - Không xem được)</strong>
                                  )}
                                </div>
                                <button 
                                  onClick={() => handleDeleteSubmittedFile(asg.id, 0)}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                  title="Xóa file này"
                                >
                                  <X size={14} color="#dc2626" />
                                </button>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2" style={{ color: '#d97706', fontSize: '0.9rem' }}>
                        <AlertCircle size={18} />
                        <span>Bạn chưa nộp bài tập này. Hãy hoàn thành trước hạn nộp nhé!</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Hàng nút bấm hành động */}
                <div className="assignment-actions-row" style={{ justifyContent: 'flex-start', gap: '0.5rem' }}>
                  {isTeacher && (
                    <button 
                      className="btn btn-secondary"
                      style={{ padding: '0.35rem 0.5rem', fontSize: '0.8rem', width: '115px', justifyContent: 'center', whiteSpace: 'nowrap' }}
                      onClick={() => setExpandedProgressId(isDrawerOpen ? null : asg.id)}
                    >
                      <Users size={15} />
                      <span>{isDrawerOpen ? 'Thu gọn' : 'DS nộp'}</span>
                      {isDrawerOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  )}

                  <div className="flex items-center gap-1.5 flex-wrap" style={{ flex: 1, justifyContent: 'flex-end' }}>
                    {isStudent && (
                      isOnline ? (
                        <button 
                          className="btn btn-primary"
                          style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
                          onClick={() => handleStudentDoOnline(asg)}
                        >
                          <Play size={15} />
                          <span>{hasSubmitted ? 'Làm lại bài trực tuyến' : 'Làm bài trực tuyến'}</span>
                        </button>
                      ) : (
                        <button 
                          className="btn btn-primary"
                          style={{ padding: '0.45rem 1rem', fontSize: '0.85rem', backgroundColor: '#d97706', borderColor: '#d97706' }}
                          onClick={() => {
                            setSubmittingFileAsg(asg);
                            setUploadedFiles([]);
                          }}
                        >
                          <UploadCloud size={15} />
                          <span>{hasSubmitted ? 'Nộp thêm file' : 'Tải lên File PDF / Ảnh bài làm'}</span>
                        </button>
                      )
                    )}

                    {isTeacher && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* Nút bật/tắt Ẩn/Hiện (Public / Hide) */}
                        <button 
                          className="btn btn-secondary"
                          style={{ 
                            padding: '0.35rem 0.5rem', 
                            fontSize: '0.8rem',
                            backgroundColor: asg.isHidden ? '#fef2f2' : '#f0fdf4',
                            borderColor: asg.isHidden ? '#fecaca' : '#bbf7d0',
                            color: asg.isHidden ? '#dc2626' : '#15803d'
                          }}
                          onClick={() => handleToggleAssignmentVisibility(asg.id)}
                          title={asg.isHidden ? "Đang ẩn với học sinh - Nhấn để Hiện (Public)" : "Đang hiển thị cho học sinh - Nhấn để Ẩn (Hide)"}
                        >
                          {asg.isHidden ? (
                            <>
                              <EyeOff size={15} />
                              <span>Đang Ẩn</span>
                            </>
                          ) : (
                            <>
                              <Eye size={15} />
                              <span>Công khai</span>
                            </>
                          )}
                        </button>

                        {/* Nút Chỉnh sửa đề bài */}
                        <button 
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.5rem', fontSize: '0.8rem' }}
                          onClick={() => handleOpenEditAssignment(asg)}
                          title="Chỉnh sửa đề bài & thông tin nhiệm vụ"
                        >
                          <Edit size={15} />
                          <span>Sửa đề bài</span>
                        </button>

                        {/* Nút Xóa bài tập */}
                        <button 
                          className="btn-icon delete"
                          onClick={() => handleDeleteAssignment(asg.id)}
                          title="Xóa bài tập này khỏi lớp"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Chi tiết danh sách nộp bài từng học sinh */}
                {isTeacher && isDrawerOpen && (
                  <div className="submissions-drawer">
                    <div className="drawer-header">
                      <span>Chi tiết học sinh lớp {asg.className} ({isOnline ? 'Làm bài Trực tuyến' : 'Nộp File PDF/Ảnh'})</span>
                      <span className="text-xs text-gray-500">Đã nộp {submittedCount}/{totalStudentsInClass}</span>
                    </div>
                    <div className="table-responsive">
                      <table className="students-table" style={{ margin: 0 }}>
                      <thead>
                        <tr>
                          <th style={{ width: '50px' }}>STT</th>
                          <th style={{ width: '90px' }}>Mã HS</th>
                          <th>Họ và Tên</th>
                          <th style={{ width: '130px' }}>Trạng thái</th>
                          <th>Bài nộp</th>
                          <th style={{ width: '80px', textAlign: 'center' }}>Điểm</th>
                          <th>Thời gian nộp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(currentClass?.students || []).map((st, i) => {
                          const sub = asg.submissions?.[st.id] || 
                                      asg.submissions?.[st.id?.replace('10T8-', 'HS')] || 
                                      asg.submissions?.[st.id?.replace('HS', '10T8-')] ||
                                      (st.id?.startsWith('HS') ? asg.submissions?.[`10T8-${st.id.replace('HS', '')}`] : null);
                          const isDone = !!sub;

                          return (
                            <tr key={st.id || i}>
                              <td>{i + 1}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: 'var(--primary-color)' }}>
                                {st.id?.startsWith(`${currentClass?.id}_`) ? st.id.replace(`${currentClass?.id}_`, '') : st.id}
                              </td>
                              <td style={{ fontWeight: 600 }}>{st.name}</td>
                              <td>
                                {isDone ? (
                                  <span className="status-chip submitted">
                                    <CheckCircle2 size={13} /> Đã nộp
                                  </span>
                                ) : (
                                  <span className="status-chip pending">
                                    <AlertCircle size={13} /> Chưa nộp
                                  </span>
                                )}
                              </td>
                              <td>
                                {isDone ? (
                                  sub.type === 'file' ? (
                                    <div className="flex flex-col gap-1 text-xs font-semibold">
                                      {sub.files ? (
                                        sub.files.map((f, i) => (
                                          <div key={i} className="flex items-center gap-1">
                                            <Paperclip size={13} color="var(--primary-color)" />
                                            {f.fileUrl ? (
                                              <a href={getDownloadUrl(f.fileUrl, f.fileName)} target="_blank" rel="noopener noreferrer" download={f.fileName} style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>
                                                {f.fileName} ({f.fileSize})
                                              </a>
                                            ) : (
                                              <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                                {f.fileName} (Bản cũ - Không xem được)
                                              </span>
                                            )}
                                          </div>
                                        ))
                                      ) : (
                                        <div className="flex items-center gap-1">
                                          <Paperclip size={13} color="var(--primary-color)" />
                                          {sub.fileUrl ? (
                                            <a href={getDownloadUrl(sub.fileUrl, sub.fileName)} target="_blank" rel="noopener noreferrer" download={sub.fileName} style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>
                                              {sub.fileName} ({sub.fileSize})
                                            </a>
                                          ) : (
                                            <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                              {sub.fileName} (Bản cũ - Không xem được)
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-600">Trắc nghiệm Online</span>
                                  )
                                ) : '—'}
                              </td>
                              <td style={{ textAlign: 'center', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                                {isDone ? (
                                  sub.type === 'file' ? (
                                    <input 
                                      type="number" 
                                      min="0" max="10" step="0.1"
                                      className="score-input"
                                      style={{ width: '60px', padding: '2px 4px', textAlign: 'center', border: '1px solid var(--border-color)', borderRadius: '4px', background: 'var(--surface-color)', color: 'var(--text-primary)' }}
                                      value={sub.score === null ? '' : sub.score}
                                      onChange={(e) => handleGradeSubmission(asg.id, st.id, e.target.value)}
                                      placeholder="—"
                                      title="Nhập điểm cho học sinh"
                                    />
                                  ) : (
                                    <span style={{ color: sub.score >= 8 ? '#15803d' : (sub.score !== null ? '#b45309' : '#64748b') }}>
                                      {sub.score !== null ? sub.score : 'Chờ chấm'}
                                    </span>
                                  )
                                ) : '—'}
                              </td>
                              <td style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                {isDone ? sub.submittedAt : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="card empty-state" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
            <BookOpen size={40} color="#94a3b8" />
            <h3 style={{ marginTop: '0.75rem' }}>Chưa có nhiệm vụ bài tập nào cho {currentClass?.name}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              {isTeacher ? 'Hãy nhấn nút "Giao Bài Tập" ở góc phải để tạo bài tập cho lớp này.' : 'Lớp của bạn hiện chưa có bài tập mới nào được giao.'}
            </p>
          </div>
        )}
      </div>
      </div>

      {/* Modal 1: Giáo viên Giao Bài Tập Mới (Chia 2 hình thức: Làm trực tuyến LaTeX kèm Live Preview / Nộp file PDF, Ảnh) */}
      <AnimatedPopup
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        overlayClassName="modal-overlay latex-fullscreen-overlay"
        containerClassName="modal-content latex-fullscreen-modal asg-fullscreen-latex"
        fullscreen
      >
            <div className="modal-header">
              <h3>{editingAssignmentId ? 'Chỉnh Sửa Đề Bài & Nhiệm Vụ' : 'Giao Nhiệm Vụ Bài Tập Cho Lớp'}</h3>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveAssignment} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              {(() => {
                const isLatexMode = formData.type === 'online_latex';
                const metadataFields = (
                  <div className={isLatexMode ? 'asg-meta-bar-row' : 'asg-editor-column'}>
                    <div className="form-group">
                      <label>Chọn Lớp Học Được Giao *</label>
                      <select
                        className="input"
                        value={formData.classId}
                        onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                      >
                        {classesList.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.name} - {c.schoolFullName} ({c.students?.length || 0} HS)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Tiêu Đề Bài Tập / Nhiệm Vụ *</label>
                      <input
                        type="text"
                        className="input"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="VD: Bài tập Chuyên đề Vectơ & Tọa độ Oxy tuần 24"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Mô Tả & Hướng Dẫn Làm Bài</label>
                      {isLatexMode ? (
                        <input
                          type="text"
                          className="input"
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          placeholder="VD: Hoàn thành trước buổi học..."
                        />
                      ) : (
                        <textarea
                          className="input"
                          rows={2}
                          value={formData.description}
                          onInput={(e) => {
                            e.target.style.height = 'auto';
                            e.target.style.height = `${Math.max(60, e.target.scrollHeight)}px`;
                          }}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          placeholder="VD: Yêu cầu các em hoàn thành các bài tập trước buổi học tối Thứ 5..."
                        />
                      )}
                    </div>

                    {isLatexMode ? (
                      <>
                        <div className="form-group">
                          <label>Hạn Chót Nộp Bài *</label>
                          <input
                            type="datetime-local"
                            className="input"
                            value={formData.deadline}
                            onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>Phút</label>
                          <input
                            type="number"
                            min="5"
                            max="180"
                            className="input"
                            value={formData.duration}
                            onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="form-row">
                        <div className="form-group">
                          <label>Hạn Chót Nộp Bài *</label>
                          <input
                            type="datetime-local"
                            className="input"
                            value={formData.deadline}
                            onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Thời Lượng (Phút)</label>
                          <input
                            type="number"
                            min="5"
                            max="180"
                            className="input"
                            value={formData.duration}
                            onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );

                return (
                  <div className={`modal-body asg-modal-body-fs ${!isLatexMode ? 'is-file-mode' : ''}`}>
                    <div className="asg-top-meta-strip">
                      <div className="asg-type-tabs">
                        <div
                          className={`asg-type-btn ${formData.type === 'online_latex' ? 'active' : ''}`}
                          onClick={() => setFormData({ ...formData, type: 'online_latex' })}
                        >
                          <div className="asg-type-title">
                            <Code2 size={18} color="var(--primary-color)" />
                            <span>1. Làm trực tiếp trên Web</span>
                          </div>
                        </div>

                        <div
                          className={`asg-type-btn ${formData.type === 'file_upload' ? 'active' : ''}`}
                          onClick={() => setFormData({ ...formData, type: 'file_upload' })}
                        >
                          <div className="asg-type-title">
                            <UploadCloud size={18} color="#d97706" />
                            <span>2. Nộp File PDF / Hình ảnh</span>
                          </div>
                        </div>
                      </div>

                      {isLatexMode && metadataFields}
                    </div>

                    {/* Bố cục 2 Cột toàn màn hình khi chọn dạng Làm trực tiếp LaTeX; giữ nguyên độ rộng toàn khung khi chọn Nộp file */}
                    {isLatexMode && (
                      <LayoutGroup id="asg-mobile-ed-switch">
                        <div className="mobile-editor-switcher">
                          <button
                            type="button"
                            className={`m-ed-switch-btn ${mobileAsgPane === 'code' ? 'active' : ''}`}
                            onClick={() => setMobileAsgPane('code')}
                          >
                            {mobileAsgPane === 'code' && (
                              <motion.span
                                layoutId="asg-mobile-ed-pill"
                                className="m-ed-active-pill"
                                transition={{ type: 'spring', stiffness: 450, damping: 34, mass: 0.78 }}
                              />
                            )}
                            <span className="m-ed-switch-label">Mã nguồn LaTeX</span>
                          </button>
                          <button
                            type="button"
                            className={`m-ed-switch-btn ${mobileAsgPane === 'preview' ? 'active' : ''}`}
                            onClick={() => setMobileAsgPane('preview')}
                          >
                            {mobileAsgPane === 'preview' && (
                              <motion.span
                                layoutId="asg-mobile-ed-pill"
                                className="m-ed-active-pill"
                                transition={{ type: 'spring', stiffness: 450, damping: 34, mass: 0.78 }}
                              />
                            )}
                            <span className="m-ed-switch-label">Kết quả ({parsedPreviewQuestions.length} câu)</span>
                          </button>
                        </div>
                      </LayoutGroup>
                    )}
                    <div className={isLatexMode ? `asg-split-layout mobile-show-${mobileAsgPane}` : 'asg-file-mode-wrap'} style={isLatexMode ? undefined : { display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1, minHeight: 0 }}>
                      {/* Cột Trái: Mã nguồn LaTeX (hoặc form upload file) */}
                      <div className={isLatexMode ? 'asg-editor-column' : ''} style={isLatexMode ? undefined : { display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1 }}>
                        {!isLatexMode && metadataFields}

                        {isLatexMode ? (
                          <div className="form-group" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, margin: 0 }}>
                            <div className="flex items-center justify-between" style={{ marginBottom: '0.35rem', flexShrink: 0 }}>
                              <label style={{ margin: 0 }}>Mã Nguồn Đề Bài (LaTeX):</label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="file"
                                  ref={texFileInputRef}
                                  accept=".tex,.txt"
                                  style={{ display: 'none' }}
                                  onChange={handleUploadTexFile}
                                />
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{ padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
                                  onClick={() => texFileInputRef.current?.click()}
                                >
                                  <Paperclip size={13} /> Tải file .tex
                                </button>
                              </div>
                            </div>

                            <div
                              className={`latex-dropzone-container ${isDraggingFile ? 'is-dragging' : ''}`}
                              onDragOver={handleDragOver}
                              onDragLeave={handleDragLeave}
                              onDrop={handleDrop}
                              style={{ position: 'relative', flex: 1, minHeight: '240px', height: '100%' }}
                            >
                              {isDraggingFile && (
                                <div className="drag-overlay-indicator" style={{
                                  position: 'absolute',
                                  inset: 0,
                                  background: 'var(--btn-primary-bg, var(--primary-color))',
                                  opacity: 0.94,
                                  borderRadius: 'var(--radius-md)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: 'var(--btn-primary-text, #ffffff)',
                                  zIndex: 10,
                                  pointerEvents: 'none'
                                }}>
                                  <UploadCloud size={36} />
                                  <strong style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>Thả file .tex hoặc .txt vào đây</strong>
                                  <span style={{ fontSize: '0.75rem', opacity: 0.85 }}>Tự động nạp mã nguồn đề bài</span>
                                </div>
                              )}

                              <LatexCodeEditor
                                contextMode="exam"
                                value={formData.latexCode}
                                onChange={(e) => {
                                  initialAsgSeedRef.current = null;
                                  const val = e.target.value.normalize('NFC');
                                  setFormData((prev) => ({ ...prev, latexCode: val }));
                                }}
                                placeholder={LATEX_QUESTION_PLACEHOLDER}
                                minHeight="240px"
                                style={{ flex: 1, height: '100%' }}
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="form-group" style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: '220px' }}>
                            <label>File Đề Bài Đính Kèm Của Giáo Viên (Nếu có):</label>
                            <div className="file-drop-zone" style={{ flex: 1, justifyContent: 'center' }}>
                              <UploadCloud size={34} color="#64748b" />
                              <span style={{ fontSize: '0.9rem', color: '#475569' }}>
                                Kéo thả file PDF / Word đề bài hoặc click để chọn tệp
                              </span>
                              <input type="file" style={{ display: 'none' }} id="teacher-asg-file" />
                              <label htmlFor="teacher-asg-file" className="btn btn-secondary" style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                                Chọn file đề bài
                              </label>
                            </div>
                          </div>
                        )}
                      </div>

                  {/* Cột Phải: XEM TRƯỚC BIÊN DỊCH LATEX (LIVE PREVIEW GIỐNG TAB THI THỬ) */}
                  {formData.type === 'online_latex' && (() => {
                    const parsedQuestions = parsedPreviewQuestions;
                    return (
                      <div className="asg-preview-column">
                        <div className="asg-preview-header">
                          <span className="flex items-center gap-1">
                            <Eye size={15} color="var(--primary-color)" />
                            Kết quả biên dịch hiển thị
                          </span>
                          <span className="parsed-count-pill" style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669', background: 'rgba(16,185,129,0.12)', padding: '2px 8px', borderRadius: '9999px' }}>
                            {parsedQuestions.length} câu hỏi
                          </span>
                        </div>

                        <div className="asg-preview-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                          {parsedQuestions.length === 0 ? (
                            <div style={{ textAlign: 'center', color: '#94a3b8', padding: '3rem 1rem' }}>
                              <FileText size={36} style={{ margin: '0 auto 0.5rem', opacity: 0.5 }} />
                              <p style={{ margin: 0, fontWeight: 600, fontSize: '0.875rem' }}>Chưa có câu hỏi nào được biên dịch.</p>
                              <span style={{ fontSize: '0.775rem' }}>Nhập mã LaTeX hoặc kéo thả file <code>.tex</code> ở cột bên trái để xem kết quả.</span>
                            </div>
                          ) : (
                            groupQuestionsBySection(parsedQuestions).map((section) => (
                              <React.Fragment key={`asg-sec-${section.partIndex}`}>
                                <div className="exam-section-banner">
                                  <h3 className="exam-section-banner-title">{section.title}</h3>
                                  <span className="exam-section-banner-count">{section.items.length} câu</span>
                                </div>
                                {section.items.map(({ question: q, globalIndex: qIdx, localNumber }) => (
                                  <React.Fragment key={q.id || qIdx}>
                                    {q.clusterContext && (
                                      <div className="cluster-context-box" style={{ marginBottom: '1rem', padding: '1.25rem', background: '#f8fafc', borderLeft: '4px solid #3b82f6', borderRadius: '6px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                                        <p style={{ fontWeight: 700, marginBottom: '0.75rem', color: '#1e293b', fontSize: '1.05rem' }}>
                                          Dựa vào thông tin dưới đây để trả lời các câu từ {localNumber} đến {localNumber + q.clusterLength - 1}.
                                        </p>
                                        <div style={{ fontSize: '1.05rem', color: '#334155', lineHeight: 1.6 }}>
                                          <MathView text={q.clusterContext} />
                                        </div>
                                      </div>
                                    )}
                                  <div className="asg-preview-question-card">
                                    <div className="asg-q-header">
                                      <span style={{ background: '#e0e7ff', color: '#4338ca', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem' }}>
                                        Câu {localNumber}
                                      </span>
                                  {q.questionType === 'multiple_choice' && q.correctAnswer && (
                                    <span style={{ color: '#059669', fontSize: '0.75rem', fontWeight: 700 }}>
                                      Đáp án đúng: <strong>{q.correctAnswer}</strong>
                                    </span>
                                  )}
                                  {q.questionType === 'short_answer' && (
                                    <span style={{ color: '#059669', fontSize: '0.75rem', fontWeight: 700 }}>
                                      Đáp án: <strong>{q.correctAnswer}</strong>
                                    </span>
                                  )}
                                </div>

                                <div style={{ fontSize: '1.06rem', lineHeight: 1.65, marginBottom: '0.75rem' }}>
                                  <MathView text={q.content} />
                                </div>

                                {/* Lựa chọn phương án (Trắc nghiệm 4 lựa chọn / Đúng-Sai) */}
                                {q.options && q.options.length > 0 && (
                                  <div className="asg-options-preview">
                                    {q.options.map(opt => {
                                      const isCorrect = q.questionType === 'true_false'
                                        ? opt.isCorrectTrue
                                        : opt.key === q.correctAnswer;
                                      return (
                                        <div 
                                          key={opt.key} 
                                          className={`asg-opt-pill ${isCorrect ? 'correct' : ''}`}
                                          style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem' }}
                                        >
                                          <strong>{opt.key})</strong>
                                          <div>
                                            <MathView text={opt.text} />
                                          </div>
                                          {q.questionType === 'true_false' && (
                                            <span style={{ marginLeft: 'auto', fontSize: '0.7rem', fontWeight: 700, color: opt.isCorrectTrue ? '#059669' : '#dc2626' }}>
                                              {opt.isCorrectTrue ? '✓ ĐÚNG' : '✗ SAI'}
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Lời giải chi tiết */}
                                {q.explanation && (
                                  <div style={{ marginTop: '0.75rem', background: 'var(--surface-raised, var(--bg-color))', borderLeft: '3px solid var(--primary-color)', padding: '0.6rem 0.85rem', borderRadius: '0 4px 4px 0', fontSize: '1.02rem', lineHeight: 1.6 }}>
                                    <strong style={{ color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '0.25rem', fontSize: '0.88rem' }}>
                                      <FileText size={13} /> Lời giải chi tiết:
                                    </strong>
                                    <MathView text={q.explanation} />
                                  </div>
                                )}
                              </div>
                              </React.Fragment>
                                ))}
                              </React.Fragment>
                            ))
                          )}

                          {parsedQuestions.length > 0 && (
                            <ExamAnswerKeyTable questions={parsedQuestions} />
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
                  </div>
                );
              })()}

              <div className="modal-footer" style={{ borderTop: '1px solid var(--border-color)', padding: '0.65rem 1.25rem', flexShrink: 0 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)} disabled={isSavingAssignment}>
                  Hủy Bỏ
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSavingAssignment}>
                  {isSavingAssignment ? (
                    tikzCompileStatus || 'Đang lưu...'
                  ) : editingAssignmentId ? (
                    <>
                      <Check size={16} /> Lưu Thay Đổi Đề Bài
                    </>
                  ) : (
                    <>
                      <Plus size={16} /> Giao Bài Cho Lớp
                    </>
                  )}
                </button>
              </div>
            </form>
      </AnimatedPopup>

      {/* Modal 2: Học sinh Nộp File PDF / Hình ảnh */}
      <AnimatedPopup
        isOpen={Boolean(submittingFileAsg)}
        onClose={() => setSubmittingFileAsg(null)}
        containerStyle={{ maxWidth: '520px' }}
      >
        {submittingFileAsg && (
          <>
            <div className="modal-header">
              <h3>Nộp File Bài Làm: {submittingFileAsg.title}</h3>
              <button className="btn-icon" onClick={() => setSubmittingFileAsg(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 1rem 0' }}>
                Vui lòng tải lên file bài làm dạng <strong>PDF</strong> hoặc hình ảnh chụp bài vở (<strong>PNG, JPG</strong>).
              </p>

              <div className="file-drop-zone" onClick={() => document.getElementById('student-file-input').click()}>
                <UploadCloud size={36} color="var(--primary-color)" />
                <div>
                  <strong style={{ fontSize: '0.9rem', color: '#1e293b' }}>Nhấn để chọn file hoặc kéo thả vào đây</strong>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                    Hỗ trợ chọn nhiều file: .PDF, .PNG, .JPG, .JPEG
                  </div>
                </div>
                <input 
                  id="student-file-input"
                  type="file" 
                  accept=".pdf,image/*" 
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleStudentFileUpload}
                />
              </div>

              {isCompressing && (
                <div style={{ textAlign: 'center', marginTop: '10px', color: 'var(--primary-color)' }}>
                  <small>Đang nén ảnh...</small>
                </div>
              )}
              {!isCompressing && uploadedFiles.length > 0 && (
                <div style={{ marginTop: '15px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-color)' }}>
                    Các file đã chọn ({uploadedFiles.length}):
                  </div>
                  {uploadedFiles.map((uf, idx) => (
                    <div key={idx} className="file-chip" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <FileCheck size={16} />
                        <span>{uf.name} ({uf.size})</span>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => removeUploadedFile(idx)} 
                        className="btn-icon" 
                        style={{ padding: '4px' }}
                        title="Xóa file này"
                      >
                        <X size={14} color="#dc2626" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setSubmittingFileAsg(null)} disabled={isCompressing}>
                Hủy Bỏ
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmSubmitFile} disabled={isCompressing}>
                {isCompressing ? 'Đang tải lên...' : <><Check size={16} /> Xác Nhận Nộp Bài</>}
              </button>
            </div>
          </>
        )}
      </AnimatedPopup>
    </div>
  );
};

export default Assignments;
