import React, { useState, useMemo } from 'react';
import { useMockData } from '../context/MockDataContext';
import { useNavigate } from 'react-router-dom';
import {
    Calendar, User, MapPin, ArrowRight, Search,
    LayoutGrid, List, Truck, CheckCircle2, Clock,
    Plus, BarChart3, Users, Package, Trash2
} from 'lucide-react';
import API from '../api/axiosConfig';
import './JourneyPlans.css';

const JourneyPlans = () => {
    const { plans, refreshPlans } = useMockData();
    const navigate = useNavigate();
    const [viewMode, setViewMode] = useState('card'); // 'card' | 'table'
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    // Poll for updates
    React.useEffect(() => {
        const interval = setInterval(() => refreshPlans(), 10000);
        return () => clearInterval(interval);
    }, [refreshPlans]);

    // Compute stats
    const stats = useMemo(() => {
        const total = plans.length;
        const completed = plans.filter(p => (p.status || '').toLowerCase() === 'completed').length;
        const inProgress = plans.filter(p => (p.status || '').toLowerCase() === 'in progress').length;
        const pending = plans.filter(p => {
            const s = (p.status || '').toLowerCase();
            return s === 'pending' || s === 'draft' || s === '';
        }).length;
        const totalStops = plans.reduce((sum, p) => sum + (p.customers?.length || 0), 0);
        const completedStops = plans.reduce((sum, p) =>
            sum + (p.customers || []).filter(c => c.status === 'completed' || c.status === 'zero_sales').length, 0
        );
        return { total, completed, inProgress, pending, totalStops, completedStops };
    }, [plans]);

    // Filtered plans
    const filteredPlans = useMemo(() => {
        return plans.filter(plan => {
            const matchesSearch =
                (plan.planName || plan.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (plan.userName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (plan.code || '').toLowerCase().includes(searchQuery.toLowerCase());

            const planStatus = (plan.status || '').toLowerCase();
            const matchesStatus =
                statusFilter === 'all' ||
                (statusFilter === 'completed' && planStatus === 'completed') ||
                (statusFilter === 'in-progress' && planStatus === 'in progress') ||
                (statusFilter === 'pending' && (planStatus === 'pending' || planStatus === 'draft' || planStatus === ''));

            return matchesSearch && matchesStatus;
        });
    }, [plans, searchQuery, statusFilter]);

    const getStatusConfig = (status) => {
        switch ((status || '').toLowerCase()) {
            case 'completed':
                return { label: 'Completed', className: 'status-completed', icon: CheckCircle2 };
            case 'in progress':
                return { label: 'In Progress', className: 'status-in-progress', icon: Truck };
            case 'pending':
            case 'draft':
            default:
                return { label: 'Pending', className: 'status-pending', icon: Clock };
        }
    };

    const getProgressPercent = (plan) => {
        const total = plan.customers?.length || 0;
        if (total === 0) return 0;
        const done = (plan.customers || []).filter(c => c.status === 'completed' || c.status === 'zero_sales').length;
        return Math.round((done / total) * 100);
    };

    const handleDelete = async (e, planId, planName) => {
        e.stopPropagation();
        if (!window.confirm(`Are you sure you want to delete "${planName}"? This cannot be undone.`)) return;
        try {
            await API.delete(`/plans/${planId}`);
            refreshPlans();
        } catch (err) {
            alert('Failed to delete plan: ' + (err.response?.data?.error || err.message));
        }
    };

    const getProgressColor = (percent) => {
        if (percent === 100) return '#10b981';
        if (percent >= 50) return '#f59e0b';
        if (percent > 0) return '#3b82f6';
        return '#e2e8f0';
    };

    // Empty state
    if (plans.length === 0) {
        return (
            <div className="jp-empty-state">
                <div className="jp-empty-icon">
                    <Truck size={40} />
                </div>
                <h2>No Journey Plans Yet</h2>
                <p>Create your first route plan to start assigning customers to van sales reps.</p>
                <button className="btn btn-primary" onClick={() => navigate('/create-plan')}>
                    <Plus size={18} /> Create First Plan
                </button>
            </div>
        );
    }

    return (
        <div className="jp-page">
            {/* Summary Bar */}
            <div className="jp-summary-bar">
                <div className="jp-summary-item">
                    <div className="jp-summary-icon blue"><Package size={20} /></div>
                    <div>
                        <span className="jp-summary-value">{stats.total}</span>
                        <span className="jp-summary-label">Total Routes</span>
                    </div>
                </div>
                <div className="jp-summary-item">
                    <div className="jp-summary-icon green"><CheckCircle2 size={20} /></div>
                    <div>
                        <span className="jp-summary-value">{stats.completed}</span>
                        <span className="jp-summary-label">Completed</span>
                    </div>
                </div>
                <div className="jp-summary-item">
                    <div className="jp-summary-icon orange"><Truck size={20} /></div>
                    <div>
                        <span className="jp-summary-value">{stats.inProgress}</span>
                        <span className="jp-summary-label">In Progress</span>
                    </div>
                </div>
                <div className="jp-summary-item">
                    <div className="jp-summary-icon purple"><Users size={20} /></div>
                    <div>
                        <span className="jp-summary-value">{stats.completedStops}/{stats.totalStops}</span>
                        <span className="jp-summary-label">Stops Covered</span>
                    </div>
                </div>
            </div>

            {/* Toolbar */}
            <div className="jp-toolbar">
                <div className="jp-search-box">
                    <Search size={18} className="jp-search-icon" />
                    <input
                        type="text"
                        placeholder="Search by route, sales rep, or code..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="jp-search-input"
                    />
                </div>

                <div className="jp-toolbar-actions">
                    {/* Status Filter Pills */}
                    <div className="jp-filter-pills">
                        {[
                            { key: 'all', label: 'All' },
                            { key: 'pending', label: 'Pending' },
                            { key: 'in-progress', label: 'In Progress' },
                            { key: 'completed', label: 'Completed' },
                        ].map(f => (
                            <button
                                key={f.key}
                                className={`jp-filter-pill ${statusFilter === f.key ? 'active' : ''}`}
                                onClick={() => setStatusFilter(f.key)}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>

                    {/* View Toggle */}
                    <div className="jp-view-toggle">
                        <button
                            className={`jp-view-btn ${viewMode === 'card' ? 'active' : ''}`}
                            onClick={() => setViewMode('card')}
                            title="Card View"
                        >
                            <LayoutGrid size={18} />
                        </button>
                        <button
                            className={`jp-view-btn ${viewMode === 'table' ? 'active' : ''}`}
                            onClick={() => setViewMode('table')}
                            title="Table View"
                        >
                            <List size={18} />
                        </button>
                    </div>

                    <button className="btn btn-primary jp-create-btn" onClick={() => navigate('/create-plan')}>
                        <Plus size={16} /> New Route
                    </button>
                </div>
            </div>

            {/* Results count */}
            <div className="jp-results-info">
                <span>Showing {filteredPlans.length} of {plans.length} routes</span>
            </div>

            {/* Card View */}
            {viewMode === 'card' && (
                <div className="jp-cards-grid">
                    {filteredPlans.map(plan => {
                        const statusCfg = getStatusConfig(plan.status);
                        const progress = getProgressPercent(plan);
                        const doneCount = (plan.customers || []).filter(c => c.status === 'completed' || c.status === 'zero_sales').length;
                        const totalCount = plan.customers?.length || 0;
                        const StatusIcon = statusCfg.icon;

                        return (
                            <div key={plan.id} className="jp-card" onClick={() => navigate(`/plans/${plan.id}`)}>
                                {/* Card Top Accent */}
                                <div className={`jp-card-accent ${statusCfg.className}`} />

                                <div className="jp-card-body">
                                    {/* Header */}
                                    <div className="jp-card-header">
                                        <div className="jp-card-title-group">
                                            <h3 className="jp-card-title">{plan.planName || plan.name || `Route #${plan.id}`}</h3>
                                            <span className="jp-card-code">{plan.code || `#${plan.id}`}</span>
                                        </div>
                                        <span className={`jp-status-chip ${statusCfg.className}`}>
                                            <StatusIcon size={12} />
                                            {statusCfg.label}
                                        </span>
                                    </div>

                                    {/* Info Grid */}
                                    <div className="jp-card-info-grid">
                                        <div className="jp-card-info-item">
                                            <User size={14} />
                                            <span>{plan.userName || 'Unassigned'}</span>
                                        </div>
                                        <div className="jp-card-info-item">
                                            <Calendar size={14} />
                                            <span>
                                                {plan.startDate
                                                    ? `${new Date(plan.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - ${new Date(plan.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
                                                    : 'No date'}
                                            </span>
                                        </div>
                                        <div className="jp-card-info-item">
                                            <MapPin size={14} />
                                            <span>{totalCount} Stops</span>
                                        </div>
                                        <div className="jp-card-info-item">
                                            <BarChart3 size={14} />
                                            <span>{plan.visitFrequency || 'Daily'}</span>
                                        </div>
                                    </div>

                                    {/* Progress */}
                                    <div className="jp-card-progress">
                                        <div className="jp-card-progress-header">
                                            <span>Coverage</span>
                                            <span className="jp-card-progress-count">{doneCount}/{totalCount}</span>
                                        </div>
                                        <div className="jp-progress-track">
                                            <div
                                                className="jp-progress-fill"
                                                style={{
                                                    width: `${progress}%`,
                                                    backgroundColor: getProgressColor(progress)
                                                }}
                                            />
                                        </div>
                                        <span className="jp-card-progress-pct">{progress}%</span>
                                    </div>
                                </div>

                                {/* Card Footer */}
                                <div className="jp-card-footer">
                                    <span className="jp-card-view-link">
                                        View Details <ArrowRight size={14} />
                                    </span>
                                    <button
                                        className="jp-delete-btn"
                                        onClick={(e) => handleDelete(e, plan.id, plan.planName || plan.name)}
                                        title="Delete Plan"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Table View */}
            {viewMode === 'table' && (
                <div className="jp-table-wrap">
                    <table className="jp-table">
                        <thead>
                            <tr>
                                <th>Route</th>
                                <th>Sales Rep</th>
                                <th>Period</th>
                                <th>Stops</th>
                                <th>Coverage</th>
                                <th>Frequency</th>
                                <th>Status</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredPlans.map(plan => {
                                const statusCfg = getStatusConfig(plan.status);
                                const progress = getProgressPercent(plan);
                                const doneCount = (plan.customers || []).filter(c => c.status === 'completed' || c.status === 'zero_sales').length;
                                const totalCount = plan.customers?.length || 0;

                                return (
                                    <tr key={plan.id} onClick={() => navigate(`/plans/${plan.id}`)} className="jp-table-row">
                                        <td>
                                            <div className="jp-table-route">
                                                <span className="jp-table-route-name">{plan.planName || plan.name || `Route #${plan.id}`}</span>
                                                <span className="jp-table-route-code">{plan.code || `#${plan.id}`}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="jp-table-rep">
                                                <div className="jp-table-avatar">
                                                    {(plan.userName || 'U').charAt(0).toUpperCase()}
                                                </div>
                                                <span>{plan.userName || 'Unassigned'}</span>
                                            </div>
                                        </td>
                                        <td>
                                            {plan.startDate
                                                ? `${new Date(plan.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - ${new Date(plan.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
                                                : '-'}
                                        </td>
                                        <td>{totalCount}</td>
                                        <td>
                                            <div className="jp-table-progress">
                                                <div className="jp-progress-track small">
                                                    <div
                                                        className="jp-progress-fill"
                                                        style={{
                                                            width: `${progress}%`,
                                                            backgroundColor: getProgressColor(progress)
                                                        }}
                                                    />
                                                </div>
                                                <span className="jp-table-progress-text">{doneCount}/{totalCount}</span>
                                            </div>
                                        </td>
                                        <td>{plan.visitFrequency || 'Daily'}</td>
                                        <td>
                                            <span className={`jp-status-chip ${statusCfg.className}`}>
                                                {statusCfg.label}
                                            </span>
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 6 }}>
                                                <button className="jp-table-action" onClick={(e) => { e.stopPropagation(); navigate(`/plans/${plan.id}`); }}>
                                                    <ArrowRight size={16} />
                                                </button>
                                                <button
                                                    className="jp-table-action jp-delete-btn"
                                                    onClick={(e) => handleDelete(e, plan.id, plan.planName || plan.name)}
                                                    title="Delete Plan"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default JourneyPlans;
