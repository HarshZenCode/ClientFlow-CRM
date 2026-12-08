import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/AuthContext.jsx';
import { LoadingRows } from '../components/ui/index.jsx';

export default function ProtectedRoute({ adminOnly = false }) {
  const { user, status, isAdmin } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <div className="p-8"><LoadingRows rows={6} /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
