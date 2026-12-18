import React, { useState, useEffect, useRef } from 'react';
import { FileText, Plus, Trash2, ExternalLink, Save, X, Edit2, ClipboardList } from 'lucide-react';
import { useRole } from '../context/RoleContext';
import { getSetting, saveSetting, subscribeToSetting } from '../services/settingService';
import './Forms.css';

const Forms = () => {
  const { isTeacher } = useRole();
  const [forms, setForms] = useState(() => {
    const saved = localStorage.getItem('edumanager_forms');
    return saved ? JSON.parse(saved) : [];
  });
  const [editing, setEditing] = useState(false);
  const isEditingRef = useRef(false);
  const [tempForms, setTempForms] = useState([...forms]);

  // Load from Supabase + Realtime sync
  useEffect(() => {
    let active = true;
    const syncForms = async () => {
      try {
        const remoteForms = await getSetting('school_forms', [], true);
        if (active && Array.isArray(remoteForms) && !isEditingRef.current) {
          setForms(remoteForms);
          setTempForms(remoteForms);
          try { localStorage.setItem('edumanager_forms', JSON.stringify(remoteForms)); } catch {}
        }
      } catch (err) {
        console.error('getSetting cloud error:', err);
      }
    };

    getSetting('school_forms', [], false).then(localForms => {
      if (active && localForms && localForms.length > 0 && !isEditingRef.current) {
        setForms(localForms);
        setTempForms(localForms);
      }
    }).catch(err => console.error('getSetting local error:', err));

    syncForms();

    const unsub = subscribeToSetting('school_forms', () => {
      if (!isEditingRef.current) syncForms();
    });
    const handleVisible = () => {
      if (document.visibilityState === 'visible' && !isEditingRef.current) syncForms();
    };
    window.addEventListener('focus', handleVisible);
    document.addEventListener('visibilitychange', handleVisible);
    const pollId = setInterval(() => {
      if (!document.hidden && !isEditingRef.current) syncForms();
    }, 15000);

    return () => {
      active = false;
      unsub();
      window.removeEventListener('focus', handleVisible);
      document.removeEventListener('visibilitychange', handleVisible);
      clearInterval(pollId);
    };
  }, []);

  const handleEdit = () => {
    setEditing(true);
    isEditingRef.current = true;
    setTempForms([...forms]);
  };

  const handleSave = async () => {
    // Lọc bỏ những form trống (không có tên hoặc URL)
    const validForms = tempForms.filter(f => f.name.trim() !== '' && f.url.trim() !== '');

    const res = await saveSetting('school_forms', validForms);
    if (!res?.success) {
      alert(`⚠️ Không thể lưu biểu mẫu lên máy chủ: ${res?.error || 'Lỗi kết nối'}.\nVui lòng thử lại!`);
      return;
    }

    setForms(validForms);
    setTempForms(validForms);
    try { localStorage.setItem('edumanager_forms', JSON.stringify(validForms)); } catch {}
    setEditing(false);
    isEditingRef.current = false;
  };

  const handleCancel = () => {
    setTempForms([...forms]);
    setEditing(false);
    isEditingRef.current = false;
  };

  const addForm = () => {
    setTempForms([...tempForms, { id: Date.now().toString(), name: '', url: '' }]);
  };

  const updateForm = (id, field, value) => {
    setTempForms(tempForms.map(f => f.id === id ? { ...f, [field]: value } : f));
  };

  const deleteForm = (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa biểu mẫu này không?')) {
      setTempForms(tempForms.filter(f => f.id !== id));
    }
  };

  const displayForms = editing ? tempForms : forms;

  return (
    <div className="forms-page">
      <div className="forms-header">
        <div className="forms-title-area">
          <h1>
            <ClipboardList className="text-primary" size={28} />
            BIỂU MẪU & KHẢO SÁT
          </h1>

        </div>
        
        {isTeacher && !editing && (
          <button className="btn btn-primary" onClick={handleEdit}>
            <Edit2 size={16} /> Thêm biểu mẫu
          </button>
        )}
        {isTeacher && editing && (
          <div className="flex gap-2">
            <button className="btn btn-secondary" onClick={handleCancel}>
              <X size={16} /> Hủy
            </button>
            <button className="btn btn-primary" onClick={handleSave}>
              <Save size={16} /> Lưu thay đổi
            </button>
          </div>
        )}
      </div>

      <div className="forms-content">
        {displayForms.length === 0 && !editing ? (
          <div className="empty-state">
            <FileText size={48} className="empty-icon" />
            <p>Hiện chưa có biểu mẫu nào.</p>
          </div>
        ) : (
          <div className="forms-grid">
            {displayForms.map((form) => (
              <div key={form.id} className="form-card">
                {editing ? (
                  <div className="form-edit-fields">
                    <div className="form-group">
                      <label>Tên biểu mẫu</label>
                      <input 
                        type="text" 
                        value={form.name}
                        onChange={(e) => updateForm(form.id, 'name', e.target.value)}
                        placeholder="VD: Đơn xin nghỉ học"
                        className="input"
                      />
                    </div>
                    <div className="form-group">
                      <label>Đường dẫn (URL)</label>
                      <input 
                        type="url" 
                        value={form.url}
                        onChange={(e) => updateForm(form.id, 'url', e.target.value)}
                        placeholder="https://docs.google.com/forms/..."
                        className="input"
                      />
                    </div>
                    <button 
                      className="btn-delete-form"
                      onClick={() => deleteForm(form.id)}
                      title="Xóa biểu mẫu"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ) : (
                  <a href={form.url} target="_blank" rel="noopener noreferrer" className="form-view-card">
                    <div className="form-icon-wrapper">
                      <FileText size={24} color="var(--primary-color)" />
                    </div>
                    <div className="form-info">
                      <h3 className="form-name">{form.name}</h3>
                      <p className="form-desc">Bấm để điền biểu mẫu trực tuyến</p>
                    </div>
                    <div className="form-action">
                      <ExternalLink size={20} className="action-icon" />
                    </div>
                  </a>
                )}
              </div>
            ))}
          </div>
        )}

        {isTeacher && editing && (
          <button className="btn-add-form" onClick={addForm}>
            <Plus size={20} /> Thêm biểu mẫu mới
          </button>
        )}
      </div>
    </div>
  );
};

export default Forms;
