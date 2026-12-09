import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { LoadingScreen } from '../components/LoadingScreen';

/** Sem sessão → manda para /login. Com sessão → renderiza a rota filha. */
export function ProtectedRoute() {
  const { session, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!session) return <Navigate to="/login" replace />;
  return <Outlet />;
}
