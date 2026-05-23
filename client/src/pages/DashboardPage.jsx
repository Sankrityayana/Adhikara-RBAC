import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Users, Shield, Key, FileText, AlertTriangle, LogIn, UserPlus, Settings, TrendingUp, TrendingDown } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import dashboardApi from '../api/dashboard';
import useAuthStore from '../stores/authStore';
import './DashboardPage.css';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [trends, setTrends] = useState([]);
  const [securityEvents, setSecurityEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [statsRes, activityRes, trendsRes, securityRes] = await Promise.allSettled([
        dashboardApi.getStats(),
        dashboardApi.getActivity(10),
        dashboardApi.getLoginTrends(7),
        dashboardApi.getSecurityEvents()
      ]);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data?.data);
      if (activityRes.status === 'fulfilled') setActivity(activityRes.value.data?.data || []);
      
      if (trendsRes.status === 'fulfilled') {
        const rawTrends = trendsRes.value.data?.data || [];
        const formattedTrends = rawTrends.map(item => {
          let dayLabel = '';
          try {
            const date = new Date(item.date);
            dayLabel = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          } catch (e) {
            dayLabel = item.date;
          }
          return {
            day: dayLabel || item.date,
            logins: parseInt(item.count, 10) || 0
          };
        });
        setTrends(formattedTrends);
      }

      if (securityRes.status === 'fulfilled') {
        const rawEvents = securityRes.value.data?.data || [];
        const formattedEvents = rawEvents.map(event => {
          let type = 'Security Alert';
          let description = `Audit failure event in ${event.resource_type || 'system'}`;
          let severity = 'warning';

          if (event.action === 'user.login') {
            type = 'Failed Login Attempt';
            let details = {};
            try {
              details = typeof event.details === 'string' ? JSON.parse(event.details) : event.details;
            } catch (e) {}
            const attemptsInfo = details?.attempts ? ` (${details.attempts} attempts)` : '';
            description = `Failed login attempt for ${event.actor_email || 'unknown'}${attemptsInfo} from IP ${event.ip_address || 'unknown'}`;
            severity = 'danger';
          } else if (event.action === 'user.register' && event.status === 'failure') {
            type = 'Failed Registration';
            description = `Failed registration attempt for ${event.actor_email || 'unknown'}`;
            severity = 'warning';
          } else if (event.status === 'failure') {
            type = 'Permission Denied';
            description = `Failed action '${event.action}' on ${event.resource_type || 'resource'} from IP ${event.ip_address || 'unknown'}`;
            severity = 'danger';
          }

          return {
            id: event.id,
            type,
            description,
            severity,
            created_at: event.created_at
          };
        });
        setSecurityEvents(formattedEvents);
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getActionIcon = (action) => {
    if (action?.startsWith('auth.login')) return <LogIn size={16} />;
    if (action?.startsWith('user.')) return <UserPlus size={16} />;
    if (action?.startsWith('role.')) return <Shield size={16} />;
    if (action?.startsWith('settings')) return <Settings size={16} />;
    return <FileText size={16} />;
  };

  const getActionColor = (action) => {
    if (action?.includes('delete') || action?.includes('revoke')) return 'danger';
    if (action?.includes('create') || action?.includes('assign')) return 'success';
    if (action?.includes('update')) return 'warning';
    return 'info';
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
      return (
        <div className="chart-tooltip">
          <p className="chart-tooltip-label">{label}</p>
          <p className="chart-tooltip-value">{payload[0].value} logins</p>
        </div>
      );
    }
    return null;
  };

  if (loading) return <LoadingSpinner />;

  // Fallback demo data if API hasn't returned
  const demoStats = stats || { totalUsers: 12, activeUsers: 9, totalRoles: 7, totalPermissions: 22, auditEventsToday: 47 };
  const demoTrends = trends.length ? trends : [
    { day: 'Mon', logins: 24 }, { day: 'Tue', logins: 31 }, { day: 'Wed', logins: 18 },
    { day: 'Thu', logins: 42 }, { day: 'Fri', logins: 35 }, { day: 'Sat', logins: 12 }, { day: 'Sun', logins: 8 }
  ];

  return (
    <div className="dashboard-page">
      <div className="dashboard-welcome animate-fade-in">
        <div>
          <h1>{getGreeting()}, {user?.firstName || 'Admin'} 👋</h1>
          <p className="text-secondary">Here's what's happening with your access control system today.</p>
        </div>
        <Badge variant="primary">{user?.roles?.[0] || 'Admin'}</Badge>
      </div>

      <div className="stats-grid animate-slide-up">
        <StatCard icon={<Users size={24} />} label="Total Users" value={demoStats.totalUsers} trend={{ value: 12, direction: 'up' }} color="primary" />
        <StatCard icon={<Shield size={24} />} label="Active Roles" value={demoStats.totalRoles} trend={{ value: 2, direction: 'up' }} color="success" />
        <StatCard icon={<Key size={24} />} label="Permissions" value={demoStats.totalPermissions} color="warning" />
        <StatCard icon={<FileText size={24} />} label="Audit Events Today" value={demoStats.auditEventsToday} trend={{ value: 8, direction: 'up' }} color="info" />
      </div>

      <div className="dashboard-grid animate-slide-up" style={{ animationDelay: '0.1s' }}>
        <div className="card chart-card">
          <div className="card-header">
            <h3>Login Activity</h3>
            <span className="text-secondary">Last 7 days</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={demoTrends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="loginGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(230, 80%, 60%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(230, 80%, 60%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsla(230, 20%, 30%, 0.3)" />
                <XAxis dataKey="day" stroke="hsl(230, 10%, 55%)" fontSize={12} tickLine={false} />
                <YAxis stroke="hsl(230, 10%, 55%)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="logins" stroke="hsl(230, 80%, 60%)" strokeWidth={2.5} fill="url(#loginGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card activity-card">
          <div className="card-header">
            <h3>Recent Activity</h3>
            <a href="/audit" className="text-link">View all</a>
          </div>
          <div className="activity-list">
            {(activity.length ? activity : [
              { id: 1, action: 'auth.login', actor_email: 'admin@acme.adhikara.dev', created_at: new Date().toISOString(), status: 'success' },
              { id: 2, action: 'user.create', actor_email: 'admin@acme.adhikara.dev', created_at: new Date(Date.now() - 300000).toISOString(), status: 'success' },
              { id: 3, action: 'role.permission.add', actor_email: 'superadmin@acme.adhikara.dev', created_at: new Date(Date.now() - 900000).toISOString(), status: 'success' },
              { id: 4, action: 'auth.login', actor_email: 'manager@acme.adhikara.dev', created_at: new Date(Date.now() - 1800000).toISOString(), status: 'failure' },
              { id: 5, action: 'user.role.assign', actor_email: 'admin@acme.adhikara.dev', created_at: new Date(Date.now() - 3600000).toISOString(), status: 'success' },
            ]).map((item, idx) => (
              <div key={item.id || idx} className="activity-item" style={{ animationDelay: `${idx * 0.05}s` }}>
                <div className={`activity-icon ${getActionColor(item.action)}`}>
                  {getActionIcon(item.action)}
                </div>
                <div className="activity-content">
                  <p className="activity-action">
                    <strong>{item.action?.replace(/\./g, ' › ')}</strong>
                  </p>
                  <p className="activity-meta">
                    {item.actor_email || 'System'} · {formatTime(item.created_at)}
                  </p>
                </div>
                <Badge variant={item.status === 'success' ? 'success' : 'danger'} size="sm">
                  {item.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="dashboard-bottom-grid animate-slide-up" style={{ animationDelay: '0.2s' }}>
        <div className="card security-card">
          <div className="card-header">
            <h3><AlertTriangle size={18} /> Security Alerts</h3>
          </div>
          <div className="security-list">
            {(securityEvents.length ? securityEvents : [
              { id: 1, type: 'Failed Login Attempt', description: '3 failed login attempts from 192.168.1.45', severity: 'warning', time: '2h ago' },
              { id: 2, type: 'Role Escalation', description: 'User elevated to Admin role by superadmin', severity: 'info', time: '5h ago' },
              { id: 3, type: 'Suspicious Activity', description: 'Multiple permission changes in short period', severity: 'danger', time: '1d ago' },
            ]).map((event, idx) => (
              <div key={event.id || idx} className="security-item">
                <div className={`security-indicator ${event.severity || 'warning'}`}></div>
                <div className="security-content">
                  <p className="security-type">{event.type}</p>
                  <p className="security-desc">{event.description}</p>
                </div>
                <span className="security-time">{event.time || formatTime(event.created_at)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card quick-actions-card">
          <div className="card-header">
            <h3>Quick Actions</h3>
          </div>
          <div className="quick-actions-grid">
            <a href="/users" className="quick-action" id="qa-manage-users">
              <Users size={20} />
              <span>Manage Users</span>
            </a>
            <a href="/roles" className="quick-action" id="qa-manage-roles">
              <Shield size={20} />
              <span>Manage Roles</span>
            </a>
            <a href="/permissions" className="quick-action" id="qa-permissions">
              <Key size={20} />
              <span>Permission Matrix</span>
            </a>
            <a href="/audit" className="quick-action" id="qa-audit-logs">
              <FileText size={20} />
              <span>Audit Logs</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
