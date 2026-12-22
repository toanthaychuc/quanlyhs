import React, { useState } from 'react';
import { UploadCloud, FileJson, Image as ImageIcon, CheckCircle2, X } from 'lucide-react';
import { normalizeArenaQuestion, upsertArenaQuestions, uploadArenaSvgAsset } from '../../services/arenaService';
import { convertExambankQuestionToArena } from '../../utils/exambankAdapter';

export default function JsonImportModal({ isOpen, onClose, onImported, teacherEmail }) {
  const [parsedList, setParsedList] = useState([]);
  const [targetStatus, setTargetStatus] = useState('draft');
  const [jsonFileName, setJsonFileName] = useState('');
  const [svgFiles, setSvgFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  if (!isOpen) return null;

  const handleJsonFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setJsonFileName(file.name);
    setStatusMsg('');
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      let normalized = [];

      // Tự nhận diện định dạng Exambank (qbank-data.json có categories + questions với content LaTeX)
      if (
        raw &&
        !Array.isArray(raw) &&
        Array.isArray(raw.categories) &&
        Array.isArray(raw.questions)
      ) {
        const bucketCount = {};
        for (const item of raw.questions) {
          if (!item || (item.content || '').includes('tikzpicture')) continue;
          const conv = convertExambankQuestionToArena(item, targetStatus);
          if (!conv) continue;
          const bKey = `${conv.topic_id}_${conv.stage}`;
          bucketCount[bKey] = (bucketCount[bKey] || 0) + 1;
          if (bucketCount[bKey] <= 6) {
            normalized.push(conv);
          }
          if (normalized.length >= 600) break;
        }
      } else {
        const arr = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.questions)
          ? raw.questions
          : Array.isArray(raw?.items)
          ? raw.items
          : [];
        normalized = arr.map(normalizeArenaQuestion).filter(Boolean);
      }

      setParsedList(normalized);
      if (normalized.length === 0) {
        setStatusMsg('Không tìm thấy câu hỏi hợp lệ trong file JSON.');
      }
    } catch (err) {
      setParsedList([]);
      setStatusMsg(`Lỗi đọc JSON: ${err.message}`);
    }
  };

  const handleSvgFiles = (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.name.toLowerCase().endsWith('.svg'));
    setSvgFiles(files);
  };

  const handleImport = async () => {
    setIsSubmitting(true);
    setStatusMsg('');
    try {
      let svgUploaded = 0;
      for (const file of svgFiles) {
        const res = await uploadArenaSvgAsset(file);
        if (res.success) svgUploaded += 1;
      }

      let importedCount = 0;
      if (parsedList.length > 0) {
        const toSave = parsedList.map((q) => ({ ...q, status: targetStatus }));
        const res = await upsertArenaQuestions(toSave, teacherEmail);
        importedCount = res.count || 0;
      }

      setStatusMsg(
        `Đã nạp thành công ${importedCount} câu (${targetStatus}) và tải lên ${svgUploaded} ảnh SVG.`
      );
      if (onImported) onImported();
    } catch (err) {
      setStatusMsg(`Lỗi nạp dữ liệu: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="arena-modal-backdrop" onClick={onClose}>
      <div className="arena-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="arena-modal-head">
          <div className="arena-panel-title-wrap">
            <FileJson size={20} />
            <h3>Import JSON (`seed_questions.json`) & Ảnh SVG TikZ</h3>
          </div>
          <button type="button" className="arena-player-icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="arena-modal-body">
          <div className="arena-import-zone">
            <label className="arena-upload-label">
              <FileJson size={18} />
              <span>{jsonFileName || 'Chọn file seed_questions.json từ batch_convert.py'}</span>
              <input type="file" accept=".json,application/json" onChange={handleJsonFile} hidden />
            </label>

            <label className="arena-upload-label">
              <ImageIcon size={18} />
              <span>
                {svgFiles.length > 0
                  ? `Đã chọn ${svgFiles.length} file .svg`
                  : 'Chọn các file .svg (từ output/assets_svg/) để đẩy lên CDN tikz-assets'}
              </span>
              <input type="file" accept=".svg,image/svg+xml" multiple onChange={handleSvgFiles} hidden />
            </label>
          </div>

          {parsedList.length > 0 && (
            <div className="arena-import-summary">
              <CheckCircle2 size={16} />
              <span>
                Đọc được <strong>{parsedList.length}</strong> câu hỏi hợp lệ.
              </span>
              <select value={targetStatus} onChange={(e) => setTargetStatus(e.target.value)}>
                <option value="draft">Nhập ở trạng thái Nháp (Draft để duyệt)</option>
                <option value="published">Xuất bản ngay (Published)</option>
              </select>
            </div>
          )}

          {statusMsg && <div className="arena-status-banner">{statusMsg}</div>}
        </div>

        <div className="arena-modal-foot">
          <button type="button" className="arena-btn-secondary" onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className="arena-btn-primary"
            disabled={isSubmitting || (parsedList.length === 0 && svgFiles.length === 0)}
            onClick={handleImport}
          >
            <UploadCloud size={16} />
            <span>{isSubmitting ? 'Đang nạp...' : 'Tiến hành Nạp dữ liệu'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
