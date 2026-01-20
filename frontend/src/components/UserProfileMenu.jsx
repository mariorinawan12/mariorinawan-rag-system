import React, { useState, useRef, useEffect } from 'react';
import './UserProfileMenu.css';

const UserProfileMenu = ({ userEmail, onLogout, isCollapsed }) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className={`user-profile-menu ${isCollapsed ? 'collapsed' : ''}`} ref={menuRef}>
            <button 
                className="user-profile-trigger"
                onClick={() => setIsOpen(!isOpen)}
            >
                {!isCollapsed && (
                    <div className="user-info-inline">
                        <span className="user-email-small">{userEmail || 'No email'}</span>
                    </div>
                )}
                <svg className="chevron-icon" width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
            </button>

            {isOpen && (
                <div className={`user-dropdown ${isCollapsed ? 'collapsed-dropdown' : ''}`}>
                    <div className="dropdown-header">
                        <span className="dropdown-email">{userEmail || 'No email'}</span>
                    </div>
                    <div className="dropdown-divider"></div>
                    <button className="dropdown-item logout" onClick={onLogout}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                            <polyline points="16 17 21 12 16 7"/>
                            <line x1="21" y1="12" x2="9" y2="12"/>
                        </svg>
                        Logout
                    </button>
                </div>
            )}
        </div>
    );
};

export default UserProfileMenu;
