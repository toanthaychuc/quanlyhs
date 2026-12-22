import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, LayoutGroup } from 'framer-motion';
import {
  Plus,
  X,
  Link as LinkIcon,
  Image as ImageIcon,
  Book,
  Edit,
  Trash2,
  Upload,
  Clipboard,
  Check,
  Folder,
  Bookmark,
  GraduationCap,
  BookOpen,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { useRole } from '../context/RoleContext';
import {
  getDocuments,
  getLocalDocuments,
  deleteDocument,
  saveDocument,
  subscribeToDocuments,
  uploadDocumentCoverToCdn,
} from '../services/documentService';
import { getSetting, saveSetting } from '../services/settingService';
import { getClasses } from '../services/classService';
import { createFocusVisibilityHandler } from '../utils/syncThrottle';
import AnimatedPopup from '../components/AnimatedPopup';
import './Documents.css';

const DEFAULT_CATEGORIES = [
  { id: 'grade-10', label: 'Lớp 10', icon: <GraduationCap size={18} />, isDefault: true },
  { id: 'grade-11', label: 'Lớp 11', icon: <GraduationCap size={18} />, isDefault: true },
  { id: 'grade-12', label: 'Lớp 12', icon: <GraduationCap size={18} />, isDefault: true },
  { id: 'handbook', label: 'Sổ tay', icon: <Bookmark size={18} />, isDefault: true },
];

const SUB_CATEGORIES = [
  { id: 'all', label: 'Tất cả' },
  { id: 'book', label: 'Tài liệu sách' },
  { id: 'topic', label: 'Tài liệu chuyên đề' },
];

const CUSTOM_CAT_STORAGE_KEY = 'edumanager_custom_doc_categories';

const loadCachedCustomCategories = () => {
  try {
    const saved = localStorage.getItem(CUSTOM_CAT_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error(e);
  }
  return [];
};

const Documents = () => {
  const { isTeacher, isStudent, currentStudentId } = useRole();
  const [activeCategory, setActiveCategory] = useState('grade-12');
  const [categories, setCategories] = useState(() => [
    ...DEFAULT_CATEGORIES,
    ...loadCachedCustomCategories(),
  ]);
  const [activeSubCategory, setActiveSubCategory] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const fileInputRef = useRef(null);
  const [pasteSuccess, setPasteSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [documents, setDocuments] = useState(() => getLocalDocuments());

  const saveCustomCategories = async (newCustomCats) => {
    try {
      localStorage.setItem(CUSTOM_CAT_STORAGE_KEY, JSON.stringify(newCustomCats));
    } catch {}
    setCategories([...DEFAULT_CATEGORIES, ...newCustomCats]);
    await saveSetting('custom_doc_categories', newCustomCats);
  };

  const handleAddCategory = async () => {
    const catName = window.prompt('Nhập tên nhóm tài liệu mới:');
    if (!catName || !catName.trim()) return;

    const newCat = {
      id: `custom-${Date.now()}`,
      label: catName.trim(),
      isDefault: false,
    };

    const currentCustom = categories.filter((c) => !c.isDefault);
    await saveCustomCategories([...currentCustom, newCat]);
  };

  const handleDeleteCategory = async (catId) => {
    if (
      window.confirm(
        'Bạn có chắc chắn muốn xóa nhóm này? Các tài liệu trong nhóm cũng sẽ không hiển thị nữa.'
      )
    ) {
      const currentCustom = categories.filter((c) => !c.isDefault && c.id !== catId);
      await saveCustomCategories(currentCustom);
      if (activeCategory === catId) {
        setActiveCategory('grade-12');
      }
    }
  };

  // Detect student grade automatically
  useEffect(() => {
    if (!isStudent || !currentStudentId) return undefined;
    let active = true;
    const findAndSetGrade = (classes) => {
      for (const cls of classes || []) {
        const found = cls.students?.find((s) => s.id === currentStudentId);
        if (found) {
          setActiveCategory(`grade-${cls.grade || '10'}`);
          return true;
        }
      }
      return false;
    };

    try {
      const saved =
        localStorage.getItem('edumanager_classes_data_v2') ||
        localStorage.getItem('edumanager_classes_data');
      if (saved && findAndSetGrade(JSON.parse(saved))) {
        return undefined;
      }
    } catch (e) {
      console.error(e);
    }

    getClasses().then((clsList) => {
      if (active) findAndSetGrade(clsList);
    });

    return () => {
      active = false;
    };
  }, [isStudent, currentStudentId]);

  const syncFromCloud = useCallback(async (isActive = () => true) => {
    try {
      const [freshDocs, freshCustomCats] = await Promise.all([
        getDocuments(true),
        getSetting('custom_doc_categories', null, true),
      ]);
      if (!isActive()) return null;
      if (Array.isArray(freshDocs)) {
        setDocuments(freshDocs);
      }
      if (Array.isArray(freshCustomCats)) {
        try {
          localStorage.setItem(CUSTOM_CAT_STORAGE_KEY, JSON.stringify(freshCustomCats));
        } catch {}
        setCategories([...DEFAULT_CATEGORIES, ...freshCustomCats]);
      }
      return freshDocs;
    } catch (err) {
      console.error('[Documents] syncFromCloud error:', err);
      return null;
    }
  }, []);

  // Load latest from Supabase on mount + Realtime subscription + focus/tab/polling fallback
  useEffect(() => {
    let active = true;
    syncFromCloud(() => active);

    const unsubscribe = subscribeToDocuments(() => {
      syncFromCloud(() => active);
    });

    const handleLocalDocEvent = () => {
      if (active) setDocuments(getLocalDocuments());
    };
    const handleVisibilityOrFocus = createFocusVisibilityHandler(() => {
      syncFromCloud(() => active);
    }, 60000);

    window.addEventListener('documents_updated', handleLocalDocEvent);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('documents_updated', handleLocalDocEvent);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [syncFromCloud]);

  const [newDoc, setNewDoc] = useState({
    title: '',
    category: 'grade-12',
    subCategory: 'book',
    subject: '',
    coverUrl: '',
    driveLink: '',
  });
  const [editId, setEditId] = useState(null);

  const handleAddDocument = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    if (!newDoc.title.trim() || !newDoc.driveLink.trim()) return;

    setIsSaving(true);
    setSaveError('');

    const existingDoc = editId ? documents.find((d) => String(d.id) === String(editId)) : null;
    const nowIso = new Date().toISOString();
    const docId = editId ? String(editId) : `doc_${Date.now()}`;
    let finalCoverUrl = newDoc.coverUrl || '';
    if (/^data:image\/(?:webp|png);base64,/i.test(finalCoverUrl)) {
      finalCoverUrl = await uploadDocumentCoverToCdn(finalCoverUrl, docId);
    }

    const docToSave = {
      ...newDoc,
      title: newDoc.title.trim(),
      subject: (newDoc.subject || '').trim(),
      driveLink: newDoc.driveLink.trim(),
      coverUrl: finalCoverUrl,
      id: docId,
      createdAt: existingDoc?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    try {
      const res = await saveDocument(docToSave);
      if (!res || !res.success) {
        const errMsg = res?.error || 'Không thể lưu lên máy chủ. Vui lòng thử lại.';
        setSaveError(errMsg);
        alert(`Lỗi khi đồng bộ tài liệu lên đám mây: ${errMsg}`);
        return;
      }

      const savedDoc = res.document || docToSave;
      setDocuments((prev) => {
        if (editId) {
          return prev.map((d) => (String(d.id) === String(editId) ? savedDoc : d));
        }
        return [savedDoc, ...prev.filter((d) => String(d.id) !== String(savedDoc.id))];
      });
      closeModal();
    } finally {
      setIsSaving(false);
    }
  };

  const openAddModal = () => {
    if (!isTeacher) return;
    setEditId(null);
    setSaveError('');
    setNewDoc({
      title: '',
      category: activeCategory,
      subCategory:
        activeCategory === 'handbook'
          ? 'handbook'
          : activeSubCategory === 'all'
            ? 'book'
            : activeSubCategory,
      subject: '',
      coverUrl: '',
      driveLink: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (e, doc) => {
    e.preventDefault();
    if (!isTeacher) return;
    setEditId(doc.id);
    setSaveError('');
    setNewDoc({
      title: doc.title || '',
      category: doc.category || 'grade-12',
      subCategory: doc.subCategory || 'book',
      subject: doc.subject || '',
      coverUrl: doc.coverUrl || '',
      driveLink: doc.driveLink || '',
    });
    setIsModalOpen(true);
  };

  const handleDeleteDocument = async (e, id) => {
    e.preventDefault();
    if (!isTeacher) return;
    if (window.confirm('Bạn có chắc chắn muốn xóa tài liệu này?')) {
      try {
        const res = await deleteDocument(id);
        if (res && !res.success) {
          alert('Lỗi khi xóa tài liệu trên máy chủ: ' + (res.error || 'Vui lòng thử lại.'));
          return;
        }
        setDocuments((prev) => prev.filter((doc) => String(doc.id) !== String(id)));
      } catch (err) {
        console.error('Lỗi khi xóa tài liệu:', err);
        alert('Không thể xóa tài liệu. Vui lòng thử lại.');
      }
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditId(null);
    setPasteSuccess(false);
    setSaveError('');
  };

  const compressImage = (file, callback) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 400;
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const webpUrl = canvas.toDataURL('image/webp', 0.78);
        const dataUrl = webpUrl.startsWith('data:image/webp')
          ? webpUrl
          : canvas.toDataURL('image/jpeg', 0.7);
        callback(dataUrl);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handlePasteImage = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = items[i].getAsFile();
        compressImage(blob, (compressedBase64) => {
          setNewDoc((prev) => ({ ...prev, coverUrl: compressedBase64 }));
          setPasteSuccess(true);
          setTimeout(() => setPasteSuccess(false), 2500);
        });
        break;
      }
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      compressImage(file, (compressedBase64) => {
        setNewDoc((prev) => ({ ...prev, coverUrl: compressedBase64 }));
      });
    }
  };

  const handleManualRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await syncFromCloud(() => true);
    } catch (err) {
      alert('Lỗi làm mới tài liệu: ' + (err.message || 'Vui lòng thử lại'));
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredDocuments = documents.filter((doc) => {
    if (doc.category !== activeCategory) return false;
    if (activeCategory !== 'handbook' && activeSubCategory !== 'all') {
      return doc.subCategory === activeSubCategory;
    }
    return true;
  });

  const getDocCountByCategory = (catId) => {
    return documents.filter((d) => d.category === catId).length;
  };

  const getBookCoverBackground = (doc) => {
    if (doc.coverUrl && doc.coverUrl.trim() !== '') {
      return `url("${doc.coverUrl}")`;
    }
    if (doc.category === 'handbook') {
      return 'linear-gradient(135deg, #0f766e 0%, #115e59 100%)';
    }
    if (doc.subCategory === 'topic') {
      return 'linear-gradient(135deg, #0369a1 0%, #1e40af 100%)';
    }
    return 'linear-gradient(135deg, #3f2a2b 0%, #9d5c63 100%)';
  };

  return (
    <div className="documents-page">
      <div className="documents-fixed-top">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="title-with-badge">
            <h1
              className="page-title"
              style={{
                fontSize: '1.75rem',
                fontWeight: 700,
                margin: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
              }}
            >
              <Folder className="text-primary" size={28} />
              THƯ VIỆN TÀI LIỆU
            </h1>
          </div>
        </div>

        {/* Nút thêm tài liệu chỉ hiện cho Giáo viên */}
        {isTeacher && (
          <button className="btn btn-primary" onClick={openAddModal}>
            <Plus size={20} />
            Thêm tài liệu
          </button>
        )}
      </div>

      {/* Main Category Tabs */}
      <div className="category-tabs-container">
        <LayoutGroup id="documents-category-tabs">
          <div className="category-tabs">
            {categories.map((cat) => {
              const isActiveCat = activeCategory === cat.id;
              return (
                <div key={cat.id} className="category-tab-wrapper">
                  <button
                    className={`category-tab ${isActiveCat ? 'active' : ''}`}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setActiveSubCategory('all');
                    }}
                  >
                    {isActiveCat && (
                      <motion.span
                        layoutId="documents-cat-pill"
                        className="category-tab-active-bg"
                        transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.78 }}
                      />
                    )}
                    {cat.icon || <Folder size={18} />}
                    <span>{cat.label}</span>
                    <span className="count-badge">{getDocCountByCategory(cat.id)}</span>
                  </button>
                  {isTeacher && !cat.isDefault && (
                    <button
                      className="delete-cat-btn"
                      onClick={() => handleDeleteCategory(cat.id)}
                      title="Xóa nhóm"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              );
            })}
            {isTeacher && (
              <button className="btn-add-cat" onClick={handleAddCategory}>
                <Plus size={16} /> Thêm nhóm
              </button>
            )}
            <button
              className="btn-add-cat"
              style={{ background: 'rgba(255,255,255,0.1)' }}
              onClick={handleManualRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw size={16} className={isRefreshing ? 'doc-spin' : ''} />{' '}
              {isRefreshing ? 'Đang tải...' : 'Làm mới'}
            </button>
          </div>
        </LayoutGroup>
      </div>
      </div>

      <div className="documents-scroll-body">
      {/* Sub Category Tabs */}
      {activeCategory !== 'handbook' && (
        <LayoutGroup id="documents-sub-pills">
          <div className="sub-category-pills">
            {SUB_CATEGORIES.map((sub) => {
              const isActiveSub = activeSubCategory === sub.id;
              return (
                <button
                  key={sub.id}
                  className={`sub-pill ${isActiveSub ? 'active' : ''}`}
                  onClick={() => setActiveSubCategory(sub.id)}
                >
                  {isActiveSub && (
                    <motion.span
                      layoutId="documents-sub-pill-bg"
                      className="sub-pill-active-bg"
                      transition={{ type: 'spring', stiffness: 440, damping: 34, mass: 0.74 }}
                    />
                  )}
                  <span>{sub.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      )}

      {/* Bookshelf */}
      {filteredDocuments.length > 0 ? (
        <div key={`${activeCategory}-${activeSubCategory}`} className="bookshelf tab-panel-smooth">
          {filteredDocuments.map((doc) => (
            <div key={doc.id} className="book-card card">
              {/* Vùng Bìa Sách Chính Diện */}
              <a
                href={doc.driveLink}
                target="_blank"
                rel="noopener noreferrer"
                className="book-cover-link"
                title={`Mở tài liệu: ${doc.title}`}
              >
                <div
                  className="book-cover-front"
                  style={{
                    backgroundImage: getBookCoverBackground(doc),
                  }}
                >
                  {!doc.coverUrl && (
                    <div className="default-cover-pattern">
                      <BookOpen size={44} className="default-cover-icon" />
                      <span className="default-cover-text">{doc.title}</span>
                    </div>
                  )}
                  <div className="book-cover-hover-overlay">
                    <span className="btn-open-doc">
                      <ExternalLink size={16} /> Mở đọc tài liệu
                    </span>
                  </div>
                </div>
              </a>

              {/* Thông tin tài liệu đặt phía dưới bìa sách */}
              <div className="book-info">
                <div className="book-tags">
                  <span className="book-badge">
                    {doc.subCategory === 'topic'
                      ? 'Chuyên đề'
                      : doc.subCategory === 'book'
                        ? 'Sách'
                        : 'Sổ tay'}
                  </span>
                  {doc.subject && <span className="book-subject-tag">{doc.subject}</span>}
                </div>
                <h3 className="book-title" title={doc.title}>
                  {doc.title}
                </h3>
              </div>

              {/* Nút Sửa & Xóa CHỈ hiển thị khi là Giáo viên */}
              {isTeacher && (
                <div className="book-actions-bar">
                  <button
                    className="btn-action edit-btn"
                    onClick={(e) => openEditModal(e, doc)}
                    title="Chỉnh sửa"
                  >
                    <Edit size={15} /> Sửa
                  </button>
                  <button
                    className="btn-action delete-btn"
                    onClick={(e) => handleDeleteDocument(e, doc.id)}
                    title="Xóa"
                  >
                    <Trash2 size={15} /> Xóa
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state card">
          <Folder size={48} className="empty-icon" />
          <h3>Chưa có tài liệu nào</h3>
          <p>
            Hiện chưa có tài liệu nào trong mục{' '}
            <strong>{categories.find((c) => c.id === activeCategory)?.label}</strong>
            {activeCategory !== 'handbook' &&
              activeSubCategory !== 'all' &&
              ` - ${SUB_CATEGORIES.find((s) => s.id === activeSubCategory)?.label}`}
            .
          </p>
          {isTeacher && (
            <button className="btn btn-primary" onClick={openAddModal}>
              <Plus size={18} /> Thêm tài liệu ngay
            </button>
          )}
        </div>
      )}
      </div>

      {/* Modal Thêm/Sửa Tài Liệu (Chỉ Giáo viên mới mở được) */}
      <AnimatedPopup
        isOpen={Boolean(isTeacher && isModalOpen)}
        onClose={closeModal}
        containerClassName="modal-content doc-form-modal"
        overlayProps={{ onPaste: handlePasteImage }}
      >
            <div className="modal-header">
              <h3>{editId ? 'Chỉnh sửa tài liệu' : 'Thêm tài liệu mới'}</h3>
              <button className="icon-btn" type="button" onClick={closeModal} disabled={isSaving}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddDocument} className="modal-form">
              {saveError && (
                <div
                  style={{
                    padding: '0.6rem 0.85rem',
                    borderRadius: '8px',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    fontSize: '0.85rem',
                    marginBottom: '0.75rem',
                  }}
                >
                  {saveError}
                </div>
              )}

              {/* Chọn Lớp / Danh mục */}
              <div className="form-row">
                <div className="form-group flex-1">
                  <label>
                    Khối lớp / Phân loại <span className="required">*</span>
                  </label>
                  <select
                    className="input select-input"
                    value={newDoc.category}
                    onChange={(e) => {
                      const cat = e.target.value;
                      setNewDoc((prev) => ({
                        ...prev,
                        category: cat,
                        subCategory:
                          cat === 'handbook'
                            ? 'handbook'
                            : prev.subCategory === 'handbook'
                              ? 'book'
                              : prev.subCategory,
                      }));
                    }}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                {newDoc.category !== 'handbook' && (
                  <div className="form-group flex-1">
                    <label>
                      Loại tài liệu <span className="required">*</span>
                    </label>
                    <select
                      className="input select-input"
                      value={newDoc.subCategory}
                      onChange={(e) => setNewDoc({ ...newDoc, subCategory: e.target.value })}
                    >
                      <option value="book">Tài liệu sách (SGK / SBT)</option>
                      <option value="topic">Tài liệu chuyên đề</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>
                  Tên tài liệu / Cuốn sách <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <Book size={18} className="input-icon" />
                  <input
                    type="text"
                    className="input with-icon"
                    placeholder="VD: Toán 12 Tập 1"
                    value={newDoc.title}
                    onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Mô tả ngắn / Chuyên đề nhỏ</label>
                <input
                  type="text"
                  className="input"
                  placeholder="VD: Toán học"
                  value={newDoc.subject}
                  onChange={(e) => setNewDoc({ ...newDoc, subject: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>
                  Link Google Drive <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <LinkIcon size={18} className="input-icon" />
                  <input
                    type="url"
                    className="input with-icon"
                    placeholder="https://drive.google.com/..."
                    value={newDoc.driveLink}
                    onChange={(e) => setNewDoc({ ...newDoc, driveLink: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Paste / Upload Image Area */}
              <div className="form-group">
                <label>Ảnh bìa cuốn sách (Tùy chọn)</label>

                <div
                  className={`image-drop-area ${newDoc.coverUrl ? 'has-image' : ''}`}
                  onPaste={handlePasteImage}
                  tabIndex="0"
                >
                  {newDoc.coverUrl ? (
                    <div className="cover-preview-container">
                      <img src={newDoc.coverUrl} alt="Cover preview" className="cover-preview-img" />
                      <div className="cover-preview-overlay">
                        <button
                          type="button"
                          className="btn-change-image"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload size={16} /> Đổi ảnh
                        </button>
                        <button
                          type="button"
                          className="btn-remove-image"
                          onClick={() => setNewDoc({ ...newDoc, coverUrl: '' })}
                        >
                          <Trash2 size={16} /> Xóa ảnh
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="paste-prompt" onClick={() => fileInputRef.current?.click()}>
                      <div className="paste-icon-group">
                        <Clipboard size={24} className="clipboard-icon" />
                        <Upload size={20} className="upload-icon" />
                      </div>
                      <p className="paste-main-text">
                        <strong>Bấm Ctrl + V</strong> để dán ảnh đã copy vào đây
                      </p>
                      <span className="paste-sub-text">hoặc click để tải ảnh từ máy tính</span>
                    </div>
                  )}
                </div>

                {pasteSuccess && (
                  <div className="paste-badge-success">
                    <Check size={14} /> Đã dán ảnh từ clipboard thành công!
                  </div>
                )}

                <div className="input-wrapper url-alt-wrapper">
                  <ImageIcon size={18} className="input-icon" />
                  <input
                    type="text"
                    className="input with-icon"
                    placeholder="Hoặc dán đường link ảnh URL (https://...)"
                    value={(newDoc.coverUrl || '').startsWith('data:image') ? '' : newDoc.coverUrl || ''}
                    onChange={(e) => setNewDoc({ ...newDoc, coverUrl: e.target.value })}
                  />
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  style={{ display: 'none' }}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={closeModal}
                  disabled={isSaving}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSaving}>
                  {isSaving
                    ? editId
                      ? 'Đang cập nhật...'
                      : 'Đang lưu...'
                    : editId
                      ? 'Cập nhật'
                      : 'Lưu tài liệu'}
                </button>
              </div>
            </form>
      </AnimatedPopup>
    </div>
  );
};

export default Documents;
