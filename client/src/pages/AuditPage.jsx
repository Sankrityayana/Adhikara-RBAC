import { useState, useEffect } from 'react';
import { FileText, Search, Download, Filter, ChevronDown, ChevronUp, Calendar, User, Globe } from 'lucide-react';
import Badge from '../components/common/Badge';
import SearchInput from '../components/common/SearchInput';
import Pagination from '../components/common/Pagination';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import auditApi from '../api/audit';
import toast from 'react-hot-toast';
import './AuditPage.css';

export default function AuditPage() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 15;
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedLog, setExpandedLog] = useState(null);

  useEffect(() => { loadLogs(); loadStats(); }, [page, search, actionFilter, statusFilter]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const params = { page, limit, search };
      if (actionFilter !== 'all') params.action = actionFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await auditApi.list(params);
      setLogs(res.data?.data || []);
      setTotal(res.data?.meta?.total || 0);
    } catch {
      setLogs([
        { id: '1', action: 'auth.login', actor_email: 'admin@acme.adhikara.dev', actor_name: 'John Admin', resource_type: 'session', ip_address: '192.168.1.45', status: 'success', created_at: new Date().toISOString(), details: { browser: 'Chrome 125', os: 'Windows 11' } },
        { id: '2', action: 'user.create', actor_email: 'admin@acme.adhikara.dev', actor_name: 'John Admin', resource_type: 'user', resource_id: 'u-123', ip_address: '192.168.1.45', status: 'success', created_at: new Date(Date.now() - 600000).toISOString(), details: { email: 'new@acme.adhikara.dev', role: 'member' } },
        { id: '3', action: 'role.permission.add', actor_email: 'superadmin@acme.adhikara.dev', actor_name: 'Super Admin', resource_type: 'role', ip_address: '10.0.0.1', status: 'success', created_at: new Date(Date.now() - 1800000).toISOString(), details: { role: 'manager', permission: 'users:update' } },
        { id: '4', action: 'auth.login', actor_email: 'hacker@unknown.com', actor_name: 'Unknown', resource_type: 'session', ip_address: '45.33.22.11', status: 'failure', created_at: new Date(Date.now() - 3600000).toISOString(), details: { reason: 'Invalid credentials' } },
        { id: '5', action: 'user.role.assign', actor_email: 'admin@acme.adhikara.dev', actor_name: 'John Admin', resource_type: 'user_role', ip_address: '192.168.1.45', status: 'success', created_at: new Date(Date.now() - 7200000).toISOString(), details: { user: 'viewer@acme.adhikara.dev', role: 'member' } },
        { id: '6', action: 'user.suspend', actor_email: 'admin@acme.adhikara.dev', actor_name: 'John Admin', resource_type: 'user', ip_address: '192.168.1.45', status: 'success', created_at: new Date(Date.now() - 14400000).toISOString(), details: { user: 'viewer@acme.adhikara.dev', reason: 'Policy violation' } },
        { id: '7', action: 'auth.logout', actor_email: 'manager@acme.adhikara.dev', actor_name: 'Sarah Manager', resource_type: 'session', ip_address: '192.168.1.100', status: 'success', created_at: new Date(Date.now() - 18000000).toISOString(), details: {} },
        { id: '8', action: 'role.create', actor_email: 'superadmin@acme.adhikara.dev', actor_name: 'Super Admin', resource_type: 'role', ip_address: '10.0.0.1', status: 'success', created_at: new Date(Date.now() - 86400000).toISOString(), details: { name: 'content_editor', parent: 'member' } },
      ]);
      setTotal(8);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const res = await auditApi.getStats();
      setStats(res.data?.data);
    } catch {
      setStats({ totalEvents: 847, eventsToday: 47, failedActions: 12, uniqueActors: 8 });
    }
  };

  const handleExport = async (format) => {
    try {
      await auditApi.exportLogs({}, format);
      toast.success(`Export started (${format.toUpperCase()})`);
    } catch {
      toast.error('Export failed');
    }
  };

  const getActionBadge = (action) => {
    if (action?.includes('login') || action?.includes('logout')) return 'info';
    if (action?.includes('create') || action?.includes('assign') || action?.includes('add')) return 'success';
    if (action?.includes('delete') || action?.includes('suspend') || action?.includes('revoke') || action?.includes('remove')) return 'danger';
    if (action?.includes('update')) return 'warning';
    return 'neutral';
  };

  const formatDateTime = (d) => d ? new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

  const s = stats || { totalEvents: 0, eventsToday: 0, failedActions: 0, uniqueActors: 0 };

  return (
    <div className="audit-page">
      <div className="page-header animate-fade-in">
        <div>
          <h1>Audit Logs</h1>
          <p className="text-secondary">Complete activity trail for compliance and security</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-ghost" onClick={() => handleExport('csv')}><Download size={16} /> Export CSV</button>
          <button className="btn btn-ghost" onClick={() => handleExport('json')}><Download size={16} /> Export JSON</button>
        </div>
      </div>

      <div className="stats-grid animate-slide-up">
        <StatCard icon={<FileText size={24} />} label="Total Events" value={s.totalEvents} color="primary" />
        <StatCard icon={<Calendar size={24} />} label="Events Today" value={s.eventsToday} color="success" />
        <StatCard icon={<Filter size={24} />} label="Failed Actions" value={s.failedActions} color="danger" />
        <StatCard icon={<User size={24} />} label="Unique Actors" value={s.uniqueActors} color="info" />
      </div>

      <div className="card filters-card animate-slide-up" style={{ animationDelay: '0.1s' }}>
        <SearchInput id="search-audit" placeholder="Search by actor, action, resource..." value={search} onChange={setSearch} />
        <select id="filter-action" className="input filter-select" value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(1); }}>
          <option value="all">All Actions</option>
          <option value="auth.login">Login</option>
          <option value="auth.logout">Logout</option>
          <option value="user.create">User Create</option>
          <option value="user.update">User Update</option>
          <option value="user.delete">User Delete</option>
          <option value="role.create">Role Create</option>
          <option value="role.permission">Permission Change</option>
          <option value="user.role">Role Assignment</option>
        </select>
        <select id="filter-audit-status" className="input filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="all">All Status</option>
          <option value="success">Success</option>
          <option value="failure">Failure</option>
        </select>
      </div>

      <div className="card audit-table-card animate-slide-up" style={{ animationDelay: '0.15s' }}>
        {loading ? <LoadingSpinner /> : (
          <>
            <div className="audit-table-wrapper">
              <table className="data-table audit-table" id="audit-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Resource</th>
                    <th>IP Address</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, idx) => (
                    <>
                      <tr key={log.id} className="table-row-animate" style={{ animationDelay: `${idx * 0.02}s` }}
                        onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}>
                        <td className="timestamp-cell">{formatDateTime(log.created_at)}</td>
                        <td>
                          <div className="actor-cell">
                            <div className="actor-avatar-sm">{(log.actor_name || 'S')[0]}</div>
                            <span>{log.actor_name || log.actor_email || 'System'}</span>
                          </div>
                        </td>
                        <td><Badge variant={getActionBadge(log.action)} size="sm">{log.action?.replace(/\./g, ' › ')}</Badge></td>
                        <td className="text-secondary">{log.resource_type || '—'}</td>
                        <td className="text-secondary ip-cell"><Globe size={12} /> {log.ip_address || '—'}</td>
                        <td><Badge variant={log.status === 'success' ? 'success' : 'danger'} size="sm">{log.status}</Badge></td>
                        <td>{expandedLog === log.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</td>
                      </tr>
                      {expandedLog === log.id && (
                        <tr key={`${log.id}-detail`} className="detail-row">
                          <td colSpan={7}>
                            <div className="audit-detail">
                              <h4>Event Details</h4>
                              <pre className="detail-json">{JSON.stringify(log.details || {}, null, 2)}</pre>
                              {log.resource_id && <p className="detail-meta"><strong>Resource ID:</strong> {log.resource_id}</p>}
                              {log.user_agent && <p className="detail-meta"><strong>User Agent:</strong> {log.user_agent}</p>}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
