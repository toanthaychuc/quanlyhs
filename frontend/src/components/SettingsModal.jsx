import React, { useState, useEffect } from 'react';
import { motion, LayoutGroup } from 'framer-motion';
import { 
  X, 
  FileCode, 
  Save, 
  RotateCcw, 
  CheckCircle, 
  Settings, 
  AlertCircle,
  Minus,
  Plus,
  ShieldCheck,
  Lock,
  Cloud,
  Image as ImageIcon,
  Zap,
  Trash2,
  Eye,
  CalendarDays
} from 'lucide-react';
import { useRole } from '../context/RoleContext';
import AnimatedPopup from './AnimatedPopup';
import { pushAllLocalDataToCloud, pullAllDataFromCloud } from '../services/syncService';
import { getSetting, saveSetting } from '../services/settingService';
import { getExams } from '../services/examService';
import { getAssignments } from '../services/assignmentService';
import { getFormulas } from '../services/formulaService';
import {
  extractTikzBlocks,
  extractExamTikzBlocks,
  compileTikzBlocksToCdn,
  checkBackendHealth,
  getTikzHash,
} from '../utils/tikzCacheUtils';
import { getTikzCdnStats, pruneUnusedTikzAssets } from '../services/tikzAssetService';
import MathView from './MathView';
import LatexCodeEditor from './LatexCodeEditor';
import { DEFAULT_MASCOT_BREED, MASCOT_BREEDS, MascotPreviewIcon } from './HeaderMascotSprites';
import { TeachingSchedulePanel } from './landing/ScheduleEditorModal';

export const GUEST_MENU_OPTIONS = [
  { path: '/exams', label: 'Thi thử' },
  { path: '/documents', label: 'Tài liệu' },
  { path: '/interactive', label: 'Học liệu tương tác' },
  { path: '/forum', label: 'Hỏi đáp' },
  { path: '/formulas', label: 'Tra công thức' },
  { path: '/', label: 'Dashboard' },
  { path: '/classes', label: 'Lớp học' },
  { path: '/assignments', label: 'Bài tập' },
  { path: '/arena', label: 'Math Arena' },
  { path: '/forms', label: 'Biểu mẫu' },
  { path: '/leaderboard', label: 'Xếp hạng' },
  { path: '/my-rank', label: 'Huy hiệu' },
];

export const DEFAULT_LATEX_PREAMBLE = `\\usepackage{amsmath,amssymb,mathrsfs}
\\usepackage[table]{xcolor}
\\usepackage{tikz}
\\usepackage{tkz-tab}
\\usepackage{tkz-euclide}
\\usepackage{tikz-3dplot}
\\usepackage{pgfplots}
\\pgfplotsset{compat=1.9}
\\usepgfplotslibrary{fillbetween}
\\usepackage{ex_tkz-euclide}
\\usetikzlibrary{calc,intersections,angles,quotes,patterns,positioning,arrows,arrows.meta,decorations.pathreplacing,decorations.markings,decorations.pathmorphing,decorations.text,shapes,shapes.geometric,shapes.misc,shadows,fadings,shadings,through,math,matrix,chains}`;

const SettingsModal = ({ isOpen, onClose, initialTab = 'general', onOpenLandingSchedule }) => {
  const { isTeacher } = useRole();

  const [activeTab, setActiveTab] = useState(initialTab); // 'general' | 'schedule' | 'cloud' | 'latex'
  const [fontScale, setFontScale] = useState(100);
  const [mascotBreed, setMascotBreed] = useState(DEFAULT_MASCOT_BREED);
  const [latexPreamble, setLatexPreamble] = useState(DEFAULT_LATEX_PREAMBLE);
  const [guestAllowed, setGuestAllowed] = useState(['/exams', '/documents', '/forum', '/math-eng', '/arena']);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Cloud Sync state
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState('');
  const [tikzCdnStats, setTikzCdnStats] = useState(null);
  const [isTikzBusy, setIsTikzBusy] = useState(false);
  const [tikzProgressMsg, setTikzProgressMsg] = useState('');

  // Nạp cấu hình từ localStorage khi mở modal
  useEffect(() => {
    if (isOpen) {
      if (isTeacher) {
        const savedPreamble = localStorage.getItem('app_teacher_latex_preamble');
        const savedGuest = localStorage.getItem('app_teacher_guest_allowed_paths');
        setLatexPreamble(savedPreamble !== null ? savedPreamble : DEFAULT_LATEX_PREAMBLE);

        if (savedGuest) {
          try {
            const parsed = JSON.parse(savedGuest);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setGuestAllowed(parsed);
            } else {
              setGuestAllowed(['/exams', '/documents', '/forum', '/math-eng', '/arena']);
            }
          } catch {
            setGuestAllowed(['/exams', '/documents', '/forum', '/math-eng', '/arena']);
          }
        } else {
          setGuestAllowed(['/exams', '/documents', '/forum', '/math-eng', '/arena']);
        }

        // Tải cấu hình phân quyền & LaTeX Preamble mới nhất từ Cloud nếu có
        getSetting('teacher_guest_allowed_paths', null, true).then(remote => {
          if (Array.isArray(remote) && remote.length > 0) {
            setGuestAllowed(remote);
          }
        }).catch(() => {});
        getSetting('teacher_latex_preamble', null, true).then(remotePreamble => {
          if (typeof remotePreamble === 'string' && remotePreamble.trim()) {
            localStorage.setItem('app_teacher_latex_preamble', remotePreamble);
            setLatexPreamble(remotePreamble);
          }
        }).catch(() => {});
      }
      const savedScale = Math.min(130, Math.max(70, Number(localStorage.getItem('app_font_scale')) || 100));
      setFontScale(savedScale);
      setMascotBreed(localStorage.getItem('app_header_mascot') || DEFAULT_MASCOT_BREED);
      setSaveSuccess(false);
      if (!isTeacher) {
        setActiveTab('general');
      } else {
        setActiveTab(initialTab || 'general');
      }
    }
  }, [isOpen, isTeacher, initialTab]);

  useEffect(() => {
    if (isOpen && isTeacher && activeTab === 'cloud') {
      getTikzCdnStats().then(setTikzCdnStats).catch(() => {});
    }
  }, [isOpen, isTeacher, activeTab]);

  const applyScaleVars = (scaleVal) => {
    const valid = Math.min(130, Math.max(70, Number(scaleVal) || 100));
    document.documentElement.style.setProperty('--app-font-scale', `${valid}%`);
    document.documentElement.style.setProperty('--app-font-scale-mobile', `${(valid * 0.85).toFixed(1)}%`);
    document.documentElement.style.setProperty('--ui-scale', (valid / 100).toFixed(3));
    document.documentElement.style.setProperty('--ui-scale-mobile', ((valid * 0.85) / 100).toFixed(3));
    return valid;
  };

  const handleUpdateFontScale = (scale) => {
    const validScale = applyScaleVars(scale);
    setFontScale(validScale);
  };

  const handleSelectMascot = (breedId) => {
    setMascotBreed(breedId);
    window.dispatchEvent(new CustomEvent('app_header_mascot_updated', { detail: { breed: breedId } }));
  };

  const handleClose = () => {
    // Hoàn tác về tỉ lệ font và thú cưng đã lưu nếu người dùng bấm đóng mà chưa bấm Lưu
    const savedScale = Number(localStorage.getItem('app_font_scale')) || 100;
    applyScaleVars(savedScale);
    const savedMascot = localStorage.getItem('app_header_mascot') || DEFAULT_MASCOT_BREED;
    window.dispatchEvent(new CustomEvent('app_header_mascot_updated', { detail: { breed: savedMascot } }));
    onClose();
  };

  const handleSave = () => {
    localStorage.setItem('app_font_scale', fontScale.toString());
    localStorage.setItem('app_header_mascot', mascotBreed);
    if (isTeacher) {
      localStorage.setItem('app_teacher_latex_preamble', latexPreamble);
      localStorage.setItem('app_teacher_guest_allowed_paths', JSON.stringify(guestAllowed));
      
      // Đồng bộ ngay lên Supabase Cloud để các thiết bị/mục khác dùng chung 1 cấu hình chuẩn
      saveSetting('teacher_guest_allowed_paths', guestAllowed).catch(err => {
        console.error('Lỗi lưu quyền khách lên Cloud:', err);
      });
      saveSetting('teacher_latex_preamble', latexPreamble).catch(err => {
        console.error('Lỗi lưu LaTeX Preamble lên Cloud:', err);
      });

      // Kích hoạt sự kiện để các component khác (MathView, TikZ, MainLayout) nhận biết thay đổi
      window.dispatchEvent(new Event('app-settings-updated'));
      window.dispatchEvent(new CustomEvent('guest_permissions_updated', { detail: { allowedPaths: guestAllowed } }));
    }

    window.dispatchEvent(new CustomEvent('app_font_scale_updated', { detail: { scale: fontScale } }));
    window.dispatchEvent(new CustomEvent('app_header_mascot_updated', { detail: { breed: mascotBreed } }));

    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 900);
  };

  const handleResetPreamble = () => {
    if (window.confirm('Khôi phục phần Preamble về mặc định tiêu chuẩn (hỗ trợ tikz, tkz-tab, amsmath)?')) {
      setLatexPreamble(DEFAULT_LATEX_PREAMBLE);
    }
  };

  const handlePushAllToCloud = async () => {
    setIsSyncing(true);
    setSyncStatusMsg('Đang tải toàn bộ dữ liệu lên Supabase...');
    const res = await pushAllLocalDataToCloud();
    setIsSyncing(false);
    if (res.success) {
      setSyncStatusMsg('🎉 Đã đồng bộ toàn bộ Dữ liệu (Lớp học, Học sinh, Đề thi, Bài tập, Tài liệu, Thông báo) lên Đám mây Supabase thành công!');
    } else {
      setSyncStatusMsg(`❌ Có lỗi khi đồng bộ: ${res.error}`);
    }
  };

  const handlePullAllFromCloud = async () => {
    setIsSyncing(true);
    setSyncStatusMsg('Đang tải dữ liệu mới nhất từ Supabase...');
    const res = await pullAllDataFromCloud();
    setIsSyncing(false);
    if (res.success) {
      setSyncStatusMsg('🎉 Đã tải và cập nhật toàn bộ dữ liệu từ Đám mây về máy thành công!');
      setTimeout(() => window.location.reload(), 1200);
    } else {
      setSyncStatusMsg(`❌ Lỗi tải dữ liệu: ${res.error}`);
    }
  };

  const collectAllAppTikz = async () => {
    const [exams, assignments, formulas] = await Promise.all([
      getExams(true).catch(() => []),
      getAssignments(true).catch(() => []),
      getFormulas(true).catch(() => []),
    ]);

    const blocks = [];
    const legacyCache = {};
    const activeHashes = new Set();
    const pushUniqueBlock = (block, fallbackMap) => {
      const h = getTikzHash(block);
      if (!h) return;
      if (fallbackMap?.[h] && !legacyCache[h]) {
        legacyCache[h] = fallbackMap[h];
      }
      if (!activeHashes.has(h)) {
        activeHashes.add(h);
        blocks.push(block);
      }
    };

    for (const ex of exams || []) {
      for (const b of extractExamTikzBlocks(ex)) {
        pushUniqueBlock(b, ex?.cached_svgs);
      }
    }
    for (const asg of assignments || []) {
      if (asg?.latexCode) {
        for (const b of extractTikzBlocks(asg.latexCode)) {
          pushUniqueBlock(b, asg?.cached_svgs);
        }
      }
    }
    for (const f of formulas || []) {
      if (f?.content) {
        for (const b of extractTikzBlocks(f.content)) {
          pushUniqueBlock(b, f?.cached_svgs);
        }
      }
    }

    return { blocks, legacyCache, activeHashes };
  };

  const handleSyncAllTikzToCdn = async () => {
    if (isTikzBusy) return;
    setIsTikzBusy(true);
    setTikzProgressMsg('Đang quét toàn bộ hình TikZ trong Đề thi, Bài tập, Công thức...');
    try {
      const { blocks, legacyCache } = await collectAllAppTikz();
      if (blocks.length === 0) {
        setTikzProgressMsg('Chưa phát hiện hình vẽ TikZ nào trong dữ liệu hiện có.');
        return;
      }

      const compilerUp = await checkBackendHealth();
      const res = await compileTikzBlocksToCdn(
        blocks,
        legacyCache,
        null,
        (done, total) => setTikzProgressMsg(`Đang kiểm tra & biên dịch hình TikZ (${done}/${total})...`)
      );

      if (res.bucketMissing) {
        setTikzProgressMsg(
          '⚠️ Chưa có Storage bucket "tikz-assets" trên Supabase. Vui lòng chạy file SQL add_tikz_assets_bucket.sql trong Supabase SQL Editor rồi bấm đồng bộ lại.'
        );
      } else if (!compilerUp && res.failedCount > 0) {
        setTikzProgressMsg(
          `Đã tái sử dụng ${res.skippedCount} hình trên CDN. Còn ${res.failedCount} hình mới cần bật backend local (cd backend && npm start) hoặc Render.`
        );
      } else {
        setTikzProgressMsg(
          `🎉 Đồng bộ CDN xong! Đã có sẵn: ${res.skippedCount} hình • Mới tải lên: ${res.compiledCount} hình${res.failedCount > 0 ? ` • Lỗi: ${res.failedCount}` : ''}.`
        );
      }
      const stats = await getTikzCdnStats();
      setTikzCdnStats(stats);
    } catch (err) {
      setTikzProgressMsg(`❌ Lỗi đồng bộ TikZ CDN: ${err.message}`);
    } finally {
      setIsTikzBusy(false);
    }
  };

  const handlePruneUnusedTikz = async () => {
    if (isTikzBusy) return;
    setIsTikzBusy(true);
    setTikzProgressMsg('Đang kiểm tra các hình TikZ không còn sử dụng...');
    try {
      const { activeHashes } = await collectAllAppTikz();
      const res = await pruneUnusedTikzAssets(activeHashes);
      const freedKb = (res.freedBytes / 1024).toFixed(1);
      setTikzProgressMsg(
        res.removedCount > 0
          ? `🧹 Đã dọn ${res.removedCount} hình dư thừa, giải phóng ${freedKb} KB trên CDN!`
          : '✨ Không có hình dư thừa nào, bộ nhớ CDN đang sạch!'
      );
      const stats = await getTikzCdnStats();
      setTikzCdnStats(stats);
    } catch (err) {
      setTikzProgressMsg(`❌ Không thể dọn dẹp CDN: ${err.message}`);
    } finally {
      setIsTikzBusy(false);
    }
  };

  return (
    <AnimatedPopup
      isOpen={isOpen}
      onClose={handleClose}
      overlayStyle={{ zIndex: 9999 }}
      containerClassName="modal-content settings-sheet-modal"
      containerStyle={{
        maxWidth: '680px',
        width: 'min(680px, 94vw)',
        height: isTeacher ? 'min(790px, 90vh)' : 'auto',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
        {/* Header */}
        <div className="modal-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', flexShrink: 0 }}>
          <div className="flex items-center" style={{ gap: '0.85rem' }}>
            <div 
              style={{ 
                width: '36px', 
                height: '36px', 
                borderRadius: '10px', 
                background: 'var(--sub-heading-bg)', 
                border: '1px solid var(--border-strong)',
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                color: 'var(--primary-color)', 
                flexShrink: 0
              }}
            >
              <Settings size={19} strokeWidth={1.6} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {isTeacher ? 'Cấu Hình Hệ Thống & Đồng Bộ' : 'Cài Đặt Cỡ Chữ & Giao Diện'}
              </h3>
            </div>
          </div>
          <button className="btn-icon" onClick={handleClose} title="Đóng" aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation (Chỉ hiển thị khi là Giáo viên có nhiều tab) */}
        {isTeacher && (
          <LayoutGroup id="settings-modal-tabs">
            <div style={{ display: 'flex', gap: '0.5rem', padding: '0.85rem 1.5rem 0', background: 'var(--bg-color)', borderBottom: '1px solid var(--border-color)', overflowX: 'auto', flexShrink: 0 }}>
              {[
                { id: 'general', label: 'Cài đặt', icon: <Settings size={16} strokeWidth={1.6} /> },
                { id: 'schedule', label: 'Thời khóa biểu', icon: <CalendarDays size={16} strokeWidth={1.6} /> },
                { id: 'cloud', label: 'Đồng bộ', icon: <Cloud size={16} strokeWidth={1.6} /> },
                { id: 'latex', label: 'Preamer', icon: <FileCode size={16} strokeWidth={1.6} /> },
              ].map((tab) => {
                const isTabActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.55rem 1rem',
                      border: 'none',
                      background: 'transparent',
                      color: isTabActive ? 'var(--primary-color)' : 'var(--text-secondary)',
                      fontWeight: isTabActive ? 700 : 500,
                      fontSize: '0.88rem',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'color 0.18s ease',
                    }}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {isTabActive && (
                      <motion.span
                        layoutId="settings-tab-indicator"
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 0,
                          height: '2.5px',
                          borderRadius: '2px 2px 0 0',
                          backgroundColor: 'var(--primary-color)',
                        }}
                        transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.78 }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        )}

        {/* Modal Body */}
        <div key={activeTab} className="modal-body subtab-panel-smooth" style={{ flex: 1, minHeight: 0, maxHeight: 'none', overflowY: 'auto', padding: '1.25rem 1.5rem' }}>
          {activeTab === 'general' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

              {/* Bộ điều khiển tỉ lệ font */}
              <div style={{
                background: 'var(--surface-color)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <label style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>Tỉ lệ cỡ chữ:</span>
                    <span style={{
                      backgroundColor: 'var(--sub-heading-bg)',
                      color: 'var(--sub-heading-color)',
                      padding: '2px 10px',
                      borderRadius: '12px',
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                      fontSize: '0.92rem'
                    }}>
                      {fontScale}% {fontScale === 100 ? '(Tiêu chuẩn)' : ''}
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() => handleUpdateFontScale(100)}
                    className="btn btn-outline"
                    style={{ padding: '0.25rem 0.65rem', fontSize: '0.78rem', height: 'auto', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                    disabled={fontScale === 100}
                    title="Khôi phục về cỡ chữ chuẩn 100%"
                  >
                    <RotateCcw size={13} /> Đặt lại 100%
                  </button>
                </div>

                {/* Thanh trượt & Nút tăng giảm */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => handleUpdateFontScale(Math.max(70, fontScale - 5))}
                    className="btn btn-secondary"
                    style={{ width: '36px', height: '36px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '8px' }}
                    disabled={fontScale <= 70}
                    title="Giảm 5%"
                  >
                    <Minus size={16} />
                  </button>

                  <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <input
                      type="range"
                      min="70"
                      max="130"
                      step="5"
                      value={fontScale}
                      onChange={(e) => handleUpdateFontScale(Number(e.target.value))}
                      style={{ width: '100%', accentColor: 'var(--primary-color)', cursor: 'pointer' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      <span>70% (Gọn)</span>
                      <span style={{ fontWeight: 600 }}>100% (Mặc định)</span>
                      <span>130% (Lớn)</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUpdateFontScale(Math.min(130, fontScale + 5))}
                    className="btn btn-secondary"
                    style={{ width: '36px', height: '36px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '8px' }}
                    disabled={fontScale >= 130}
                    title="Tăng 5%"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              {/* Chọn thú cưng trên thanh tiêu đề */}
              <div style={{
                background: 'var(--surface-color)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '1.15rem 1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                      Thú cưng trên thanh tiêu đề
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                      Chọn kiểu chú chó hiển thị và chạy chơi trên thanh đầu trang
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectMascot(mascotBreed === 'none' ? DEFAULT_MASCOT_BREED : 'none')}
                    className="btn btn-secondary"
                    style={{
                      padding: '0.3rem 0.7rem',
                      fontSize: '0.78rem',
                      borderRadius: '8px',
                      borderColor: mascotBreed === 'none' ? 'var(--primary-color)' : undefined,
                      color: mascotBreed === 'none' ? 'var(--primary-color)' : undefined,
                    }}
                  >
                    {mascotBreed === 'none' ? 'Đang ẩn' : 'Ẩn thú cưng'}
                  </button>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))',
                  gap: '0.65rem'
                }}>
                  {MASCOT_BREEDS.map((item) => {
                    const isSelected = mascotBreed === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectMascot(item.id)}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.35rem',
                          padding: '0.65rem 0.45rem 0.55rem',
                          borderRadius: '12px',
                          backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-color)',
                          border: isSelected ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                          boxShadow: 'none',
                          cursor: 'pointer',
                          transition: 'border-color 150ms var(--ease-out), background-color 150ms var(--ease-out)',
                        }}
                      >
                        <MascotPreviewIcon breed={item.id} size={70} />
                        <span style={{
                          fontSize: '0.75rem',
                          fontWeight: isSelected ? 700 : 500,
                          color: isSelected ? 'var(--primary-color)' : 'var(--text-primary)',
                          lineHeight: 1.2,
                          textAlign: 'center',
                        }}>
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Khung xem trước trực tiếp */}
              <div style={{
                background: 'var(--bg-color)',
                border: '1px dashed var(--border-color)',
                borderRadius: '12px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem'
              }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Eye size={14} strokeWidth={1.6} />
                  <span>Xem trước:</span>
                </div>
                <div style={{
                  background: 'var(--surface-color)',
                  padding: '1rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  lineHeight: 1.6
                }}>
                  <div style={{ fontWeight: 700, color: 'var(--primary-color)', marginBottom: '0.25rem' }}>
                    Toán 12: Đạo hàm & Khảo sát sự biến thiên
                  </div>
                  <div style={{ color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
                    Cho hàm số bậc ba $y = ax^3 + bx^2 + cx + d$ ($a \neq 0$). Nghiệm đạo hàm xác định các điểm cực trị:
                  </div>
                  <div>
                    <MathView text={"$$\\int_{0}^{1} (3x^2 - 2x + 1)\\,dx = 1 \\quad \\text{và} \\quad f'(x) = 0$$"} />
                  </div>
                </div>
              </div>

              {/* Phân quyền cho học sinh ở chế độ Khách (Dành cho Giáo viên) */}
              {isTeacher && (
                <div style={{
                  background: 'var(--surface-color)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <label style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <ShieldCheck size={18} style={{ color: 'var(--primary-color)' }} />
                      <span>Phân quyền Menu cho Học sinh dạng Khách:</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setGuestAllowed(['/exams', '/documents', '/forum'])}
                      className="btn btn-outline"
                      style={{ padding: '0.25rem 0.65rem', fontSize: '0.78rem', height: 'auto', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                      title="Khôi phục quyền mặc định (Thi thử, Tài liệu, Hỏi đáp)"
                    >
                      <RotateCcw size={13} /> Mặc định
                    </button>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    Chọn các mục menu mà học sinh ở chế độ Khách (chưa đăng nhập) được phép truy cập. Những mục không được chọn sẽ tự động <strong>bị ẩn mờ hẳn đi và khóa lại</strong> trên thanh menu.
                  </p>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))',
                    gap: '0.6rem',
                    marginTop: '0.25rem'
                  }}>
                    {GUEST_MENU_OPTIONS.map(opt => {
                      const isChecked = guestAllowed.includes(opt.path);
                      return (
                        <label 
                          key={opt.path}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.55rem 0.75rem',
                            borderRadius: '8px',
                            border: isChecked ? '1.5px solid var(--primary-color)' : '1px solid var(--border-color)',
                            backgroundColor: isChecked ? 'var(--accent-soft)' : 'var(--bg-color)',
                            cursor: 'pointer',
                            fontSize: '0.82rem',
                            fontWeight: isChecked ? 600 : 500,
                            color: isChecked ? 'var(--primary-color)' : 'var(--text-secondary)',
                            transition: 'border-color 150ms var(--ease-out), background-color 150ms var(--ease-out), color 150ms var(--ease-out)'
                          }}
                        >
                          <input 
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setGuestAllowed(prev => [...prev, opt.path]);
                              } else {
                                setGuestAllowed(prev => prev.filter(p => p !== opt.path));
                              }
                            }}
                            style={{ accentColor: 'var(--primary-color)', cursor: 'pointer' }}
                          />
                          <span>{opt.label}</span>
                          {!isChecked && <Lock size={12} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {isTeacher && activeTab === 'cloud' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '1rem' }}>
                <h4 style={{ margin: '0 0 0.4rem 0', color: 'var(--primary-color)', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Cloud size={16} strokeWidth={1.6} /> Trung Tâm Đồng Bộ Đám Mây (Supabase)
                </h4>
                <p style={{ margin: 0, fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Mọi dữ liệu (Danh sách lớp, Học sinh, Điểm số, Đề thi thử, Bài tập, Tài liệu, Thông báo) đều được lưu trữ trực tiếp trên đám mây để học sinh và thầy luôn thấy thông tin mới nhất.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '0.85rem 1.25rem', fontSize: '0.92rem', justifyContent: 'center', gap: '0.5rem' }}
                  onClick={handlePushAllToCloud}
                  disabled={isSyncing}
                >
                  <Cloud size={16} strokeWidth={1.6} /> {isSyncing ? 'Đang đồng bộ...' : 'Sao Lưu & Đẩy Toàn Bộ Dữ Liệu Lên Đám Mây (1 Chạm)'}
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '0.65rem 1.25rem', fontSize: '0.85rem', justifyContent: 'center', gap: '0.5rem' }}
                  onClick={handlePullAllFromCloud}
                  disabled={isSyncing}
                >
                  <RotateCcw size={15} /> {isSyncing ? 'Đang tải...' : 'Lấy Dữ Liệu Mới Nhất Từ Đám Mây Về Máy'}
                </button>
              </div>

              {syncStatusMsg && (
                <div style={{ 
                  background: syncStatusMsg.startsWith('🎉') ? '#f0fdf4' : '#fef2f2',
                  border: `1px solid ${syncStatusMsg.startsWith('🎉') ? '#bbf7d0' : '#fecaca'}`,
                  color: syncStatusMsg.startsWith('🎉') ? '#15803d' : '#b91c1c',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  lineHeight: 1.5,
                  whiteSpace: 'pre-line'
                }}>
                  {syncStatusMsg}
                </div>
              )}

              {/* Quản lý Bộ nhớ đệm Hình TikZ trên Supabase Storage CDN */}
              <div style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <h4 style={{ margin: 0, color: 'var(--primary-color)', fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <ImageIcon size={16} strokeWidth={1.6} /> Kho Hình TikZ CDN (Tiết kiệm &amp; Tức thì)
                  </h4>
                  {tikzCdnStats && (
                    <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', background: 'var(--surface-color)', padding: '2px 10px', borderRadius: '999px', border: '1px solid var(--border-color)', fontVariantNumeric: 'tabular-nums' }}>
                      {tikzCdnStats.totalCount} hình ({tikzCdnStats.svgCount} SVG, {tikzCdnStats.pngCount} PNG @2x) • {(tikzCdnStats.totalBytes / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  )}
                </div>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Hình TikZ được nén SVGO (hoặc PNG @2x cho hình nặng &gt; 120KB) và lưu chống trùng theo mã hash trên CDN, giúp học sinh xem đề ngay lập tức mà không cần chờ server biên dịch thức dậy.
                </p>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1, minWidth: '180px', fontSize: '0.84rem', padding: '0.55rem 0.9rem', justifyContent: 'center' }}
                    onClick={handleSyncAllTikzToCdn}
                    disabled={isTikzBusy}
                  >
                    <Zap size={15} strokeWidth={1.6} />
                    <span>{isTikzBusy ? 'Đang xử lý...' : 'Đồng Bộ Toàn Bộ Hình TikZ Lên CDN'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: '0.84rem', padding: '0.55rem 0.9rem' }}
                    onClick={handlePruneUnusedTikz}
                    disabled={isTikzBusy}
                  >
                    <Trash2 size={15} strokeWidth={1.6} />
                    <span>Dọn Hình Dư Thừa</span>
                  </button>
                </div>
                {tikzProgressMsg && (
                  <div style={{ fontSize: '0.8rem', color: tikzProgressMsg.startsWith('❌') || tikzProgressMsg.startsWith('⚠️') ? 'var(--danger-color)' : 'var(--secondary-color)', backgroundColor: tikzProgressMsg.startsWith('❌') || tikzProgressMsg.startsWith('⚠️') ? 'rgba(220, 38, 38, 0.08)' : 'rgba(21, 128, 61, 0.08)', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    {tikzProgressMsg}
                  </div>
                )}
              </div>
            </div>
          )}

          {isTeacher && activeTab === 'schedule' && (
            <TeachingSchedulePanel
              compact
              onOpenLandingSchedule={onOpenLandingSchedule}
            />
          )}

          {isTeacher && activeTab === 'latex' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%', minHeight: 0 }}>
              <div style={{ backgroundColor: 'rgba(21, 128, 61, 0.08)', border: '1px solid rgba(21, 128, 61, 0.25)', borderRadius: '8px', padding: '0.75rem 1rem', flexShrink: 0 }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--secondary-color)', lineHeight: 1.5, display: 'flex', gap: '0.5rem' }}>
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <strong>Preamble cho pdflatex:</strong> Các gói lệnh <code>\usepackage{'{{...}}'}</code>, <code>\usetikzlibrary{'{{...}}'}</code> hoặc <code>\input{'{{...}}'}</code> đặt tại đây sẽ được tự động chèn vào trước <code>{`\\begin{document}`}</code> khi biên dịch TikZ và Bảng biến thiên (tkz-tab).
                  </div>
                </div>
              </div>

              <div className="form-group" style={{ margin: 0, display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexShrink: 0 }}>
                  <label style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    Nội dung Preamble (LaTeX Header)
                  </label>
                  <button 
                    type="button" 
                    onClick={handleResetPreamble} 
                    className="btn btn-outline" 
                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', height: 'auto', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                    title="Khôi phục preamble chuẩn"
                  >
                    <RotateCcw size={12} /> Mặc định
                  </button>
                </div>
                <LatexCodeEditor
                  value={latexPreamble}
                  onChange={(e) => setLatexPreamble(e.target.value)}
                  placeholder="Nhập các gói \usepackage{...}, \usetikzlibrary{...} hoặc \input{...}"
                  minHeight="280px"
                  style={{ flex: 1, height: '100%' }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer" style={{ borderTop: '1px solid var(--border-color)', padding: '1rem 1.5rem', background: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <div>
            {saveSuccess && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--secondary-color)', fontSize: '0.85rem', fontWeight: 600 }}>
                <CheckCircle size={16} /> Đã lưu cấu hình thành công!
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
              Đóng
            </button>
            {activeTab !== 'schedule' && (
              <button type="button" className="btn btn-primary flex items-center gap-1.5" onClick={handleSave}>
                <Save size={16} /> Lưu Cấu Hình
              </button>
            )}
          </div>
        </div>
    </AnimatedPopup>
  );
};

export default SettingsModal;
