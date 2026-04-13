import React from 'react';
import { Bell, User, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLocation } from 'react-router-dom';
import './Header.css';

const Header = () => {
    const { user } = useAuth();
    const location = useLocation();

    const getPageTitle = () => {
        const path = location.pathname;
        if (path === '/') return 'Dashboard';
        if (path === '/create-plan') return 'Create Journey Plan';
        if (path === '/plans') return 'Active Plans';
        if (path.startsWith('/plans/')) return 'Plan Details';
        return 'Dashboard';
    };

    return (
        <header className="header">
            <div className="header-left">
                <h1 className="page-title">{getPageTitle()}</h1>
            </div>

            <div className="header-right">
                <button className="icon-btn">
                    <Bell size={20} />
                    <span className="notification-badge"></span>
                </button>

                <div className="user-profile-menu">
                    <div className="avatar">
                        <User size={20} color="var(--primary)" />
                    </div>
                    <div className="user-info">
                        <span className="user-name">{user?.username || 'Admin User'}</span>
                        <span className="user-role">Administrator</span>
                    </div>
                </div>
            </div>


        </header>
    );
};

export default Header;
