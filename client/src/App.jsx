import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { Loading } from './components/States.jsx';
import { useAuth } from './lib/auth.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { DayPage } from './pages/DayPage.jsx';
import { HistoryPage } from './pages/HistoryPage.jsx';
import { SharingPage } from './pages/SharingPage.jsx';

// These two pull in the chart library, so they load only when opened.
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'));
const DoctorPage = lazy(() => import('./pages/DoctorPage.jsx'));

export function App() {
  const { user } = useAuth();
  if (user === undefined) return <Loading />;

  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        {!user && (
          <>
            <Route path="/register" element={<AuthPage key="register" isNew />} />
            <Route path="/login" element={<AuthPage key="login" />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        )}
        {user && (
          <Route element={<Layout />}>
            {user.role === 'doctor' ? (
              <Route index element={<DoctorPage />} />
            ) : (
              <>
                <Route index element={<DayPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/sharing" element={<SharingPage />} />
              </>
            )}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        )}
      </Routes>
    </Suspense>
  );
}
