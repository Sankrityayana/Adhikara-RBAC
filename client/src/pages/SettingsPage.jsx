import { useState } from 'react';
import { User, Lock, Monitor, Building2, Save, Eye, EyeOff } from 'lucide-react';
import Badge from '../components/common/Badge';
import useAuthStore from '../stores/authStore';
import toast from 'react-hot-toast';
import './SettingsPage.css';

export default function SettingsPage() {
  const { user } = useAuthStore();
  const [profile, setProfile] = useState({ firstName: user?.firstName || 'John', lastName: user?.lastName || 'Admin' });
  const [passwords, setPasswords] = useState({ current: '', newPass: '', confirm: '' });
  const [showPasswords, setShowPasswords] = useState({ current: false, newPass: false, confirm: false });

  const handleProfileSave = (e) => {
    e.preventDefault();
    toast.success('Profile updated successfully');
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    if (passwords.newPass !== passwords.confirm) {
      toast.error('Passwords do not match');
      return;
    }
    if (passwords.newPass.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    toast.success('Password changed successfully');
    setPasswords({ current: '', newPass: '', confirm: '' });
  };

  const getPasswordStrength = (pass) => {
    if (!pass) return { level: 0, label: '', color: '' };
    let score = 0;
    if (pass.length >= 8) score++;
    if (pass.length >= 12) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    if (score <= 2) return { level: score, label: 'Weak', color: 'var(--danger)' };
    if (score <= 3) return { level: score, label: 'Fair', color: 'var(--warning)' };
    if (score <= 4) return { level: score, label: 'Strong', color: 'var(--success)' };
    return { level: score, label: 'Very Strong', color: 'var(--success)' };
  };

  const strength = getPasswordStrength(passwords.newPass);

  const demoSessions = [
    { id: '1', device: 'Chrome on Windows 11', ip: '192.168.1.45', lastActive: 'Active now', current: true },
    { id: '2', device: 'Firefox on macOS', ip: '10.0.0.23', lastActive: '2 hours ago', current: false },
    { id: '3', device: 'Mobile Safari on iPhone', ip: '192.168.1.80', lastActive: '1 day ago', current: false },
  ];

  return (
    <div className="settings-page">
      <div className="page-header animate-fade-in">
        <h1>Settings</h1>
        <p className="text-secondary">Manage your account and preferences</p>
      </div>

      <div className="settings-grid">
        <div className="card settings-card animate-slide-up">
          <div className="settings-section-header">
            <User size={18} /><h3>Profile Information</h3>
          </div>
          <form onSubmit={handleProfileSave} className="settings-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="settings-first-name">First Name</label>
                <input id="settings-first-name" className="input" value={profile.firstName} onChange={e => setProfile(p => ({ ...p, firstName: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="settings-last-name">Last Name</label>
                <input id="settings-last-name" className="input" value={profile.lastName} onChange={e => setProfile(p => ({ ...p, lastName: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label>Email</label>
              <input className="input" value={user?.email || 'admin@acme.sentinel.dev'} disabled />
              <small className="form-hint">Email cannot be changed</small>
            </div>
            <button type="submit" className="btn btn-primary"><Save size={16} /> Save Changes</button>
          </form>
        </div>

        <div className="card settings-card animate-slide-up" style={{ animationDelay: '0.05s' }}>
          <div className="settings-section-header">
            <Lock size={18} /><h3>Change Password</h3>
          </div>
          <form onSubmit={handlePasswordChange} className="settings-form">
            <div className="form-group">
              <label htmlFor="current-password">Current Password</label>
              <div className="password-input-wrapper">
                <input id="current-password" type={showPasswords.current ? 'text' : 'password'} className="input" required value={passwords.current} onChange={e => setPasswords(p => ({ ...p, current: e.target.value }))} />
                <button type="button" className="password-toggle" onClick={() => setShowPasswords(p => ({ ...p, current: !p.current }))}>
                  {showPasswords.current ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="new-password">New Password</label>
              <div className="password-input-wrapper">
                <input id="new-password" type={showPasswords.newPass ? 'text' : 'password'} className="input" required minLength={8} value={passwords.newPass} onChange={e => setPasswords(p => ({ ...p, newPass: e.target.value }))} />
                <button type="button" className="password-toggle" onClick={() => setShowPasswords(p => ({ ...p, newPass: !p.newPass }))}>
                  {showPasswords.newPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {passwords.newPass && (
                <div className="password-strength">
                  <div className="strength-bar">
                    <div className="strength-fill" style={{ width: `${(strength.level / 5) * 100}%`, background: strength.color }} />
                  </div>
                  <span className="strength-label" style={{ color: strength.color }}>{strength.label}</span>
                </div>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="confirm-password">Confirm New Password</label>
              <div className="password-input-wrapper">
                <input id="confirm-password" type={showPasswords.confirm ? 'text' : 'password'} className="input" required value={passwords.confirm} onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} />
                <button type="button" className="password-toggle" onClick={() => setShowPasswords(p => ({ ...p, confirm: !p.confirm }))}>
                  {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-primary"><Lock size={16} /> Change Password</button>
          </form>
        </div>

        <div className="card settings-card animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="settings-section-header">
            <Monitor size={18} /><h3>Active Sessions</h3>
          </div>
          <div className="sessions-list">
            {demoSessions.map(session => (
              <div key={session.id} className="session-row">
                <div className="session-info">
                  <Monitor size={16} />
                  <div>
                    <p className="session-device">{session.device} {session.current && <Badge variant="success" size="sm">Current</Badge>}</p>
                    <p className="session-meta">{session.ip} · {session.lastActive}</p>
                  </div>
                </div>
                {!session.current && <button className="btn btn-ghost btn-xs danger">Revoke</button>}
              </div>
            ))}
          </div>
        </div>

        <div className="card settings-card animate-slide-up" style={{ animationDelay: '0.15s' }}>
          <div className="settings-section-header">
            <Building2 size={18} /><h3>Tenant Information</h3>
          </div>
          <div className="tenant-info-grid">
            <div className="tenant-info-row"><span>Organization</span><strong>{user?.tenantName || 'Acme Corporation'}</strong></div>
            <div className="tenant-info-row"><span>Plan</span><Badge variant="primary">Free</Badge></div>
            <div className="tenant-info-row"><span>Members</span><strong>12</strong></div>
            <div className="tenant-info-row"><span>Tenant ID</span><code className="tenant-id">{user?.tenantId || 'acme'}</code></div>
          </div>
        </div>
      </div>
    </div>
  );
}
