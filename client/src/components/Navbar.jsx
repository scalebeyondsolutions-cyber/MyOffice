import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Settings, Home, LogOut, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from './Toast';
import { apiFetch } from '../api';
import Modal from './Modal';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { settings } = useSettings();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [showPwdModal, setShowPwdModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pwdForm, setPwdForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.new_password.length < 8) {
      addToast('New password must be at least 8 characters', 'error');
      return;
    }
    if (pwdForm.new_password !== pwdForm.confirm_password) {
      addToast('New password and confirm password do not match', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: pwdForm.current_password,
          new_password: pwdForm.new_password,
        }),
      });
      addToast('Password changed successfully', 'success');
      setShowPwdModal(false);
      setPwdForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const companyName = settings?.company_name || 'MyOffice';
  const userInitial = (user?.name || 'U').charAt(0).toUpperCase();
  const companyInitial = companyName.charAt(0).toUpperCase();

  return (
    <>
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
            title="Settings / Change Password"
            onClick={() => {
              setPwdForm({ current_password: '', new_password: '', confirm_password: '' });
              setShowPwdModal(true);
            }}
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

      {showPwdModal && (
        <Modal
          title="Settings — Change Password"
          onClose={() => setShowPwdModal(false)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowPwdModal(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="change-pwd-form"
                className="btn btn-primary"
                disabled={saving}
              >
                <KeyRound size={15} /> {saving ? 'Updating...' : 'Update Password'}
              </button>
            </>
          }
        >
          <form
            id="change-pwd-form"
            onSubmit={handleChangePassword}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div className="form-group">
              <label className="form-label">Current Password *</label>
              <input
                type="password"
                className="input"
                value={pwdForm.current_password}
                onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })}
                placeholder="Enter current password"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password * (min 8 characters)</label>
              <input
                type="password"
                className="input"
                value={pwdForm.new_password}
                onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
                placeholder="Enter new password"
                minLength={8}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password *</label>
              <input
                type="password"
                className="input"
                value={pwdForm.confirm_password}
                onChange={(e) => setPwdForm({ ...pwdForm, confirm_password: e.target.value })}
                placeholder="Re-enter new password"
                minLength={8}
                required
              />
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
