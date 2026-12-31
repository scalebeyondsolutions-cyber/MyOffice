import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Settings, Home, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const companyName = settings?.company_name || 'MyOffice';
  const userInitial = (user?.name || 'U').charAt(0).toUpperCase();
  const companyInitial = companyName.charAt(0).toUpperCase();

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="navbar-brand"
          style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          onClick={() => navigate('/')}
        >
          {settings?.logo ? (
            <img
              src={settings.logo}
              alt={companyName}
              className="navbar-logo"
              style={{ width: 20, height: 20, borderRadius: '50%' }}
            />
          ) : (
            <span
              className="navbar-logo"
              style={{ width: 20, height: 20, borderRadius: '50%' }}
            >
              {companyInitial}
            </span>
          )}
          <span>{companyName}</span>
        </button>
      </div>

      <div className="navbar-right">
        <div className="navbar-user" title={user?.role_name || ''}>
          <span>{user?.name || 'User'}</span>
          {user?.profile_image ? (
            <img
              src={user.profile_image}
              alt={user?.name}
              className="navbar-avatar"
              style={{ width: 20, height: 20, borderRadius: '50%' }}
            />
          ) : (
            <span
              className="navbar-avatar"
              style={{ width: 20, height: 20, borderRadius: '50%' }}
            >
              {userInitial}
            </span>
          )}
        </div>

        <button
          type="button"
          className="icon-btn"
          title="Notifications"
          onClick={() => navigate('/portal/notification')}
        >
          <Bell size={18} />
        </button>

        <button
          type="button"
          className="icon-btn"
          title="App Settings"
          onClick={() => navigate('/system/app-settings')}
        >
          <Settings size={18} />
        </button>

        <button
          type="button"
          className="icon-btn"
          title="Home / Dashboard"
          onClick={() => navigate('/')}
        >
          <Home size={18} />
        </button>

        <button
          type="button"
          className="icon-btn danger"
          title="Logout"
          onClick={handleLogout}
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
