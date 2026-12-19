import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import './DashboardLayout.css';

const ROUTE_META = {
  '/dashboard': {
    title: 'Dashboard',
    subtitle: 'Your academic overview at a glance',
  },
  '/assignments': {
    title: 'Assignments',
    subtitle: 'Manage coursework, priorities, and due dates',
  },
  '/study-planner': {
    title: 'Study Planner',
    subtitle: 'Plan daily study sessions and track focus goals',
  },
  '/internships': {
    title: 'Internship Tracker',
    subtitle: 'Organize applications, interviews, and notes',
  },
  '/analytics': {
    title: 'Analytics',
    subtitle: 'Monitor study hours and assignment completion trends',
  },
  '/profile': {
    title: 'Profile',
    subtitle: 'Manage your student account and preferences',
  },
};

/**
 * Shared responsive shell combining Sidebar, Navbar, and routed page content.
 */
function DashboardLayout() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { pathname } = useLocation();

  const currentMeta = ROUTE_META[pathname] || {
    title: 'StudentHub',
    subtitle: 'Student Productivity Platform',
  };

  return (
    <div className={`app-shell ${isCollapsed ? 'is-sidebar-collapsed' : ''}`}>
      <Sidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className="app-main">
        <Navbar
          pageTitle={currentMeta.title}
          pageSubtitle={currentMeta.subtitle}
          onOpenMobileMenu={() => setIsMobileOpen(true)}
        />

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
