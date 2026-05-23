import { useState, useEffect } from 'react';
import { Plus, Shield, ChevronRight, Users, Key, Edit, Trash2 } from 'lucide-react';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { usePermission } from '../hooks/usePermission';
import rolesApi from '../api/roles';
import toast from 'react-hot-toast';
import './RolesPage.css';

export default function RolesPage() {
  const canCreate = usePermission('roles', 'create');
  const canUpdate = usePermission('roles', 'update');
  const canDelete = usePermission('roles', 'delete');

  const [roles, setRoles] = useState([]);
  const [hierarchy, setHierarchy] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('grid');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [expandedRole, setExpandedRole] = useState(null);
  const [formData, setFormData] = useState({ name: '', displayName: '', description: '', parentRoleId: '' });

  useEffect(() => { loadRoles(); }, []);

  const loadRoles = async () => {
    try {
      setLoading(true);
      const [rolesRes, hierRes] = await Promise.allSettled([rolesApi.list(), rolesApi.getHierarchy()]);
      if (rolesRes.status === 'fulfilled') setRoles(rolesRes.value.data?.data || []);
      if (hierRes.status === 'fulfilled') setHierarchy(hierRes.value.data?.data || []);
    } catch {
      setRoles([
        { id: '1', name: 'super_admin', display_name: 'Super Admin', description: 'Full system access', is_system: true, parent_role_id: null, user_count: 1, permission_count: 22 },
        { id: '2', name: 'admin', display_name: 'Admin', description: 'Organization administration', is_system: true, parent_role_id: null, user_count: 2, permission_count: 18 },
        { id: '3', name: 'manager', display_name: 'Manager', description: 'Team management and oversight', parent_role_id: '2', user_count: 3, permission_count: 10 },
        { id: '4', name: 'team_lead', display_name: 'Team Lead', description: 'Team leadership', parent_role_id: '3', user_count: 4, permission_count: 7 },
        { id: '5', name: 'member', display_name: 'Member', description: 'Standard team member', parent_role_id: '4', user_count: 8, permission_count: 5 },
        { id: '6', name: 'auditor', display_name: 'Auditor', description: 'Audit and compliance access', parent_role_id: null, user_count: 1, permission_count: 4 },
        { id: '7', name: 'viewer', display_name: 'Viewer', description: 'Read-only access', is_default: true, parent_role_id: null, user_count: 3, permission_count: 3 },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await rolesApi.create(formData);
      toast.success('Role created');
      setShowCreateModal(false);
      setFormData({ name: '', displayName: '', description: '', parentRoleId: '' });
      loadRoles();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create role');
    }
  };

  const handleDelete = async () => {
    try {
      await rolesApi.remove(selectedRole.id);
      toast.success('Role deleted');
      setShowDeleteConfirm(false);
      setSelectedRole(null);
      loadRoles();
    } catch { toast.error('Cannot delete system role'); }
  };

  const getParentName = (parentId) => roles.find(r => r.id === parentId)?.display_name || 'None';

  const getRoleColor = (name) => {
    const map = { super_admin: '#ef4444', admin: '#6366f1', manager: '#f59e0b', team_lead: '#10b981', member: '#3b82f6', auditor: '#8b5cf6', viewer: '#6b7280' };
    return map[name] || '#6366f1';
  };

  const buildTree = (parentId = null, depth = 0) => {
    return roles.filter(r => (r.parent_role_id || null) === parentId).map(role => (
      <div key={role.id} className="tree-node" style={{ '--depth': depth }}>
        <div className="tree-item" style={{ marginLeft: depth * 32 }}>
          {depth > 0 && <div className="tree-connector" />}
          <div className="tree-card" style={{ borderLeftColor: getRoleColor(role.name) }}>
            <div className="tree-card-header">
              <Shield size={16} style={{ color: getRoleColor(role.name) }} />
              <span className="tree-role-name">{role.display_name}</span>
              {role.is_system && <Badge variant="neutral" size="sm">System</Badge>}
              {role.is_default && <Badge variant="info" size="sm">Default</Badge>}
            </div>
            <p className="tree-role-desc">{role.description}</p>
            <div className="tree-role-meta">
              <span><Users size={12} /> {role.user_count || 0} users</span>
              <span><Key size={12} /> {role.permission_count || 0} permissions</span>
            </div>
          </div>
        </div>
        {buildTree(role.id, depth + 1)}
      </div>
    ));
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="roles-page">
      <div className="page-header animate-fade-in">
        <div>
          <h1>Roles</h1>
          <p className="text-secondary">Manage roles and their permission hierarchy</p>
        </div>
        <div className="header-actions">
          <div className="view-toggle">
            <button className={`toggle-btn ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')}>Grid</button>
            <button className={`toggle-btn ${view === 'tree' ? 'active' : ''}`} onClick={() => setView('tree')}>Hierarchy</button>
          </div>
          {canCreate && (
            <button id="btn-create-role" className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              <Plus size={18} /> Create Role
            </button>
          )}
        </div>
      </div>

      {view === 'grid' ? (
        <div className="roles-grid animate-slide-up">
          {roles.map((role, idx) => (
            <div key={role.id} className="card role-card" style={{ animationDelay: `${idx * 0.05}s`, '--role-color': getRoleColor(role.name) }}
              onClick={() => setExpandedRole(expandedRole === role.id ? null : role.id)}>
              <div className="role-card-top">
                <div className="role-card-icon"><Shield size={22} /></div>
                <div className="role-card-badges">
                  {role.is_system && <Badge variant="neutral" size="sm">System</Badge>}
                  {role.is_default && <Badge variant="info" size="sm">Default</Badge>}
                </div>
              </div>
              <h3 className="role-card-title">{role.display_name}</h3>
              <p className="role-card-desc">{role.description}</p>
              <div className="role-card-stats">
                <div className="role-stat"><Users size={14} /><span>{role.user_count || 0} users</span></div>
                <div className="role-stat"><Key size={14} /><span>{role.permission_count || 0} perms</span></div>
              </div>
              {role.parent_role_id && (
                <div className="role-parent">
                  <ChevronRight size={12} /> Inherits from <strong>{getParentName(role.parent_role_id)}</strong>
                </div>
              )}
              <div className="role-card-actions">
                {canUpdate && !role.is_system && <button className="btn btn-ghost btn-xs" onClick={e => { e.stopPropagation(); }}><Edit size={14} /> Edit</button>}
                {canDelete && !role.is_system && <button className="btn btn-ghost btn-xs danger" onClick={e => { e.stopPropagation(); setSelectedRole(role); setShowDeleteConfirm(true); }}><Trash2 size={14} /> Delete</button>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card hierarchy-card animate-slide-up">
          <h3 style={{ marginBottom: 20 }}>Role Hierarchy</h3>
          <div className="hierarchy-tree">
            {buildTree(null, 0)}
          </div>
        </div>
      )}

      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create Role">
        <form onSubmit={handleCreate} className="modal-form">
          <div className="form-group">
            <label htmlFor="role-name">Name (slug)</label>
            <input id="role-name" className="input" required placeholder="e.g., content_editor" value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="form-group">
            <label htmlFor="role-display">Display Name</label>
            <input id="role-display" className="input" required placeholder="e.g., Content Editor" value={formData.displayName} onChange={e => setFormData(p => ({ ...p, displayName: e.target.value }))} />
          </div>
          <div className="form-group">
            <label htmlFor="role-desc">Description</label>
            <textarea id="role-desc" className="input" rows={3} value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} />
          </div>
          <div className="form-group">
            <label htmlFor="role-parent">Parent Role (inherits permissions from)</label>
            <select id="role-parent" className="input" value={formData.parentRoleId} onChange={e => setFormData(p => ({ ...p, parentRoleId: e.target.value }))}>
              <option value="">None</option>
              {roles.map(r => <option key={r.id} value={r.id}>{r.display_name}</option>)}
            </select>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setShowCreateModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Role</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={showDeleteConfirm} title="Delete Role" message={`Delete "${selectedRole?.display_name}"? Users with this role will lose its permissions.`}
        variant="danger" confirmText="Delete" onConfirm={handleDelete} onCancel={() => { setShowDeleteConfirm(false); setSelectedRole(null); }} />
    </div>
  );
}
