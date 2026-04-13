import React from 'react';
import { useMockData } from '../context/MockDataContext';
import {
    LayoutDashboard,
    MapPin,
    TrendingUp,
    MoreHorizontal
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const KPICard = ({ title, value, icon: Icon, colorClass }) => (
    <div className="card kpi-card">
        <div className="kpi-info">
            <span className="kpi-title">{title}</span>
            <span className="kpi-value">{value}</span>
        </div>
        <div className={`kpi-icon ${colorClass}`}>
            <Icon size={24} />
        </div>
    </div>
);

const Dashboard = () => {
    const { plans, users } = useMockData();
    const navigate = useNavigate();

    // Calculate stats (case-insensitive match for DB status values)
    const totalPlans = plans.length;
    const completedPlans = plans.filter(p => (p.status || '').toLowerCase() === 'completed').length;
    const pendingPlans = plans.filter(p => {
        const s = (p.status || '').toLowerCase();
        return s === 'pending' || s === 'draft' || s === '';
    }).length;
    const inProgressPlans = plans.filter(p => (p.status || '').toLowerCase() === 'in progress').length;

    // Get recent plans (last 5)
    const recentPlans = [...plans].reverse().slice(0, 5);

    const getStatusBadge = (status) => {
        switch (status?.toLowerCase()) {
            case 'completed': return <span className="badge badge-success">Completed</span>;
            case 'in progress':
            case 'in-progress': return <span className="badge badge-warning">In Progress</span>;
            case 'draft':
            case 'pending':
            default: return <span className="badge badge-blue">Pending</span>;
        }
    };

    return (
        <div className="dashboard-page">
            <div className="grid-cols-4">
                <KPICard
                    title="Total Plans"
                    value={totalPlans}
                    icon={LayoutDashboard}
                    colorClass="icon-blue"
                />
                <KPICard
                    title="Completed"
                    value={completedPlans}
                    icon={TrendingUp}
                    colorClass="icon-green"
                />
                <KPICard
                    title="In Progress"
                    value={inProgressPlans}
                    icon={MapPin}
                    colorClass="icon-orange"
                />
                <KPICard
                    title="Pending"
                    value={pendingPlans}
                    icon={TrendingUp}
                    colorClass="icon-purple"
                />
            </div>

            <div className="section-header">
                <h2 className="section-title">Recent Journey Plans</h2>
                <button className="btn btn-outline" onClick={() => navigate('/plans')}>View All</button>
            </div>

            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Route Name</th>
                            <th>Company</th>
                            <th>Sales Rep</th>
                            <th>Frequency</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {recentPlans.length > 0 ? (
                            recentPlans.map(plan => (
                                <tr key={plan.id}>
                                    <td className="font-medium">{plan.name}</td>
                                    <td>{plan.company || '—'}</td>
                                    <td>
                                        <div className="flex items-center gap-xs">
                                            <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)' }}>
                                                {plan.userName?.charAt(0).toUpperCase() || 'U'}
                                            </div>
                                            {plan.userName || 'Unassigned'}
                                        </div>
                                    </td>
                                    <td>{plan.frequency || '—'}</td>
                                    <td>{getStatusBadge(plan.status || 'pending')}</td>
                                    <td>
                                        <button className="icon-btn" onClick={() => navigate(`/plans/${plan.id}`)}>
                                            <MoreHorizontal size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>No plans found</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>


        </div>
    );
};

export default Dashboard;
