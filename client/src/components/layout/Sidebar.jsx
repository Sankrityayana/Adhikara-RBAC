import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Shield,
  Key,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import useUiStore from '../../stores/uiStore';
import useAuthStore from '../../stores/authStore';
import './Sidebar.css';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: null },
  { path: '/users', label: 'Users', icon: Users, permission: 'users:read' },
  { path: '/roles', label: 'Roles', icon: Shield, permission: 'roles:read' },
  { path: '/permissions', label: 'Permissions', icon: Key, permission: 'permissions:read' },
  { path: '/audit', label: 'Audit Logs', icon: FileText, permission: 'audit:read' },
  { path: '/settings', label: 'Settings', icon: Settings, permission: null },
];

function Sidebar() {
  const { sidebarCollapsed, collapseSidebar, sidebarOpen } = useUiStore();
  const { hasPermission, tenant } = useAuthStore();
  const location = useLocation();

  const filteredNav = navItems.filter((item) => {
    if (!item.permission) return true;
    const [resource, action] = item.permission.split(':');
    return hasPermission(resource, action);
  });

  return (
    <aside
      className={`sidebar ${sidebarCollapsed ? 'sidebar--collapsed' : ''} ${!sidebarOpen ? 'sidebar--hidden' : ''}`}
      id="app-sidebar"
    >
      <div className="sidebar__header">
        <div className="sidebar__logo">
          <div className="sidebar__logo-icon">
            <Shield size={24} strokeWidth={2.5} />
          </div>
          {!sidebarCollapsed && (
            <div className="sidebar__logo-text">
              <span className="sidebar__brand">Adhikara</span>
              <span className="sidebar__brand-sub">RBAC</span>
            </div>
          )}
        </div>
      </div>

      <nav className="sidebar__nav">
        {filteredNav.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || 
            (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
              id={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              title={sidebarCollapsed ? item.label : undefined}
            >
              <div className="sidebar__link-indicator" />
              <Icon size={20} />
              {!sidebarCollapsed && <span>{item.label}</span>}
              {isActive && !sidebarCollapsed && (
                <Sparkles size={14} className="sidebar__link-sparkle" />
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar__footer">
        {!sidebarCollapsed && tenant && (
          <div className="sidebar__tenant">
            <div className="sidebar__tenant-name">{tenant?.name || 'My Organization'}</div>
            <span className="badge badge--primary">{tenant?.plan || 'Pro'}</span>
          </div>
        )}
        <button
          className="sidebar__collapse-btn"
          onClick={collapseSidebar}
          id="sidebar-collapse-btn"
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
