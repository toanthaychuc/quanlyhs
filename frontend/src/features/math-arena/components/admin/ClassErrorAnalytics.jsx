import React, { useEffect, useState } from 'react';
import { BarChart3, Copy, Check, Link2 } from 'lucide-react';
import { getClasses } from '../../../../services/classService';
import { getAttemptsForUsers } from '../../services/arenaService';
import { ARENA_STAGES, CONTENT_FOCUS_OPTIONS, getErrorTagLabel } from '../../constants/arenaConfig';
import { getAllArenaTopics } from '../../constants/arenaCurriculum';

export default function ClassErrorAnalytics() {
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [attempts, setAttempts] = useState([]);

  const allTopics = getAllArenaTopics();
  const [assignTopicId, setAssignTopicId] = useState(allTopics[0]?.topicId || 'g12-b1');
  const [assignStage, setAssignStage] = useState(1);
  const [assignFocus, setAssignFocus] = useState('all');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getClasses(false)
      .then((list) => {
        const arr = Array.isArray(list) ? list : [];
        setClasses(arr);
        if (arr[0]?.id) setSelectedClassId(arr[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const cls = classes.find((c) => c.id === selectedClassId);
    const ids = (cls?.students || []).map((s) => s.id).filter(Boolean);
    if (ids.length === 0) {
      setAttempts([]);
      return;
    }
    getAttemptsForUsers(ids).then(setAttempts).catch(() => {});
  }, [classes, selectedClassId]);

  const wrongAttempts = attempts.filter((a) => !a.is_correct);
  const tagCounts = {};
  for (const att of wrongAttempts) {
    for (const tag of att.triggered_error_tags || []) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }
  }
  const topErrors = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  const shareUrl = `${window.location.origin}${window.location.pathname}#/arena?assign=${encodeURIComponent(
    assignTopicId
  )}&stage=${assignStage}&focus=${assignFocus}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="arena-analytics-grid">
      <div className="arena-panel-card">
        <div className="arena-panel-title-wrap">
          <Link2 size={19} />
          <div>
            <h4>Copy Link Giao bài nhanh 5 phút</h4>
            <p>Học sinh bấm link sẽ mở thẳng đúng chuyên đề & bậc Rank trên Math Arena.</p>
          </div>
        </div>

        <div className="arena-editor-grid-3">
          <div className="arena-form-field">
            <label>Chuyên đề</label>
            <select value={assignTopicId} onChange={(e) => setAssignTopicId(e.target.value)}>
              {allTopics.map((t) => (
                <option key={t.topicId} value={t.topicId}>
                  Lớp {t.grade} · {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="arena-form-field">
            <label>Bậc Rank</label>
            <select value={assignStage} onChange={(e) => setAssignStage(Number(e.target.value))}>
              {ARENA_STAGES.map((s) => (
                <option key={s.stage} value={s.stage}>
                  {s.stage}. {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="arena-form-field">
            <label>Bộ lọc nội dung</label>
            <select value={assignFocus} onChange={(e) => setAssignFocus(e.target.value)}>
              {CONTENT_FOCUS_OPTIONS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="arena-copy-link-row">
          <input type="text" readOnly value={shareUrl} />
          <button type="button" className="arena-btn-primary" onClick={handleCopy}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied ? 'Đã copy' : 'Copy Link'}</span>
          </button>
        </div>
      </div>

      <div className="arena-panel-card">
        <div className="arena-panel-header">
          <div className="arena-panel-title-wrap">
            <BarChart3 size={19} />
            <div>
              <h4>Thống kê Bẫy lỗi phổ biến theo Lớp</h4>
              <p>Phát hiện sớm các lỗi sai kinh điển (`error_tags`) cả lớp hay mắc.</p>
            </div>
          </div>

          <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {topErrors.length === 0 ? (
          <p className="arena-sub-instruction">
            Lớp này chưa ghi nhận lượt làm sai có gắn `error_tags` trên Math Arena.
          </p>
        ) : (
          <div className="arena-error-bars">
            {topErrors.map(([tag, count]) => {
              const max = topErrors[0][1] || 1;
              const pct = Math.round((count / max) * 100);
              return (
                <div key={tag} className="arena-error-bar-row">
                  <div className="arena-error-bar-labels">
                    <span>{getErrorTagLabel(tag)}</span>
                    <strong className="tabular-nums">{count} lượt sai</strong>
                  </div>
                  <div className="arena-mastery-bar-track">
                    <div className="arena-mastery-bar-fill is-danger" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
