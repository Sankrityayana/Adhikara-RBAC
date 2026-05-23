import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, MoreVertical, Eye, Edit, Trash2, Ban, CheckCircle, UserPlus } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import SearchInput from '../components/common/SearchInput';
import Pagination from '../components/common/Pagination';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { usePermission } from '../hooks/usePermission';
import usersApi from '../api/users';
import rolesApi from '../api/roles';
import toast from 'react-hot-toast';
import './UsersPage.css';

export default function UsersPage() {
  const navigate = useNavigate();
  const canCreate = usePermission('users', 'create');
  const canUpdate = usePermission('users', 'update');
  const canDelete = usePermission('users', 'delete');

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({ firstName: '', lastName: '', email: '', password: '', status: 'active' });
  const [activeDropdown, setActiveDropdown] = useState(null);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit, search };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (roleFilter !== 'all') params.role = roleFilter;
      const res = await usersApi.list(params);
      setUsers(res.data?.data || []);
      setTotal(res.data?.meta?.total || 0);
    } catch {
      // Use demo data on failure
      setUsers([
        { id: '1', first_name: 'Super', last_name: 'Admin', email: 'superadmin@acme.adhikara.dev', status: 'active', roles: [{ name: 'super_admin', display_name: 'Super Admin' }], last_login_at: new Date().toISOString(), created_at: '2025-01-01T00:00:00Z' },
        { id: '2', first_name: 'John', last_name: 'Admin', email: 'admin@acme.adhikara.dev', status: 'active', roles: [{ name: 'admin', display_name: 'Admin' }], last_login_at: new Date(Date.now() - 3600000).toISOString(), created_at: '2025-01-15T00:00:00Z' },
        { id: '3', first_name: 'Sarah', last_name: 'Manager', email: 'manager@acme.adhikara.dev', status: 'active', roles: [{ name: 'manager', display_name: 'Manager' }], last_login_at: new Date(Date.now() - 86400000).toISOString(), created_at: '2025-02-01T00:00:00Z' },
        { id: '4', first_name: 'Mike', last_name: 'Auditor', email: 'auditor@acme.adhikara.dev', status: 'active', roles: [{ name: 'auditor', display_name: 'Auditor' }], last_login_at: new Date(Date.now() - 7200000).toISOString(), created_at: '2025-02-10T00:00:00Z' },
        { id: '5', first_name: 'Jane', last_name: 'Viewer', email: 'viewer@acme.adhikara.dev', status: 'suspended', roles: [{ name: 'viewer', display_name: 'Viewer' }], last_login_at: null, created_at: '2025-03-01T00:00:00Z' },
      ]);
      setTotal(5);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, roleFilter]);

  const loadRoles = async () => {
    try {
      const res = await rolesApi.list();
      setRoles(res.data?.data || []);
    } catch {
      setRoles([
        { id: '1', name: 'super_admin', display_name: 'Super Admin' },
        { id: '2', name: 'admin', display_name: 'Admin' },
        { id: '3', name: 'manager', display_name: 'Manager' },
        { id: '4', name: 'auditor', display_name: 'Auditor' },
        { id: '5', name: 'viewer', display_name: 'Viewer' },
      ]);
    }
  };

  useEffect(() => { loadUsers(); loadRoles(); }, [loadUsers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await usersApi.create(formData);
      toast.success('User created successfully');
      setShowCreateModal(false);
      setFormData({ firstName: '', lastName: '', email: '', password: '', status: 'active' });
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    }
  };

  const handleStatusToggle = async (user) => {
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    try {
      await usersApi.updateStatus(user.id, newStatus);
      toast.success(`User ${newStatus === 'active' ? 'activated' : 'suspended'}`);
      loadUsers();
    } catch (err) {
      toast.error('Failed to update status');
    }
    setActiveDropdown(null);
  };

  const handleDelete = async () => {
    try {
      await usersApi.remove(selectedUser.id);
      toast.success('User deleted');
      setShowDeleteConfirm(false);
      setSelectedUser(null);
      loadUsers();
    } catch {
      toast.error('Failed to delete user');
    }
  };

  const getInitials = (user) => {
    return `${(user.first_name || '')[0] || ''}${(user.last_name || '')[0] || ''}`.toUpperCase();
  };

  const getRoleBadgeVariant = (roleName) => {
    const map = { super_admin: 'danger', admin: 'primary', manager: 'warning', auditor: 'info', viewer: 'neutral', member: 'success', team_lead: 'success' };
    return map[roleName] || 'neutral';
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Never';

  return (
    <div className="users-page">
      <div className="page-header animate-fade-in">
        <div>
          <h1>Users</h1>
          <p className="text-secondary">Manage user accounts and role assignments</p>
        </div>
        {canCreate && (
          <button id="btn-create-user" className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus size={18} /> Add User
          </button>
        )}
      </div>

      <div className="filters-bar card animate-slide-up">
        <SearchInput id="search-users" placeholder="Search users..." value={search} onChange={setSearch} />
        <select id="filter-status" className="input filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="pending">Pending</option>
        </select>
        <select id="filter-role" className="input filter-select" value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1); }}>
          <option value="all">All Roles</option>
          {roles.map(r => <option key={r.id} value={r.name}>{r.display_name}</option>)}
        </select>
      </div>

      <div className="card animate-slide-up" style={{ animationDelay: '0.1s' }}>
        {loading ? <LoadingSpinner /> : users.length === 0 ? (
          <EmptyState icon={<UserPlus size={48} />} title="No users found" description="Create a new user or adjust your filters" action={canCreate ? { label: 'Add User', onClick: () => setShowCreateModal(true) } : null} />
        ) : (
          <>
            <div className="users-table-wrapper">
              <table className="data-table" id="users-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Roles</th>
                    <th>Status</th>
                    <th>Last Login</th>
                    <th>Joined</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, idx) => (
                    <tr key={user.id} className="table-row-animate" style={{ animationDelay: `${idx * 0.03}s` }}>
                      <td>
                        <div className="user-cell" onClick={() => navigate(`/users/${user.id}`)} style={{ cursor: 'pointer' }}>
                          <div className="user-avatar">{getInitials(user)}</div>
                          <div>
                            <p className="user-name">{user.first_name} {user.last_name}</p>
                            <p className="user-email">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="role-badges">
                          {(user.roles || []).map(r => (
                            <Badge key={r.name} variant={getRoleBadgeVariant(r.name)} size="sm">{r.display_name || r.name}</Badge>
                          ))}
                        </div>
                      </td>
                      <td>
                        <Badge variant={user.status === 'active' ? 'success' : user.status === 'suspended' ? 'danger' : 'warning'}>
                          {user.status}
                        </Badge>
                      </td>
                      <td className="text-secondary">{formatDate(user.last_login_at)}</td>
                      <td className="text-secondary">{formatDate(user.created_at)}</td>
                      <td>
                        <div className="actions-cell">
                          <button className="btn-icon" onClick={() => setActiveDropdown(activeDropdown === user.id ? null : user.id)}>
                            <MoreVertical size={16} />
                          </button>
                          {activeDropdown === user.id && (
                            <div className="dropdown-menu">
                              <button onClick={() => { navigate(`/users/${user.id}`); setActiveDropdown(null); }}>
                                <Eye size={14} /> View
                              </button>
                              {canUpdate && (
                                <button onClick={() => handleStatusToggle(user)}>
                                  {user.status === 'active' ? <><Ban size={14} /> Suspend</> : <><CheckCircle size={14} /> Activate</>}
                                </button>
                              )}
                              {canDelete && (
                                <button className="danger" onClick={() => { setSelectedUser(user); setShowDeleteConfirm(true); setActiveDropdown(null); }}>
                                  <Trash2 size={14} /> Delete
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Create User Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create New User">
        <form onSubmit={handleCreate} className="modal-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="create-first-name">First Name</label>
              <input id="create-first-name" className="input" required value={formData.firstName} onChange={e => setFormData(p => ({ ...p, firstName: e.target.value }))} />
            </div>
            <div className="form-group">
              <label htmlFor="create-last-name">Last Name</label>
              <input id="create-last-name" className="input" required value={formData.lastName} onChange={e => setFormData(p => ({ ...p, lastName: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="create-email">Email</label>
            <input id="create-email" type="email" className="input" required value={formData.email} onChange={e => setFormData(p => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="form-group">
            <label htmlFor="create-password">Password</label>
            <input id="create-password" type="password" className="input" required minLength={8} value={formData.password} onChange={e => setFormData(p => ({ ...p, password: e.target.value }))} />
            <small className="form-hint">Min 8 chars, uppercase, lowercase, digit, special char</small>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setShowCreateModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create User</button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog isOpen={showDeleteConfirm} title="Delete User" message={`Are you sure you want to delete ${selectedUser?.first_name} ${selectedUser?.last_name}? This action cannot be undone.`} variant="danger" confirmText="Delete" onConfirm={handleDelete} onCancel={() => { setShowDeleteConfirm(false); setSelectedUser(null); }} />
    </div>
  );
}
