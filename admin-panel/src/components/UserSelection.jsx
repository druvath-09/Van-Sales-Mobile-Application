import React from 'react';
import { useMockData } from '../context/MockDataContext';
import { User, Check } from 'lucide-react';

const UserSelection = ({ selectedUser, onSelectUser }) => {
    const { users } = useMockData();

    return (
        <div className="user-list">
            {users.map(user => {
                const isSelected = selectedUser?.id === user.id;
                return (
                    <div
                        key={user.id}
                        onClick={() => onSelectUser(user)}
                        className={`user-item ${isSelected ? 'selected' : ''}`}
                    >
                        <User size={18} style={{ marginRight: 'var(--spacing-md)', opacity: isSelected ? 1 : 0.6 }} />
                        <span style={{ flex: 1, fontWeight: 500 }}>{user.name} <span style={{ opacity: 0.7, fontSize: '0.85rem' }}>({user.role})</span></span>
                        {isSelected && <Check size={18} />}
                    </div>
                );
            })}
        </div>
    );
};

export default UserSelection;
