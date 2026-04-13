import React, { useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMockData } from '../context/MockDataContext';
import {
    ArrowLeft, User, Calendar, MapPin, CheckCircle2, XCircle, Clock, ShoppingBag, FileText, TrendingUp, Target, AlertTriangle
} from 'lucide-react';
import './PlanDetails.css';

// Helper to get status properties
const getStatusProps = (status) => {
    const s = (status || 'pending').toLowerCase();
    switch (s) {
        case 'completed': return { Icon: CheckCircle2, color: 'var(--status-green)', label: 'Completed' };
        case 'zero_sales': return { Icon: XCircle, color: 'var(--status-amber)', label: 'Zero Sales' };
        case 'missed': return { Icon: AlertTriangle, color: 'var(--status-red)', label: 'Missed' };
        default: return { Icon: Clock, color: 'var(--status-blue)', label: 'Pending' };
    }
};

const PlanDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { plans, refreshPlans } = useMockData();

    // Poll for updates
    useEffect(() => {
        const interval = setInterval(() => refreshPlans && refreshPlans(), 5000);
        return () => clearInterval(interval);
    }, [refreshPlans]);

    const plan = useMemo(() => plans.find(p => p.id.toString() === id), [plans, id]);

    const stats = useMemo(() => {
        if (!plan || !plan.customers) return { total: 0, completed: 0, progress: 0, sales: 0 };
        const customers = plan.customers;
        const total = customers.length;
        const completed = customers.filter(c => ['completed', 'zero_sales'].includes(c.status?.toLowerCase())).length;
        const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
        const sales = customers.reduce((sum, c) => sum + (c.sales || 0), 0);
        return { total, completed, progress, sales };
    }, [plan]);

    if (!plan) {
        return (
            <div className="timeline-loading">
                <h2>Loading Route Story...</h2>
                <button onClick={() => navigate('/plans')} className="btn">
                    <ArrowLeft size={16} /> Back to Plans
                </button>
            </div>
        );
    }

    return (
        <div className="timeline-page">
            <header className="timeline-header">
                <div className="timeline-header-content">
                    <button onClick={() => navigate('/plans')} className="timeline-back-btn">
                        <ArrowLeft size={20} />
                    </button>
                    <div className="timeline-header-info">
                        <h2>{plan.planName || `Route #${plan.id}`}</h2>
                        <div className="timeline-header-meta">
                            <span><Calendar size={14} /> {plan.startDate || plan.date}</span>
                            <span><User size={14} /> {plan.userName || 'Unassigned'}</span>
                        </div>
                    </div>
                    <div className="timeline-header-stats">
                        <div className="stat-item">
                            <Target size={18} />
                            <span>{stats.completed}/{stats.total} Stops</span>
                        </div>
                        <div className="stat-item">
                            <TrendingUp size={18} />
                            <span>₹{stats.sales.toLocaleString()}</span>
                        </div>
                        <div className="stat-item progress-stat">
                            <span>{stats.progress}%</span>
                            <div className="progress-bar-wrapper">
                                <div className="progress-bar-fill" style={{ width: `${stats.progress}%` }}></div>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="timeline-container">
                {(!plan.customers || plan.customers.length === 0) ? (
                    <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                        <MapPin size={48} style={{ marginBottom: 12, opacity: 0.3 }} />
                        <h3 style={{ margin: '0 0 8px', color: 'var(--text-main)' }}>No Customers Assigned</h3>
                        <p style={{ margin: 0 }}>This plan has no customer stops yet.</p>
                    </div>
                ) : (
                <>
                <div className="timeline-line"></div>
                <div className="timeline-items">
                    {(plan.customers || []).map((customer, index) => {
                        const { Icon, color, label } = getStatusProps(customer.status);
                        const visitTime = customer.visitTime && customer.visitTime !== '' 
                            ? (customer.visitTime.includes(':') && !customer.visitTime.includes('T')
                                ? customer.visitTime  // Already "09:00" format
                                : new Date(customer.visitTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
                            : null;

                        return (
                            <div key={customer.id} className="timeline-item">
                                <div className="timeline-node" style={{ backgroundColor: color }}>
                                    <Icon size={20} color="white" />
                                </div>
                                <div className="timeline-card" style={{ '--status-color': color }}>
                                    <div className="card-header">
                                        <span className="customer-name">{index + 1}. {customer.name}</span>
                                        <span className="status-label" style={{ color, backgroundColor: `${color}20` }}>
                                            {label}
                                        </span>
                                    </div>
                                    <p className="customer-address">
                                        <MapPin size={14} /> {customer.address}
                                    </p>
                                    
                                    {visitTime && (
                                        <div className="visit-time">
                                            <Clock size={14} /> Visited at {visitTime}
                                        </div>
                                    )}

                                    {(customer.notes || customer.sales > 0) && (
                                        <div className="visit-details">
                                            {customer.sales > 0 && (
                                                <div className="detail-item">
                                                    <ShoppingBag size={15} />
                                                    <strong>Sales:</strong> ₹{customer.sales.toLocaleString()}
                                                </div>
                                            )}
                                            {customer.notes && (
                                                <div className="detail-item">
                                                    <FileText size={15} />
                                                    <strong>Notes:</strong> {customer.notes}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
                </>
                )}
            </main>
        </div>
    );
};

export default PlanDetails;