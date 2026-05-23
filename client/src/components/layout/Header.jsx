import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  ChevronRight,
  User,
  Settings,
  LogOut,
  Menu,
} from 'lucide-react';
import useUiStore from '../../stores/uiStore';
import useAuthStore from '../../stores/authStore';
import './Header.css';

function Header() {
  const { breadcrumbs, toggleSidebar } = useUiStore();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getInitials = (u) => {
    if (!u) return '?';
    const first = u.firstName || u.name?.split(' ')[0] || '';
    const last = u.lastName || u.name?.split(' ')[1] || '';
    return `${first[0] || ''}${last[0] || ''}`.toUpperCase() || u.email?.[0]?.toUpperCase() || '?';
  };

  return (
    <header className="header" id="app-header">
      <div className="header__left">
        <button
          className="header__menu-btn btn btn--ghost btn--icon"
          onClick={toggleSidebar}
          id="header-menu-btn"
          title="Toggle sidebar"
        >
          <Menu size={20} />
        </button>
        <nav className="header__breadcrumbs" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, i) => (
            <span key={i} className="header__breadcrumb-item">
              {i > 0 && <ChevronRight size={14} className="header__breadcrumb-sep" />}
              <span className={i === breadcrumbs.length - 1 ? 'header__breadcrumb--active' : ''}>
                {crumb.label}
              </span>
            </span>
          ))}
        </nav>
      </div>

      <div className="header__right">
        <div className="header__search">
          <Search size={16} className="header__search-icon" />
          <input
            type="text"
            placeholder="Search..."
            className="header__search-input"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            id="global-search-input"
          />
        </div>

        <button className="header__notification-btn btn btn--ghost btn--icon" id="notification-btn" title="Notifications">
          <Bell size={20} />
          <span className="header__notification-dot" />
        </button>

        <div className="header__user-menu dropdown" ref={dropdownRef}>
          <button
            className="header__user-btn"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            id="user-menu-btn"
          >
            <div className="avatar avatar--sm">
              {getInitials(user)}
            </div>
            {user && (
              <span className="header__user-name">
                {user.firstName || user.name?.split(' ')[0] || user.email}
              </span>
            )}
          </button>

          {dropdownOpen && (
            <div className="dropdown-menu" id="user-dropdown-menu">
              <div className="header__dropdown-user">
                <div className="avatar">{getInitials(user)}</div>
                <div>
                  <div className="header__dropdown-name">
                    {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : user?.name || user?.email}
                  </div>
                  <div className="header__dropdown-email">{user?.email}</div>
                </div>
              </div>
              <div className="dropdown-divider" />
              <button
                className="dropdown-item"
                onClick={() => { navigate('/settings'); setDropdownOpen(false); }}
                id="dropdown-profile"
              >
                <User size={16} />
                <span>Profile</span>
              </button>
              <button
                className="dropdown-item"
                onClick={() => { navigate('/settings'); setDropdownOpen(false); }}
                id="dropdown-settings"
              >
                <Settings size={16} />
                <span>Settings</span>
              </button>
              <div className="dropdown-divider" />
              <button
                className="dropdown-item dropdown-item--danger"
                onClick={handleLogout}
                id="dropdown-logout"
              >
                <LogOut size={16} />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
