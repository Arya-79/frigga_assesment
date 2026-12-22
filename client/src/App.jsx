import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { useAuth } from './context/AuthContext.jsx';
import ApplicationPage from './pages/ApplicationPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import FormPage from './pages/FormPage.jsx';

function PrivateRoutes() {
  const { user } = useAuth();
  return user ? <Layout><Outlet /></Layout> : <Navigate to="/login" replace />;
}

function PublicRoutes() {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <Outlet />;
}

export default function App() {
  const { ready } = useAuth();
  if (!ready) return <p className="page-message">Loading...</p>;

  return (
    <Routes>
      <Route element={<PublicRoutes />}>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      </Route>
      <Route element={<PrivateRoutes />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/applications/new" element={<FormPage key="new" />} />
        <Route path="/applications/:id" element={<ApplicationPage />} />
        <Route path="/applications/:id/edit" element={<FormPage key="edit" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
