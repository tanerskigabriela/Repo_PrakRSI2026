import { useEffect, type ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { StallDetailPage } from './pages/StallDetailPage';
import { StallsPage } from './pages/StallsPage';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

function SessionSplash() {
  return (
    <div className="session-splash">
      <div className="session-splash__card">
        <span className="session-splash__mark" aria-hidden="true">
          K
        </span>
        <span className="spinner" aria-hidden="true" />
        <p>Memeriksa sesi...</p>
      </div>
    </div>
  );
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();

  if (status === 'loading') return <SessionSplash />;
  if (status === 'authenticated') return <Navigate to="/stalls" replace />;

  return <>{children}</>;
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div>
          <strong>Kantin Kampus</strong>
          <span> · Direktori warung kantin kampus</span>
        </div>
        <span>React + TypeScript · Fetch API · JWT</span>
      </div>
    </footer>
  );
}

function AppLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function AppRoutes() {
  const { status } = useAuth();

  if (status === 'loading') return <SessionSplash />;

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route
          path="/login"
          element={
            <GuestOnly>
              <LoginPage />
            </GuestOnly>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnly>
              <RegisterPage />
            </GuestOnly>
          }
        />

        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/stalls" replace />} />
          <Route path="/stalls" element={<StallsPage />} />
          <Route path="/stalls/:id" element={<StallDetailPage />} />
          <Route path="/audit-logs" element={<AuditLogsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
