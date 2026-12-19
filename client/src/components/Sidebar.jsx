import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/authContext';
import './Sidebar.css';

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Assignments', path: '/assignments', icon: ClipboardList },
  { label: 'Study Planner', path: '/study-planner', icon: CalendarClock },
  { label: 'Internship Tracker', path: '/internships', icon: Briefcase },
  { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'Profile', path: '/profile', icon: User },
];

/**
 * Collapsible navigation sidebar for desktop and slide-over drawer on mobile/tablet.
 */
function Sidebar({ isCollapsed, onToggleCollapse, isMobileOpen, onCloseMobile }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogoutClick = () => {
    logout();
    onCloseMobile();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${isCollapsed ? 'is-collapsed' : ''} ${
          isMobileOpen ? 'is-mobile-open' : ''
        }`}
        aria-label="Primary Navigation"
      >
        <div className="sidebar-header">
          <NavLink
            to="/dashboard"
            className="sidebar-brand"
            onClick={onCloseMobile}
          >
            <span className="brand-badge">
              <GraduationCap size={20} />
            </span>
            {!isCollapsed && (
              <span className="brand-text">
                Student<strong>Hub</strong>
              </span>
            )}
          </NavLink>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>

          <button
            type="button"
            className="sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {!isCollapsed && <span className="sidebar-section-label">Workspace</span>}

          <ul className="sidebar-menu">
            {NAV_ITEMS.map(({ label, path, icon: Icon }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  onClick={onCloseMobile}
                  title={isCollapsed ? label : undefined}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'is-active' : ''}`
                  }
                >
                  <Icon size={19} className="sidebar-link-icon" />
                  {!isCollapsed && <span className="sidebar-link-label">{label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogoutClick}
            title={isCollapsed ? 'Logout' : undefined}
          >
            <LogOut size={19} className="sidebar-link-icon" />
            {!isCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
