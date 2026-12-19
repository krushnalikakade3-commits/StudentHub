import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import Analytics from './pages/Analytics';
import Assignments from './pages/Assignments';
import Dashboard from './pages/Dashboard';
import InternshipTracker from './pages/InternshipTracker';
import Login from './pages/Login';
import Profile from './pages/Profile';
import Register from './pages/Register';
import StudyPlanner from './pages/StudyPlanner';
import './App.css';

function App() {
  return (
    <Routes>
      {/* Public Auth Routes (redirect to /dashboard if already logged in) */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Protected Workspace Routes (redirect to /login if unauthenticated) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/assignments" element={<Assignments />} />
          <Route path="/study-planner" element={<StudyPlanner />} />
          <Route path="/internships" element={<InternshipTracker />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
