import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Globe, MonitorPlay, Mail, Edit2, Save, X, ExternalLink } from 'lucide-react';
import { useRole } from '../context/RoleContext';
import { getSetting, saveSetting, subscribeToSetting } from '../services/settingService';
import './Forum.css';

const DEFAULT_LINKS = {
  zalo: 'https://zalo.me/0859679132',
  facebook: 'https://facebook.com/lchwcs37',
  youtube: 'https://youtube.com/@toanthaychuc',
  email: 'mailto:lecongchuc02@gmail.com'
};

const Forum = () => {
  const { isTeacher } = useRole();
  const [links, setLinks] = useState(() => {
    const saved = localStorage.getItem('edumanager_social_links');
    return saved ? JSON.parse(saved) : DEFAULT_LINKS;
  });

  const [editing, setEditing] = useState(false);
  const isEditingRef = useRef(false);
  const [tempLinks, setTempLinks] = useState({ ...links });

  // Tải liên kết mới nhất từ Supabase + Realtime sync
  useEffect(() => {
    let active = true;
    const syncLinks = async () => {
      try {
        const remoteLinks = await getSetting('social_links', DEFAULT_LINKS, true);
        if (active && remoteLinks && !isEditingRef.current) {
          setLinks(remoteLinks);
          setTempLinks(remoteLinks);
          try { localStorage.setItem('edumanager_social_links', JSON.stringify(remoteLinks)); } catch {}
        }
      } catch (err) {
        console.error('getSetting cloud error:', err);
      }
    };

    getSetting('social_links', DEFAULT_LINKS, false).then(localLinks => {
      if (active && localLinks && !isEditingRef.current) {
        setLinks(localLinks);
        setTempLinks(localLinks);
      }
    }).catch(err => console.error('getSetting local error:', err));

    syncLinks();

    const unsub = subscribeToSetting('social_links', () => {
      if (!isEditingRef.current) syncLinks();
    });
    const handleVisible = () => {
      if (document.visibilityState === 'visible' && !isEditingRef.current) syncLinks();
    };
    window.addEventListener('focus', handleVisible);
    document.addEventListener('visibilitychange', handleVisible);
    const pollId = setInterval(() => {
      if (!document.hidden && !isEditingRef.current) syncLinks();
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
  };

  const handleSave = async () => {
    const res = await saveSetting('social_links', tempLinks);
    if (!res?.success) {
      alert(`⚠️ Không thể lưu liên kết lên máy chủ: ${res?.error || 'Lỗi kết nối'}.\nVui lòng thử lại!`);
      return;
    }

    setLinks(tempLinks);
    try { localStorage.setItem('edumanager_social_links', JSON.stringify(tempLinks)); } catch {}
    setEditing(false);
    isEditingRef.current = false;
  };

  const handleCancel = () => {
    setTempLinks({ ...links });
    setEditing(false);
    isEditingRef.current = false;
  };

  return (
    <div className="forum-page">
      <div className="forum-header">
        <div className="forum-title-area">
          <h1>
            <MessageSquare className="text-primary" size={28} />
            HỎI ĐÁP & LIÊN HỆ
          </h1>

        </div>
        {isTeacher && !editing && (
          <button className="btn btn-primary" onClick={handleEdit}>
            <Edit2 size={16} /> Chỉnh sửa liên kết
          </button>
        )}
        {isTeacher && editing && (
          <div className="flex gap-2">
            <button className="btn btn-secondary" onClick={handleCancel}>
              <X size={16} /> Hủy
            </button>
            <button className="btn btn-primary" onClick={handleSave}>
              <Save size={16} /> Lưu lại
            </button>
          </div>
        )}
      </div>

      <div className="forum-scroll-body">
      <div className="social-cards-grid">
        {/* Zalo */}
        <div className="social-card zalo">
          <div className="social-icon">
            <MessageSquare size={32} />
          </div>
          <div className="social-info">
            <h3>Zalo</h3>
            {editing && isTeacher ? (
              <input
                type="text"
                className="input"
                value={tempLinks.zalo}
                onChange={e => setTempLinks({ ...tempLinks, zalo: e.target.value })}
                placeholder="Nhập link Zalo (vd: https://zalo.me/...)"
              />
            ) : (
              <a href={links.zalo} target="_blank" rel="noreferrer" className="social-link">
                Kết nối qua Zalo <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>

        {/* Facebook */}
        <div className="social-card facebook">
          <div className="social-icon">
            <Globe size={32} />
          </div>
          <div className="social-info">
            <h3>Facebook</h3>
            {editing && isTeacher ? (
              <input
                type="text"
                className="input"
                value={tempLinks.facebook}
                onChange={e => setTempLinks({ ...tempLinks, facebook: e.target.value })}
                placeholder="Nhập link Facebook"
              />
            ) : (
              <a href={links.facebook} target="_blank" rel="noreferrer" className="social-link">
                Theo dõi Facebook <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>

        {/* YouTube */}
        <div className="social-card youtube">
          <div className="social-icon">
            <MonitorPlay size={32} />
          </div>
          <div className="social-info">
            <h3>YouTube</h3>
            {editing && isTeacher ? (
              <input
                type="text"
                className="input"
                value={tempLinks.youtube}
                onChange={e => setTempLinks({ ...tempLinks, youtube: e.target.value })}
                placeholder="Nhập link YouTube"
              />
            ) : (
              <a href={links.youtube} target="_blank" rel="noreferrer" className="social-link">
                Xem video bài giảng <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>

        {/* Email */}
        <div className="social-card email">
          <div className="social-icon">
            <Mail size={32} />
          </div>
          <div className="social-info">
            <h3>Email</h3>
            {editing && isTeacher ? (
              <input
                type="text"
                className="input"
                value={tempLinks.email}
                onChange={e => setTempLinks({ ...tempLinks, email: e.target.value })}
                placeholder="Nhập Email (vd: mailto:...)"
              />
            ) : (
              <a href={links.email} target="_blank" rel="noreferrer" className="social-link">
                Gửi Email <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default Forum;
