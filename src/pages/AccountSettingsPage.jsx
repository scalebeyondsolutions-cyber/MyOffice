import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Save } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ImageUploader from '../components/ImageUploader.jsx';

export default function AccountSettingsPage() {
  const { user, updateUserProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [profileImage, setProfileImage] = useState(user?.profile_image || null);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      const res = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ full_name: fullName, profile_image: profileImage }),
      });
      updateUserProfile({ full_name: res.full_name, profile_image: res.profile_image });
      setProfileMsg('Profile photo and details updated successfully.');
    } catch (err) {
      setProfileErr(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    if (newPassword !== confirmPassword) {
      setPwdErr('New password and confirm password do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await apiRequest('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      setPwdMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwdErr(err.message);
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Account Settings</h1>
          <p className="page-subtitle">Update your profile photo and change your password</p>
        </div>
      </div>

      <div className="form-grid" style={{ alignItems: 'start' }}>
        <form onSubmit={handleSaveProfile} className="card">
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Profile</h3>
            {profileErr && <div className="alert alert-error">{profileErr}</div>}
            {profileMsg && <div className="alert alert-success">{profileMsg}</div>}

            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-control" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>

            <ImageUploader
              label="Profile Photo"
              value={profileImage}
              onChange={setProfileImage}
              maxMb={5}
            />

            <div>
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                <Save size={15} /> {savingProfile ? 'Saving...' : 'Update Profile'}
              </button>
            </div>
          </div>
        </form>

        <form onSubmit={handleChangePassword} className="card">
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>Change Password</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowPwd((s) => !s)}
              >
                {showPwd ? <EyeOff size={14} /> : <Eye size={14} />} {showPwd ? 'Hide' : 'Show'}
              </button>
            </div>
            {pwdErr && <div className="alert alert-error">{pwdErr}</div>}
            {pwdMsg && <div className="alert alert-success">{pwdMsg}</div>}

            <div className="form-group">
              <label className="form-label">Current Password *</label>
              <input
                type={showPwd ? 'text' : 'password'}
                className="form-control"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password *</label>
              <input
                type={showPwd ? 'text' : 'password'}
                className="form-control"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password *</label>
              <input
                type={showPwd ? 'text' : 'password'}
                className="form-control"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={savingPwd}>
                <KeyRound size={15} /> {savingPwd ? 'Updating...' : 'Change Password'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
