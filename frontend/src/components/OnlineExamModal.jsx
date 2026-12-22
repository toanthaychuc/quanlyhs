import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, QrCode, Link2, Copy, Check, 
  Settings, Users, Clock, ShieldAlert, FileCode2, Trash2, 
  ExternalLink, CheckCircle, RefreshCw, FileSpreadsheet, Eye, AlertTriangle
} from 'lucide-react';
import * as XLSX from 'xlsx';
import './OnlineExamModal.css';
import { POPUP_OVERLAY_MOTION, POPUP_CARD_MOTION } from './AnimatedPopup';
import { generateQRCodeSVG } from '../utils/qrCodeUtils';
import { 
  createExamRoom, getActiveRoomsByExamId, closeExamRoom, 
  getExamRoomSubmissions, getExamRoomViolations, subscribeToRoomRealtime
} from '../services/examService';
import { 
  extractExamTikzBlocks, buildExamTikzToCdn, checkBackendHealth, getTikzHash
} from '../utils/tikzCacheUtils';
import { refreshCdnTikzManifest } from '../services/tikzAssetService';
import { getClasses, getDisplayStudentCode } from '../services/classService';

const formatRoomStudentCode = (entry) => {
  if (!entry) return '-';
  if (entry.studentCode) return entry.studentCode;
  const rawId = entry.studentId || '';
  if (rawId) {
    const cleaned = getDisplayStudentCode({ id: rawId });
    if (cleaned) return cleaned;
  }
  return entry.studentPhone || '-';
};

export default function OnlineExamModal({ isOpen, onClose, exam, initialRoom = null, onRoomUpdated, onReviewSubmission }) {
  const [activeRoom, setActiveRoom] = useState(initialRoom || null);
  const [copied, setCopied] = useState(false);

  // Form State
  const [roomTitle, setRoomTitle] = useState(`${exam?.title || 'Đề kiểm tra'} - Thi trực tuyến`);
  const [duration, setDuration] = useState(exam?.duration || 45);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleAnswers, setShuffleAnswers] = useState(true);
  const [maxViolations, setMaxViolations] = useState(1); // 1 lần cảnh báo, lần 2 nộp
  const [forceFullscreen, setForceFullscreen] = useState(true);
  const [classesList, setClassesList] = useState([]);
  const [targetClassIds, setTargetClassIds] = useState([]); // [] = Tất cả các lớp

  // TikZ Pre-rendering & Creating State
  const [isCompilingTikz, setIsCompilingTikz] = useState(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [compileProgress, setCompileProgress] = useState({ done: 0, total: 0 });
  const [tikzBlocksCount, setTikzBlocksCount] = useState(0);

  // Submissions & realtime violations list for active room
  const [submissions, setSubmissions] = useState([]);
  const [violations, setViolations] = useState([]);
  const [rightPanelTab, setRightPanelTab] = useState('submissions');
  const [liveAlert, setLiveAlert] = useState(null);

  const playLiveAlertBeep = (isViolation = false) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isViolation ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isViolation ? 780 : 620, ctx.currentTime);
      if (isViolation) {
        osc.frequency.setValueAtTime(560, ctx.currentTime + 0.12);
      }
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.26);
    } catch {}
  };

  // Đồng bộ form & phòng thi khi mở modal hoặc đổi đề
  useEffect(() => {
    if (!isOpen || !exam) return;

    setRoomTitle(`${exam.title || 'Đề kiểm tra'} - Thi trực tuyến`);
    setDuration(exam.duration || 45);
    setTargetClassIds([]);
    setCopied(false);
    setLiveAlert(null);
    setRightPanelTab('submissions');

    let isMounted = true;
    getClasses(false).then(cls => {
      if (isMounted && Array.isArray(cls)) setClassesList(cls);
    }).catch(() => {});
    getClasses(true).then(cls => {
      if (isMounted && Array.isArray(cls)) setClassesList(cls);
    }).catch(() => {});
    const blocks = extractExamTikzBlocks(exam);
    setTikzBlocksCount(blocks.length);

    async function loadRoomData(roomObj) {
      try {
        const [subs, viols] = await Promise.all([
          getExamRoomSubmissions(roomObj.id),
          getExamRoomViolations(roomObj.id),
        ]);
        if (isMounted) {
          setSubmissions(Array.isArray(subs) ? subs : []);
          setViolations(Array.isArray(viols) ? viols : []);
        }
      } catch {}
    }

    async function loadRoom() {
      if (initialRoom && initialRoom.status === 'active') {
        setActiveRoom(initialRoom);
        await loadRoomData(initialRoom);
        return;
      }

      setActiveRoom(null);
      setSubmissions([]);
      setViolations([]);
      try {
        const rooms = await getActiveRoomsByExamId(exam.id);
        if (isMounted && rooms && rooms.length > 0) {
          setActiveRoom(rooms[0]);
          await loadRoomData(rooms[0]);
        }
      } catch (err) {
        console.error('Lỗi khi tải phòng thi:', err);
      }
    }

    loadRoom();
    return () => { isMounted = false; };
  }, [isOpen, exam?.id, initialRoom]);

  // Theo dõi bài nộp & cảnh báo vi phạm theo thời gian thực tức thì (Broadcast + Postgres Changes)
  useEffect(() => {
    if (!isOpen || !activeRoom?.id) return;
    const roomId = activeRoom.id;
    let isMounted = true;

    const refreshAll = async () => {
      try {
        const [subs, viols] = await Promise.all([
          getExamRoomSubmissions(roomId),
          getExamRoomViolations(roomId),
        ]);
        if (isMounted) {
          if (Array.isArray(subs)) setSubmissions(subs);
          if (Array.isArray(viols)) setViolations(viols);
        }
      } catch {}
    };

    const unsubRealtime = subscribeToRoomRealtime(roomId, {
      onSubmitted: (payload, source) => {
        if (!isMounted) return;
        if (source === 'broadcast' && payload?.id) {
          setSubmissions((prev) => {
            const next = [payload, ...prev.filter((s) => s.id !== payload.id)];
            return next.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
          });
          setLiveAlert({
            type: payload.isViolationSubmit ? 'violation' : 'submitted',
            text: payload.isViolationSubmit
              ? `🚨 ${payload.studentName || 'Học sinh'}${payload.studentClass ? ` (${payload.studentClass})` : ''} bị TỰ ĐỘNG THU BÀI do vi phạm quy chế!`
              : `✅ ${payload.studentName || 'Học sinh'}${payload.studentClass ? ` (${payload.studentClass})` : ''} vừa nộp bài — ${payload.score} điểm.`,
            ts: Date.now(),
          });
          playLiveAlertBeep(Boolean(payload.isViolationSubmit));
        } else {
          refreshAll();
        }
      },
      onViolation: (payload, source) => {
        if (!isMounted) return;
        if (source === 'broadcast' && payload?.id) {
          setViolations((prev) => {
            const next = [payload, ...prev.filter((v) => v.id !== payload.id)];
            return next.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
          });
          setLiveAlert({
            type: 'violation',
            text: payload.isFinalSubmit
              ? `🚨 ${payload.studentName}${payload.studentClass ? ` (${payload.studentClass})` : ''} vi phạm quá giới hạn (${payload.reason}) — ĐÃ TỰ ĐỘNG THU BÀI!`
              : `⚠️ Vi phạm tức thì: ${payload.studentName}${payload.studentClass ? ` (${payload.studentClass})` : ''} — ${payload.reason} (Lần ${payload.violationsCount})`,
            ts: Date.now(),
          });
          playLiveAlertBeep(true);
        } else {
          refreshAll();
        }
      },
      onRoomStatus: (payload) => {
        if (!isMounted) return;
        if (payload?.status === 'closed') {
          setActiveRoom(null);
          setSubmissions([]);
          setViolations([]);
          if (onRoomUpdated) onRoomUpdated(exam?.id, null);
        }
      },
    });

    const fallbackPoll = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      refreshAll();
    }, 90000);

    return () => {
      isMounted = false;
      unsubRealtime();
      clearInterval(fallbackPoll);
    };
  }, [isOpen, activeRoom?.id]);

  const activeRoomLink = activeRoom ? `${window.location.origin}${window.location.pathname.replace(/\/$/, '')}/#/exams?room=${activeRoom.id}` : '';
  const qrCodeSvgHtml = useMemo(() => {
    if (!activeRoomLink) return '';
    return generateQRCodeSVG(activeRoomLink, 230);
  }, [activeRoomLink]);

  const handleClose = () => {
    onClose?.();
  };

  // Sinh đường link thi
  const getExamLink = (roomId) => {
    const origin = window.location.origin;
    const pathname = window.location.pathname.replace(/\/$/, '');
    return `${origin}${pathname}/#/exams?room=${roomId}`;
  };

  const handleCopyLink = () => {
    if (!activeRoom) return;
    const link = getExamLink(activeRoom.id);
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  // Tạo link thi & Pre-render TikZ (chỉ biên dịch những hình chưa có trên CDN)
  const handleCreateRoom = async () => {
    if (isCreatingRoom || isCompilingTikz) return;
    setIsCreatingRoom(true);
    let cached_svgs = {};

    try {
      // 1. Kiểm tra hình vẽ TikZ còn thiếu trên CDN
      if (tikzBlocksCount > 0) {
        const blocks = extractExamTikzBlocks(exam);
        const manifest = await refreshCdnTikzManifest(false).catch(() => new Map());
        const missingBlocks = blocks.filter(b => !manifest.has(getTikzHash(b)));

        if (missingBlocks.length > 0) {
          const isBackendLive = await checkBackendHealth();
          if (isBackendLive) {
            setIsCompilingTikz(true);
            setCompileProgress({ done: 0, total: blocks.length });
            try {
              const tikzRes = await buildExamTikzToCdn(exam, {}, null, (done, total) => {
                setCompileProgress({ done, total });
              });
              if (tikzRes.bucketMissing && Object.keys(tikzRes.fallbackCache || {}).length > 0) {
                cached_svgs = tikzRes.fallbackCache;
              }
            } catch (err) {
              console.warn('Lỗi tiền biên dịch TikZ:', err);
            } finally {
              setIsCompilingTikz(false);
            }
          } else {
            const proceedWithoutTikz = window.confirm(
              `Đề có ${missingBlocks.length} hình TikZ mới chưa có trên CDN và máy chủ biên dịch LaTeX (backend) chưa được bật.\n\n` +
              `Thầy có muốn tiếp tục tạo link thi không?`
            );
            if (!proceedWithoutTikz) return;
          }
        }
      }

      // 2. Tạo phòng thi
      const selectedClasses = classesList.filter(c => targetClassIds.includes(c.id));
      const newRoom = await createExamRoom({
        exam_id: exam.id,
        exam_title: roomTitle,
        duration: Number(duration),
        shuffle_questions: shuffleQuestions,
        shuffle_answers: shuffleAnswers,
        max_violations: Number(maxViolations),
        force_fullscreen: forceFullscreen,
        target_class_ids: targetClassIds,
        target_class_names: selectedClasses.map(c => c.name),
        cached_svgs: cached_svgs,
        exam_data: {
          id: exam.id,
          title: exam.title,
          grade: exam.grade || null,
          duration: Number(duration),
          questions: exam.questions || [],
          pointsConfig: exam.pointsConfig || null,
          latexBulkCode: exam.latexBulkCode || '',
          target_class_ids: targetClassIds,
          target_class_names: selectedClasses.map(c => c.name),
        }
      });

      setActiveRoom(newRoom);
      if (onRoomUpdated) onRoomUpdated(exam.id, newRoom);
    } catch (err) {
      alert('Không thể tạo link thi: ' + err.message);
    } finally {
      setIsCreatingRoom(false);
      setIsCompilingTikz(false);
    }
  };

  // Hủy link thi & Giải phóng bộ nhớ TikZ
  const handleCloseRoom = async () => {
    if (!activeRoom) return;
    const confirmClose = window.confirm(
      'Thầy có chắc chắn muốn hủy link thi này?\n\n' +
      '• Học sinh sẽ không thể nộp bài vào link này nữa.\n' +
      '• Toàn bộ hình ảnh TikZ lưu tạm trong bộ nhớ đệm sẽ được xóa bỏ để tiết kiệm dung lượng bộ nhớ.'
    );
    if (!confirmClose) return;

    try {
      await closeExamRoom(activeRoom.id);
      setActiveRoom(null);
      setSubmissions([]);
      setViolations([]);
      setLiveAlert(null);
      if (onRoomUpdated) onRoomUpdated(exam.id, null);
    } catch (err) {
      alert('Lỗi khi hủy phòng thi: ' + err.message);
    }
  };

  // Xuất bảng điểm danh sách học sinh ra file Excel (.xlsx)
  const handleExportExcel = () => {
    if (!submissions || submissions.length === 0) {
      alert('Chưa có học sinh nào nộp bài trong phòng thi này để xuất bảng Excel!');
      return;
    }

    const data = submissions.map((sub, index) => ({
      'STT': index + 1,
      'Họ và tên': sub.studentName || '',
      'Lớp': sub.studentClass || '',
      'Mã HS': formatRoomStudentCode(sub),
      'Điểm': sub.score !== undefined ? Number(sub.score) : 0,
      'Số câu đúng': `${sub.correctCount || 0}/${sub.totalQuestions || 0}`,
      'Thời gian làm (phút)': sub.timeSpent ? Math.ceil(sub.timeSpent / 60) : '',
      'Ghi chú': sub.isViolationSubmit ? `Bị thu bài do rời tab (${sub.violationsCount || 1} lần)` : 'Hoàn thành',
      'Thời gian nộp': sub.submittedAt ? new Date(sub.submittedAt).toLocaleString('vi-VN') : ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'BangDiem');

    // Căn chỉnh độ rộng các cột
    worksheet['!cols'] = [
      { wch: 6 },  // STT
      { wch: 25 }, // Họ và tên
      { wch: 12 }, // Lớp
      { wch: 18 }, // Mã HS
      { wch: 10 }, // Điểm
      { wch: 14 }, // Số câu đúng
      { wch: 20 }, // Thời gian làm
      { wch: 24 }, // Ghi chú
      { wch: 22 }  // Thời gian nộp
    ];

    const cleanTitle = (activeRoom?.exam_title || exam?.title || 'Thi_Truc_Tuyen')
      .replace(/[/\\?%*:|"<>]/g, '_')
      .replace(/\s+/g, '_');
    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = `BangDiem_${cleanTitle}_${dateStr}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && exam && (
        <motion.div
          className="oem-overlay"
          {...POPUP_OVERLAY_MOTION}
          onClick={handleClose}
        >
          <motion.div
            className="oem-container"
            {...POPUP_CARD_MOTION}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="oem-header">
              <div className="oem-header-left">
                <div className="oem-icon-badge">
                  <QrCode size={22} />
                </div>
                <div className="oem-title-wrap">
                  <h3>Tạo link thi trực tuyến</h3>
                </div>
              </div>
              <button className="oem-close-btn" onClick={handleClose} title="Đóng">
                <X size={20} />
              </button>
            </div>

        {/* Body */}
        <div className="oem-body">
          {/* Exam Summary Banner */}
          <div className="oem-exam-banner">
            <div className="oem-exam-banner-info">
              <h4>{exam.title}</h4>
              <div className="oem-exam-banner-meta">
                <span><Clock size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} /> {exam.duration} phút</span>
                <span><CheckCircle size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} /> {exam.questions?.length || 0} câu hỏi</span>
              </div>
            </div>
          </div>

          {/* Đang nạp TikZ */}
          {isCompilingTikz && (
            <div className="oem-progress-box">
              <div style={{ fontWeight: 600, color: 'var(--primary-color)', fontSize: '0.9rem' }}>
                <FileCode2 size={16} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 4 }} />
                Đang tiền biên dịch hình vẽ TikZ: {compileProgress.done} / {compileProgress.total} hình...
              </div>
              <div className="oem-progress-bar-bg">
                <div 
                  className="oem-progress-bar-fill" 
                  style={{ width: `${Math.round((compileProgress.done / (compileProgress.total || 1)) * 100)}%` }} 
                />
              </div>
              <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary, #6b7280)' }}>
                Các hình vẽ sau khi biên dịch xong sẽ hiển thị ngay lập tức khi học sinh mở đề thi.
              </p>
            </div>
          )}

          {/* Hiệu ứng chuyển mượt giữa form Tạo link và giao diện Phòng thi */}
          <div className="oem-view-stage">
            <AnimatePresence mode="wait" initial={false}>
              {activeRoom ? (
                <motion.div
                  key="oem-room-active"
                  className="oem-result-card"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="oem-result-left">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981', fontWeight: 700, fontSize: '0.92rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                      <span className="oem-live-dot" />
                      <span>Phòng thi đang mở &amp; đồng bộ tức thì</span>
                    </div>

                    {/* QR Code SVG */}
                    <div 
                      className="oem-qr-wrapper"
                      dangerouslySetInnerHTML={{ __html: qrCodeSvgHtml }}
                    />

                    {/* Link thi & Nút Copy */}
                    <div className="oem-link-box">
                      <input 
                        type="text" 
                        className="oem-link-input" 
                        readOnly 
                        value={getExamLink(activeRoom.id)} 
                        onClick={e => e.target.select()}
                      />
                      <button 
                        className={`oem-copy-btn ${copied ? 'copied' : ''}`}
                        onClick={handleCopyLink}
                      >
                        {copied ? <Check size={15} /> : <Copy size={15} />}
                        {copied ? 'Đã sao chép!' : 'Sao chép'}
                      </button>
                    </div>

                    {/* Thông số phòng thi */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', justifyContent: 'center', fontSize: '0.76rem', color: 'var(--text-secondary, #6b7280)' }}>
                      <span style={{ background: 'var(--bg-color-alt)', padding: '0.2rem 0.45rem', borderRadius: '6px' }}>
                        ⏳ Thời gian: <b>{activeRoom.duration} phút</b>
                      </span>
                      <span style={{ background: 'var(--bg-color-alt)', padding: '0.2rem 0.45rem', borderRadius: '6px' }}>
                        🔀 Trộn câu: <b>{activeRoom.shuffle_questions ? 'Bật' : 'Tắt'}</b>
                      </span>
                      <span style={{ background: 'var(--bg-color-alt)', padding: '0.2rem 0.45rem', borderRadius: '6px' }}>
                        🔀 Trộn đáp án: <b>{activeRoom.shuffle_answers ? 'Bật' : 'Tắt'}</b>
                      </span>
                      <span style={{ background: 'var(--bg-color-alt)', padding: '0.2rem 0.45rem', borderRadius: '6px' }}>
                        🛡️ Cảnh báo: <b>Tối đa {activeRoom.max_violations} lần</b>
                      </span>
                      <span style={{ background: 'var(--sub-heading-bg)', color: 'var(--sub-heading-color)', padding: '0.2rem 0.45rem', borderRadius: '6px', fontWeight: 600 }}>
                        👥 Lớp: {(activeRoom.target_class_names?.length > 0 ? activeRoom.target_class_names : activeRoom.exam_data?.target_class_names)?.join(', ') || 'Tất cả các lớp'}
                      </span>
                      {activeRoom.cached_svgs && Object.keys(activeRoom.cached_svgs).length > 0 && (
                        <span style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '0.2rem 0.45rem', borderRadius: '6px', fontWeight: 600 }}>
                          ⚡ {Object.keys(activeRoom.cached_svgs).length} hình TikZ đã lưu đệm
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Danh sách bài nộp & Cảnh báo vi phạm tức thì */}
                  <div className="oem-sub-stats">
                    {liveAlert && (
                      <div className={`oem-live-alert ${liveAlert.type === 'violation' ? 'is-violation' : 'is-submitted'}`}>
                        <span style={{ flex: 1, minWidth: 0 }}>{liveAlert.text}</span>
                        <button
                          type="button"
                          className="oem-live-alert-close"
                          onClick={() => setLiveAlert(null)}
                          title="Ẩn thông báo này"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}

                    <div className="oem-sub-stats-header" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div className="oem-panel-tabs">
                        <button
                          type="button"
                          className={`oem-panel-tab ${rightPanelTab === 'submissions' ? 'active' : ''}`}
                          onClick={() => setRightPanelTab('submissions')}
                        >
                          <Users size={14} /> Đã nộp ({submissions.length})
                        </button>
                        <button
                          type="button"
                          className={`oem-panel-tab ${rightPanelTab === 'violations' ? 'active' : ''} ${violations.length > 0 ? 'has-alerts' : ''}`}
                          onClick={() => setRightPanelTab('violations')}
                        >
                          <AlertTriangle size={14} /> Vi phạm ({violations.length})
                        </button>
                      </div>
                      <button 
                        className="oem-btn oem-btn-secondary" 
                        style={{ padding: '0.28rem 0.65rem', fontSize: '0.75rem' }}
                        onClick={async () => {
                          if (activeRoom) {
                            const [subs, viols] = await Promise.all([
                              getExamRoomSubmissions(activeRoom.id),
                              getExamRoomViolations(activeRoom.id),
                            ]);
                            setSubmissions(Array.isArray(subs) ? subs : []);
                            setViolations(Array.isArray(viols) ? viols : []);
                          }
                        }}
                      >
                        <RefreshCw size={12} /> Làm mới
                      </button>
                    </div>

                    {rightPanelTab === 'violations' ? (
                      violations.length === 0 ? (
                        <div className="oem-empty-subs">
                          Chưa ghi nhận vi phạm rời tab hoặc thoát toàn màn hình nào trong phòng thi này.
                        </div>
                      ) : (
                        <div className="oem-submissions-table-wrap">
                          <table className="oem-submissions-table">
                            <thead>
                              <tr>
                                <th style={{ width: 42, textAlign: 'center' }}>STT</th>
                                <th>Họ và tên</th>
                                <th style={{ width: 70, textAlign: 'center' }}>Lớp</th>
                                <th>Chi tiết vi phạm</th>
                                <th style={{ width: 115, textAlign: 'center' }}>Xử lý</th>
                                <th style={{ width: 72, textAlign: 'right' }}>Lúc</th>
                              </tr>
                            </thead>
                            <tbody>
                              {violations.map((v, vIdx) => (
                                <tr key={v.id || vIdx}>
                                  <td style={{ textAlign: 'center', color: '#64748b', fontWeight: 600 }}>{vIdx + 1}</td>
                                  <td>
                                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{v.studentName}</div>
                                    <div style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: '#64748b' }}>{formatRoomStudentCode(v)}</div>
                                  </td>
                                  <td style={{ textAlign: 'center' }}>
                                    <span className="oem-class-badge">{v.studentClass || '-'}</span>
                                  </td>
                                  <td style={{ fontSize: '0.78rem', color: '#b91c1c' }}>{v.reason}</td>
                                  <td style={{ textAlign: 'center' }}>
                                    <span className="oem-submission-violation">
                                      {v.isFinalSubmit ? '🚨 Tự thu bài' : `⚠️ Cảnh báo lần ${v.violationsCount}`}
                                    </span>
                                  </td>
                                  <td style={{ textAlign: 'right', fontSize: '0.75rem', color: '#64748b' }}>
                                    {v.timestamp ? new Date(v.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '-'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )
                    ) : submissions.length === 0 ? (
                      <div className="oem-empty-subs">
                        Chưa có học sinh nào nộp bài. Hãy chia sẻ link hoặc cho học sinh quét mã QR bên trái!
                      </div>
                    ) : (
                      <div className="oem-submissions-table-wrap">
                        <table className="oem-submissions-table">
                          <thead>
                            <tr>
                              <th style={{ width: 42, textAlign: 'center' }}>STT</th>
                              <th>Họ và tên</th>
                              <th style={{ width: 70, textAlign: 'center' }}>Lớp</th>
                              <th style={{ width: 105 }}>Mã HS</th>
                              <th style={{ width: 88, textAlign: 'center' }}>Điểm</th>
                              <th style={{ width: 70, textAlign: 'right' }}>Giờ nộp</th>
                              <th style={{ width: 62, textAlign: 'center' }}>Xem</th>
                            </tr>
                          </thead>
                          <tbody>
                            {submissions.map((sub, sIdx) => (
                              <tr key={sub.id || sIdx}>
                                <td style={{ textAlign: 'center', color: '#64748b', fontWeight: 600 }}>{sIdx + 1}</td>
                                <td>
                                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                    {sub.studentName}
                                  </div>
                                  {sub.isViolationSubmit && (
                                    <span className="oem-submission-violation" style={{ display: 'inline-block', marginTop: 2 }}>
                                      ⚠️ Rời tab ({sub.violationsCount || 1} lần)
                                    </span>
                                  )}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className="oem-class-badge">{sub.studentClass || '-'}</span>
                                </td>
                                <td style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: '#475569' }}>
                                  {formatRoomStudentCode(sub)}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className="oem-submission-score">{sub.score}đ</span>
                                  <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                                    ({sub.correctCount}/{sub.totalQuestions})
                                  </div>
                                </td>
                                <td style={{ textAlign: 'right', fontSize: '0.75rem', color: '#64748b' }}>
                                  {sub.submittedAt ? new Date(sub.submittedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onReviewSubmission?.(sub, activeRoom?.exam_data || null);
                                    }}
                                    title="Bấm để xem chi tiết bài làm của học sinh này"
                                    style={{
                                      background: 'var(--sub-heading-bg)',
                                      border: '1px solid var(--border-color)',
                                      color: 'var(--sub-heading-color)',
                                      borderRadius: '6px',
                                      padding: '4px 8px',
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      fontSize: '0.75rem',
                                      fontWeight: 500
                                    }}
                                  >
                                    <Eye size={13} /> Xem
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="oem-room-setup"
                  className="oem-form-layout"
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 14 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Hàng 1: Tên phòng thi + Thời gian làm bài nằm ngang */}
                  <div className="oem-form-row">
                    <div className="oem-form-group">
                      <label className="oem-label">Tên phòng thi / Đợt thi</label>
                      <input 
                        type="text" 
                        className="oem-input" 
                        value={roomTitle} 
                        onChange={e => setRoomTitle(e.target.value)}
                        placeholder="Nhập tên đợt thi..."
                      />
                    </div>

                    <div className="oem-form-group">
                      <label className="oem-label">
                        <Clock size={15} /> Thời gian làm bài (phút)
                      </label>
                      <input 
                        type="number" 
                        min="5" 
                        max="180" 
                        className="oem-input" 
                        value={duration} 
                        onChange={e => setDuration(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Hàng 2: Tùy chọn trộn đề & Chống gian lận */}
                  <div className="oem-form-group">
                    <label className="oem-label">
                      <Settings size={15} /> Tùy chọn đề & Bảo mật phòng thi
                    </label>
                    <div className="oem-toggles-grid">
                      {/* Trộn câu hỏi */}
                      <label className={`oem-toggle-card ${shuffleQuestions ? 'active' : ''}`}>
                        <input 
                          type="checkbox" 
                          checked={shuffleQuestions} 
                          onChange={e => setShuffleQuestions(e.target.checked)}
                        />
                        <span className="oem-toggle-title">Trộn thứ tự câu hỏi</span>
                      </label>

                      {/* Trộn đáp án */}
                      <label
                        className={`oem-toggle-card ${shuffleAnswers ? 'active' : ''}`}
                        title="Chỉ trộn đáp án A, B, C, D; giữ nguyên thứ tự các ý a, b, c, d của câu Đúng/Sai"
                      >
                        <input 
                          type="checkbox" 
                          checked={shuffleAnswers} 
                          onChange={e => setShuffleAnswers(e.target.checked)}
                        />
                        <span className="oem-toggle-title">Trộn đáp án (ABCD)</span>
                      </label>

                      {/* Ép Toàn màn hình */}
                      <label className={`oem-toggle-card ${forceFullscreen ? 'active' : ''}`}>
                        <input 
                          type="checkbox" 
                          checked={forceFullscreen} 
                          onChange={e => setForceFullscreen(e.target.checked)}
                        />
                        <span className="oem-toggle-title">Toàn màn hình</span>
                      </label>
                    </div>
                  </div>

                  {/* Hàng 3: Chọn lớp học làm bài */}
                  <div className="oem-form-group">
                    <label className="oem-label">
                      <Users size={15} /> Chọn lớp học làm bài
                      <span style={{ fontWeight: 400, fontSize: '0.76rem', color: 'var(--text-secondary, #6b7280)' }}>
                        {targetClassIds.length === 0
                          ? '(Tất cả các lớp đều nhìn thấy link)'
                          : `(Chỉ ${targetClassIds.length} lớp được chọn nhìn thấy link)`}
                      </span>
                    </label>
                    <div className="oem-classes-grid">
                      <button
                        type="button"
                        className={`oem-class-pill ${targetClassIds.length === 0 ? 'active' : ''}`}
                        onClick={() => setTargetClassIds([])}
                      >
                        {targetClassIds.length === 0 && <Check size={13} />}
                        <span>Tất cả các lớp</span>
                      </button>
                      {classesList.map((cls) => {
                        const isSelected = targetClassIds.includes(cls.id);
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            className={`oem-class-pill ${isSelected ? 'active' : ''}`}
                            onClick={() => {
                              setTargetClassIds((prev) =>
                                prev.includes(cls.id)
                                  ? prev.filter((id) => id !== cls.id)
                                  : [...prev, cls.id]
                              );
                            }}
                          >
                            {isSelected && <Check size={13} />}
                            <span>{cls.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Hàng 4: Thiết lập chống gian lận */}
                  <div className="oem-form-group">
                    <label className="oem-label">
                      <ShieldAlert size={15} /> Xử lý chuyển tab / Rời màn hình làm bài
                    </label>
                    <select 
                      className="oem-select" 
                      value={maxViolations} 
                      onChange={e => setMaxViolations(Number(e.target.value))}
                    >
                      <option value={1}>Cảnh báo 1 lần duy nhất — Tái phạm lần 2 sẽ TỰ ĐỘNG NỘP BÀI (Khuyến nghị)</option>
                      <option value={2}>Cảnh báo 2 lần — Tái phạm lần 3 sẽ TỰ ĐỘNG NỘP BÀI</option>
                      <option value={0}>Cực kỳ nghiêm ngặt — Rời tab lần đầu tiên là TỰ ĐỘNG NỘP BÀI ngay</option>
                    </select>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer */}
        <div className="oem-footer">
          {activeRoom ? (
            <>
              <button 
                className="oem-btn oem-btn-danger" 
                onClick={handleCloseRoom}
              >
                <Trash2 size={16} /> Hủy link thi
              </button>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button
                  type="button"
                  className="oem-btn oem-btn-excel"
                  onClick={handleExportExcel}
                  title="Xuất bảng điểm danh sách học sinh ra file Excel (.xlsx)"
                >
                  <FileSpreadsheet size={16} /> Xuất excel
                </button>
                <a 
                  href={getExamLink(activeRoom.id)} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="oem-btn oem-btn-secondary"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={16} /> Mở link
                </a>
                <button className="oem-btn oem-btn-primary" onClick={onClose}>
                  Đóng cửa sổ
                </button>
              </div>
            </>
          ) : (
            <>
              <button className="oem-btn oem-btn-secondary" onClick={handleClose} disabled={isCompilingTikz || isCreatingRoom}>
                Hủy bỏ
              </button>
              <button 
                className="oem-btn oem-btn-primary" 
                onClick={handleCreateRoom}
                disabled={isCompilingTikz || isCreatingRoom}
              >
                {isCompilingTikz ? (
                  <>Đang tiền xử lý TikZ ({compileProgress.done}/{compileProgress.total})...</>
                ) : isCreatingRoom ? (
                  <>Đang tạo phòng thi...</>
                ) : (
                  <><Link2 size={16} /> Tạo Link & Mã QR phòng thi</>
                )}
              </button>
            </>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
