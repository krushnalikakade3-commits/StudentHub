import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Menu, Search } from 'lucide-react';
import { useAuth } from '../context/authContext';
import './Navbar.css';

const getUserInitials = (fullName = '') => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/**
 * Top navigation bar displaying the active page title, search input,
 * notification popover, and authenticated student profile shortcut.
 */
function Navbar({ pageTitle, pageSubtitle, onOpenMobileMenu }) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);

  const displayName = user?.fullName || 'Student';
  const initials = getUserInitials(user?.fullName);

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="navbar-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className="navbar-heading">
          <h1 className="navbar-title">{pageTitle}</h1>
          {pageSubtitle && <p className="navbar-subtitle">{pageSubtitle}</p>}
        </div>
      </div>

      <div className="navbar-right">
        <label className="navbar-search" aria-label="Search workspace">
          <Search size={16} className="navbar-search-icon" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks, subjects..."
          />
        </label>

        <div className="navbar-notify-wrapper">
          <button
            type="button"
            className="navbar-icon-btn"
            onClick={() => setShowNotifications((prev) => !prev)}
            aria-label="Toggle notifications"
            aria-expanded={showNotifications}
          >
            <Bell size={19} />
            <span className="notify-dot" aria-hidden="true" />
          </button>

          {showNotifications && (
            <div className="navbar-popover" role="region" aria-label="Notifications">
              <div className="popover-header">Notifications</div>
              <p className="popover-empty">
                You are all caught up. Live deadline reminders will appear as assignments are connected.
              </p>
            </div>
          )}
        </div>

        <Link to="/profile" className="navbar-profile">
          <span className="profile-avatar">{initials}</span>
          <span className="profile-meta">
            <span className="profile-name">{displayName}</span>
            <span className="profile-role">{user?.email || 'Student Account'}</span>
          </span>
        </Link>
      </div>
    </header>
  );
}

export default Navbar;
