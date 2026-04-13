import React, { useState, useEffect } from 'react';
import axios from '../api/axiosConfig';
import { Search, CheckCircle2, Circle } from 'lucide-react';

const CustomerSelection = ({ selectedCustomers, onToggleCustomer }) => {
    const [customers, setCustomers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch customers from backend
    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                const res = await axios.get('/customers');
                setCustomers(res.data);
            } catch (err) {
                console.error(err);
                setError('Failed to load customers');
            } finally {
                setLoading(false);
            }
        };

        fetchCustomers();
    }, []);

    // Safe filtering (prevent crash if address null)
    const filteredCustomers = customers.filter(c =>
        (c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
         c.address?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (loading) {
        return (
            <div style={{ padding: '20px', textAlign: 'center' }}>
                Loading customers...
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ padding: '20px', textAlign: 'center', color: 'red' }}>
                {error}
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

            {/* Search */}
            <div style={{ padding: 'var(--spacing-md)', borderBottom: '1px solid var(--border)' }}>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: 'var(--spacing-sm) var(--spacing-md)',
                    backgroundColor: 'var(--background)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid transparent'
                }}>
                    <Search size={18} color="var(--text-secondary)" />
                    <input
                        type="text"
                        placeholder="Search customers..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            border: 'none',
                            background: 'transparent',
                            marginLeft: 'var(--spacing-sm)',
                            flex: 1,
                            outline: 'none',
                            fontSize: '0.9rem'
                        }}
                    />
                </div>
            </div>

            {/* Customer List */}
            <div className="scrollable-content">
                {filteredCustomers.map(customer => {
                    const isSelected = selectedCustomers.some(c => c.id === customer.id);

                    return (
                        <div
                            key={customer.id}
                            onClick={() => onToggleCustomer(customer)}
                            className={`customer-item ${isSelected ? 'selected' : ''}`}
                            style={{ cursor: 'pointer' }}
                        >
                            <div style={{ marginRight: 'var(--spacing-md)', marginTop: '2px' }}>
                                {isSelected ?
                                    <CheckCircle2 size={20} color="#16a34a" fill="#bbf7d0" /> :
                                    <Circle size={20} color="var(--text-secondary)" />
                                }
                            </div>

                            <div style={{ flex: 1 }}>
                                <div style={{
                                    fontWeight: 600,
                                    display: 'flex',
                                    alignItems: 'center',
                                    color: 'var(--text-main)'
                                }}>
                                    {customer.name}
                                    <span className="customer-code-badge" style={{
                                        marginLeft: '8px',
                                        fontSize: '0.75rem',
                                        background: '#f1f5f9',
                                        padding: '2px 6px',
                                        borderRadius: '4px'
                                    }}>
                                        {customer.code}
                                    </span>
                                </div>

                                <div style={{
                                    fontSize: '0.85rem',
                                    color: 'var(--text-secondary)',
                                    marginTop: '2px'
                                }}>
                                    {customer.address}
                                </div>

                                <div style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--primary)',
                                    marginTop: '6px',
                                    fontWeight: 500
                                }}>
                                    <span style={{ opacity: 0.8 }}>Ph:</span> {customer.contactNumber}
                                </div>
                            </div>
                        </div>
                    );
                })}

                {filteredCustomers.length === 0 && (
                    <div style={{
                        textAlign: 'center',
                        padding: 'var(--spacing-xl)',
                        color: 'var(--text-secondary)'
                    }}>
                        <p>No customers found matching "{searchTerm}"</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomerSelection;
