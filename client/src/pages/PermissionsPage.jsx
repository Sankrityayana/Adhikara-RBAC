import { useState, useEffect } from 'react';
import { Check, X, Minus, Key } from 'lucide-react';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { usePermission } from '../hooks/usePermission';
import permissionsApi from '../api/permissions';
import rolesApi from '../api/roles';
import toast from 'react-hot-toast';
import './PermissionsPage.css';

export default function PermissionsPage() {
  const canEdit = usePermission('role_permissions', 'create');
  const [permissions, setPermissions] = useState([]);
  const [roles, setRoles] = useState([]);
  const [matrix, setMatrix] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadMatrix(); }, []);

  const loadMatrix = async () => {
    try {
      setLoading(true);
      const [permRes, matRes] = await Promise.allSettled([
        permissionsApi.list(),
        permissionsApi.getMatrix()
      ]);
      if (permRes.status === 'fulfilled') setPermissions(permRes.value.data?.data || []);
      if (matRes.status === 'fulfilled') {
        const data = matRes.value.data?.data || {};
        setRoles(data.roles || []);
        setMatrix(data.matrix || {});
      }
    } catch {
      // Demo data
      const demoPerms = [
        { id: '1', resource: 'users', action: 'create' }, { id: '2', resource: 'users', action: 'read' },
        { id: '3', resource: 'users', action: 'update' }, { id: '4', resource: 'users', action: 'delete' },
        { id: '5', resource: 'roles', action: 'create' }, { id: '6', resource: 'roles', action: 'read' },
        { id: '7', resource: 'roles', action: 'update' }, { id: '8', resource: 'roles', action: 'delete' },
        { id: '9', resource: 'permissions', action: 'read' },
        { id: '10', resource: 'audit', action: 'read' }, { id: '11', resource: 'audit', action: 'export' },
        { id: '12', resource: 'dashboard', action: 'read' },
        { id: '13', resource: 'settings', action: 'read' }, { id: '14', resource: 'settings', action: 'update' },
      ];
      const demoRoles = [
        { id: 'r1', display_name: 'Super Admin', name: 'super_admin' },
        { id: 'r2', display_name: 'Admin', name: 'admin' },
        { id: 'r3', display_name: 'Manager', name: 'manager' },
        { id: 'r4', display_name: 'Auditor', name: 'auditor' },
        { id: 'r5', display_name: 'Viewer', name: 'viewer' },
      ];
      const demoMatrix = {};
      demoPerms.forEach(p => {
        const key = `${p.resource}:${p.action}`;
        demoMatrix[key] = {
          r1: 'direct', r2: p.resource !== 'settings' || p.action !== 'update' ? 'direct' : null,
          r3: ['users:read', 'roles:read', 'dashboard:read', 'permissions:read'].includes(key) ? 'direct' : null,
          r4: ['audit:read', 'audit:export', 'dashboard:read'].includes(key) ? 'direct' : null,
          r5: ['users:read', 'dashboard:read', 'permissions:read'].includes(key) ? 'direct' : null,
        };
      });
      setPermissions(demoPerms);
      setRoles(demoRoles);
      setMatrix(demoMatrix);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (permKey, roleId) => {
    if (!canEdit) return;
    const currentState = matrix[permKey]?.[roleId];
    try {
      const [resource, action] = permKey.split(':');
      const perm = permissions.find(p => p.resource === resource && p.action === action);
      if (!perm) return;
      if (currentState === 'direct') {
        await rolesApi.removePermission(roleId, perm.id);
        setMatrix(prev => ({ ...prev, [permKey]: { ...prev[permKey], [roleId]: null } }));
        toast.success('Permission removed');
      } else {
        await rolesApi.addPermission(roleId, perm.id);
        setMatrix(prev => ({ ...prev, [permKey]: { ...prev[permKey], [roleId]: 'direct' } }));
        toast.success('Permission granted');
      }
    } catch {
      toast.error('Failed to update permission');
    }
  };

  const groupedPerms = permissions.reduce((acc, p) => {
    if (!acc[p.resource]) acc[p.resource] = [];
    acc[p.resource].push(p);
    return acc;
  }, {});

  if (loading) return <LoadingSpinner />;

  return (
    <div className="permissions-page">
      <div className="page-header animate-fade-in">
        <div>
          <h1>Permission Matrix</h1>
          <p className="text-secondary">Visual overview of role permissions. {canEdit ? 'Click cells to toggle.' : 'View-only mode.'}</p>
        </div>
        <Badge variant="info"><Key size={14} /> {permissions.length} permissions × {roles.length} roles</Badge>
      </div>

      <div className="card matrix-card animate-slide-up">
        <div className="matrix-wrapper">
          <table className="permission-matrix" id="permission-matrix">
            <thead>
              <tr>
                <th className="sticky-col resource-header">Resource</th>
                <th className="sticky-col action-header">Action</th>
                {roles.map(role => (
                  <th key={role.id} className="role-header">
                    <div className="role-header-content">
                      <span className="role-header-name">{role.display_name}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(groupedPerms).map(([resource, perms]) => (
                perms.map((perm, idx) => {
                  const permKey = `${perm.resource}:${perm.action}`;
                  return (
                    <tr key={permKey} className="matrix-row">
                      {idx === 0 && (
                        <td className="sticky-col resource-cell" rowSpan={perms.length}>
                          <Badge variant="primary" size="sm">{resource}</Badge>
                        </td>
                      )}
                      <td className="sticky-col action-cell">{perm.action}</td>
                      {roles.map(role => {
                        const state = matrix[permKey]?.[role.id];
                        return (
                          <td key={role.id}
                            className={`matrix-cell ${state ? 'has-permission' : ''} ${state === 'inherited' ? 'inherited' : ''} ${canEdit ? 'editable' : ''}`}
                            onClick={() => handleToggle(permKey, role.id)}
                            title={`${role.display_name}: ${perm.resource}:${perm.action} — ${state || 'none'}`}
                          >
                            <div className="cell-content">
                              {state === 'direct' && <Check size={16} className="check-icon" />}
                              {state === 'inherited' && <Minus size={16} className="inherited-icon" />}
                              {!state && <X size={14} className="no-icon" />}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              ))}
            </tbody>
          </table>
        </div>

        <div className="matrix-legend">
          <div className="legend-item"><Check size={14} className="check-icon" /> Direct permission</div>
          <div className="legend-item"><Minus size={14} className="inherited-icon" /> Inherited from parent</div>
          <div className="legend-item"><X size={14} className="no-icon" /> No permission</div>
        </div>
      </div>
    </div>
  );
}
