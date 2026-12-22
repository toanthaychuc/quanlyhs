import React, { useState, useEffect, Suspense, lazy } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { RoleProvider } from './context/RoleContext';
import LogoIntroSplash from './components/LogoIntroSplash';
import MainLayout from './layout/MainLayout';
import Dashboard from './pages/Dashboard';
import Documents from './pages/Documents';
import Formulas from './pages/Formulas';
import MathEng from './pages/MathEng';
import InteractiveMaterials from './pages/InteractiveMaterials';
import Exams from './pages/Exams';
import Classes from './pages/Classes';
import Assignments from './pages/Assignments';
import Forum from './pages/Forum';
import Forms from './pages/Forms';
import Leaderboard from './pages/Leaderboard';
import MyRank from './pages/MyRank';

const MathArena = lazy(() => import('./pages/MathArena'));

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('App ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          background: '#0f172a',
          color: '#ffffff',
          textAlign: 'center',
          fontFamily: 'system-ui, sans-serif'
        }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.75rem', color: '#f87171' }}>
            ⚠️ Đã xảy ra lỗi tải trang
          </h2>
          <p style={{ color: '#94a3b8', maxWidth: '520px', marginBottom: '1.25rem', fontSize: '0.9rem', lineHeight: '1.5' }}>
            Hệ thống đang tải lại phiên bản mới nhất. Vui lòng bấm nút bên dưới để xóa bộ nhớ đệm và khôi phục:
          </p>

          {this.state.error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              borderRadius: '8px',
              padding: '0.85rem 1rem',
              color: '#fca5a5',
              fontSize: '0.82rem',
              maxWidth: '650px',
              width: '100%',
              margin: '0 auto 1.5rem auto',
              textAlign: 'left',
              wordBreak: 'break-word',
              fontFamily: 'Consolas, monospace',
              whiteSpace: 'pre-wrap'
            }}>
              <strong style={{ color: '#ef4444' }}>Chi tiết: </strong>
              {this.state.error.message || String(this.state.error)}
              {this.state.error.stack && (
                <div style={{ marginTop: '0.5rem', opacity: 0.7, fontSize: '0.75rem', maxHeight: '120px', overflowY: 'auto' }}>
                  {this.state.error.stack}
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              onClick={async () => {
                try {
                  // 1. Gỡ tất cả Service Worker (ngăn SW serve file cũ)
                  if ('serviceWorker' in navigator) {
                    const registrations = await navigator.serviceWorker.getRegistrations();
                    for (const reg of registrations) {
                      await reg.unregister();
                    }
                  }
                  // 2. Xóa tất cả Cache Storage (workbox precache + runtime cache)
                  if ('caches' in window) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map(k => caches.delete(k)));
                  }
                } catch {}
                // 3. Chuyển hướng với cache-bust để trình duyệt bỏ qua mọi cache cũ
                window.location.replace('/?_cb=' + Date.now() + '#/');
              }}
              style={{
                padding: '0.75rem 1.5rem',
                borderRadius: '8px',
                border: 'none',
                background: '#4f46e5',
                color: '#ffffff',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              🔄 Tải Lại & Xóa Cache Mới
            </button>

            <button
              onClick={async () => {
                try {
                  localStorage.clear();
                  sessionStorage.clear();
                  if ('serviceWorker' in navigator) {
                    const registrations = await navigator.serviceWorker.getRegistrations();
                    for (const reg of registrations) {
                      await reg.unregister();
                    }
                  }
                  if ('caches' in window) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map(k => caches.delete(k)));
                  }
                } catch {}
                window.location.replace('/?_cb=' + Date.now() + '#/');
              }}
              style={{
                padding: '0.75rem 1.25rem',
                borderRadius: '8px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                background: 'transparent',
                color: '#94a3b8',
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              🧹 Khôi Phục Toàn Bộ
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('studentView=')) {
      return false;
    }
    return true;
  });
  const [isRadiating, setIsRadiating] = useState(false);
  const [isReplaySplash, setIsReplaySplash] = useState(false);

  useEffect(() => {
    const handleReplayIntro = () => {
      setIsRadiating(false);
      setIsReplaySplash(true);
      setShowSplash(true);
    };
    window.addEventListener('play_logo_intro', handleReplayIntro);
    return () => window.removeEventListener('play_logo_intro', handleReplayIntro);
  }, []);

  return (
    <ErrorBoundary>
      {showSplash && (
        <LogoIntroSplash
          isReplay={isReplaySplash}
          onRadiate={() => setIsRadiating(true)}
          onFinish={() => {
            setShowSplash(false);
            setIsRadiating(false);
            setIsReplaySplash(false);
          }}
        />
      )}
      <div 
        style={{
          width: '100%',
          height: '100%',
          opacity: showSplash && !isRadiating ? 0 : 1,
          transform: showSplash && !isRadiating ? 'scale3d(0.97, 0.97, 1) translateZ(0)' : 'scale3d(1, 1, 1) translateZ(0)',
          willChange: showSplash ? 'transform, opacity' : 'auto',
          transition: 'opacity 0.58s cubic-bezier(0.22, 1, 0.36, 1), transform 0.58s cubic-bezier(0.22, 1, 0.36, 1)',
          pointerEvents: showSplash ? 'none' : 'auto'
        }}
      >
        <RoleProvider>
          <Router>
            <Routes>
              <Route path="/" element={<MainLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="classes" element={<Classes />} />
                <Route path="assignments" element={<Assignments />} />
                <Route
                  path="arena"
                  element={
                    <Suspense fallback={<div style={{ padding: '2rem', color: 'var(--text-secondary)' }}>Đang tải Math Arena...</div>}>
                      <MathArena />
                    </Suspense>
                  }
                />
                <Route path="documents" element={<Documents />} />
                <Route path="interactive" element={<InteractiveMaterials />} />
                <Route path="formulas" element={<Formulas />} />
                <Route path="math-eng" element={<MathEng />} />
                <Route path="exams" element={<Exams />} />
                <Route path="forum" element={<Forum />} />
                <Route path="forms" element={<Forms />} />
                <Route path="leaderboard" element={<Leaderboard />} />
                <Route path="my-rank" element={<MyRank />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </Router>
        </RoleProvider>
      </div>
    </ErrorBoundary>
  );
}

export default App;
