import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Clock, MapPin, Monitor, Trash2, Plus } from 'lucide-react';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { usePermission } from '../hooks/usePermission';
import usersApi from '../api/users';
import rolesApi from '../api/roles';
import toast from 'react-hot-toast';
import './UserDetailPage.css';

export default function UserDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const canUpdate = usePermission('user_roles', 'create');

  const [user, setUser] = useState(null);
  const [userRoles, setUserRoles] = useState([]);
  const [allRoles, setAllRoles] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRoleModal, setShowRoleModal] = useState(false);

  useEffect(() => { loadUser(); }, [id]);

  const loadUser = async () => {
    try {
      setLoading(true);
      const [userRes, rolesRes, sessRes, allRolesRes] = await Promise.allSettled([
        usersApi.getById(id), usersApi.getUserRoles(id),
        usersApi.getUserSessions(id), rolesApi.list()
      ]);
      if (userRes.status === 'fulfilled') setUser(userRes.value.data?.data);
      if (rolesRes.status === 'fulfilled') setUserRoles(rolesRes.value.data?.data || []);
      if (sessRes.status === 'fulfilled') setSessions(sessRes.value.data?.data || []);
      if (allRolesRes.status === 'fulfilled') setAllRoles(allRolesRes.value.data?.data || []);
    } catch {
      // Demo data
      setUser({ id, first_name: 'John', last_name: 'Admin', email: 'admin@acme.adhikara.dev', status: 'active', created_at: '2025-01-15T00:00:00Z', last_login_at: new Date().toISOString() });
      setUserRoles([{ id: '1', name: 'admin', display_name: 'Admin' }]);
      setSessions([{ id: 's1', ip_address: '192.168.1.45', user_agent: 'Chrome/125 Windows', last_active_at: new Date().toISOString(), created_at: new Date(Date.now() - 3600000).toISOString() }]);
      setAllRoles([{ id: '1', display_name: 'Super Admin' }, { id: '2', display_name: 'Admin' }, { id: '3', display_name: 'Manager' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignRole = async (roleId) => {
    try {
      await usersApi.assignRole(id, roleId);
      toast.success('Role assigned');
      setShowRoleModal(false);
      loadUser();
    } catch (err) {
      toast.error('Failed to assign role');
    }
  };

  const handleRevokeRole = async (roleId) => {
    try {
      await usersApi.revokeRole(id, roleId);
      toast.success('Role revoked');
      loadUser();
    } catch {
      toast.error('Failed to revoke role');
    }
  };

  const getInitials = (u) => `${(u?.first_name || '')[0] || ''}${(u?.last_name || '')[0] || ''}`.toUpperCase();
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Never';
  const formatDateTime = (d) => d ? new Date(d).toLocaleString() : 'N/A';

  if (loading) return <LoadingSpinner />;
  if (!user) return <div>User not found</div>;

  return (
    <div className="user-detail-page">
      <button className="btn btn-ghost back-btn" onClick={() => navigate('/users')}>
        <ArrowLeft size={18} /> Back to Users
      </button>

      <div className="user-detail-grid animate-fade-in">
        <div className="card profile-card">
          <div className="profile-header">
            <div className="profile-avatar-lg">{getInitials(user)}</div>
            <h2>{user.first_name} {user.last_name}</h2>
            <p className="text-secondary">{user.email}</p>
            <Badge variant={user.status === 'active' ? 'success' : 'danger'}>{user.status}</Badge>
          </div>
          <div className="profile-details">
            <div className="detail-row"><span className="detail-label">Member since</span><span>{formatDate(user.created_at)}</span></div>
            <div className="detail-row"><span className="detail-label">Last login</span><span>{formatDate(user.last_login_at)}</span></div>
            <div className="detail-row"><span className="detail-label">User ID</span><span className="user-id-text">{user.id}</span></div>
          </div>
        </div>

        <div className="detail-right">
          <div className="card">
            <div className="section-header">
              <h3><Shield size={18} /> Assigned Roles</h3>
              {canUpdate && <button className="btn btn-sm btn-primary" onClick={() => setShowRoleModal(true)}><Plus size={14} /> Add Role</button>}
            </div>
            <div className="roles-list">
              {userRoles.length === 0 ? <p className="text-secondary">No roles assigned</p> : userRoles.map(role => (
                <div key={role.id} className="role-item">
                  <div className="role-info">
                    <Shield size={16} className="role-icon" />
                    <span className="role-name">{role.display_name || role.name}</span>
                  </div>
                  {canUpdate && (
                    <button className="btn-icon btn-sm-icon" onClick={() => handleRevokeRole(role.id)} title="Revoke role">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="section-header">
              <h3><Monitor size={18} /> Active Sessions</h3>
            </div>
            <div className="sessions-list">
              {sessions.length === 0 ? <p className="text-secondary">No active sessions</p> : sessions.map(session => (
                <div key={session.id} className="session-item">
                  <div className="session-info">
                    <Monitor size={16} />
                    <div>
                      <p className="session-agent">{session.user_agent || 'Unknown device'}</p>
                      <p className="session-meta"><MapPin size={12} /> {session.ip_address || 'Unknown'} · <Clock size={12} /> {formatDateTime(session.last_active_at)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Modal isOpen={showRoleModal} onClose={() => setShowRoleModal(false)} title="Assign Role">
        <div className="role-assign-list">
          {allRoles.filter(r => !userRoles.some(ur => ur.id === r.id)).map(role => (
            <button key={role.id} className="role-assign-item" onClick={() => handleAssignRole(role.id)}>
              <Shield size={16} />{role.display_name || role.name}<Plus size={14} className="assign-icon" />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
