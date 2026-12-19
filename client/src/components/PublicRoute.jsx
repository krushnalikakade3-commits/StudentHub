import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import Loader from './Loader';

/**
 * Prevents authenticated users from returning to Login/Register pages.
 */
function PublicRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <Loader message="Checking your session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default PublicRoute;
