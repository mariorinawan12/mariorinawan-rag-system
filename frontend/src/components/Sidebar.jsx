import React, { useState } from 'react';
import './Sidebar.css';
import UserProfileMenu from './UserProfileMenu';
import { useTheme } from '../hooks/useTheme';

const Sidebar = ({
  onViewChange,
  onNewChatRequest,
  sidebarSessions = [],
  onSessionClick,
  currentSessionId,
  onDeleteSession,
  onLogout,
  isCollapsed,
  setIsCollapsed,
  user
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [menuOpenId, setMenuOpenId] = useState(null);
  const { theme, toggleTheme } = useTheme();

  const filteredSessions = sidebarSessions.filter(s =>
    s?.session_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleMenu = (e, id) => {
    e.stopPropagation();
    setMenuOpenId(menuOpenId === id ? null : id);
  };

  return (
    <aside className={`sidebar-mac ${isCollapsed ? 'collapsed' : ''}`}>
      {/* Header */}
      <div className="sb-header-mac">
        <div className="header-controls">
          {/* Theme Toggle */}
          <button 
            className="btn-theme-toggle" 
            onClick={toggleTheme} 
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          >
            {theme === 'dark' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/>
                <line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
              </svg>
            )}
          </button>

          {/* Traffic Lights - Hidden when collapsed */}
          {!isCollapsed && (
            <div className="traffic-lights-mac">
              {/* <div className="traffic-dot red"><span className="traffic-symbol">×</span></div>
              <div className="traffic-dot yellow"><span className="traffic-symbol">−</span></div>
              <div className="traffic-dot green"><span className="traffic-symbol">+</span></div> */}
            </div>
          )}

          {/* Toggle Button */}
          <button 
            className="btn-toggle-mac" 
            onClick={() => setIsCollapsed(!isCollapsed)} 
            title={isCollapsed ? "Expand" : "Collapse"}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="9" y1="3" x2="9" y2="21" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="sb-main-content-mac">
        {!isCollapsed ? (
          <>
            <div className="new-chat-wrapper-mac">
              <button className="btn-new-chat-mac" onClick={onNewChatRequest}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                New Chat
              </button>
            </div>

            <div className="sb-search-wrapper-mac">
              <input
                type="text"
                className="sb-search-input-mac"
                placeholder="Search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="sb-list-mac">
              <div className="section-title-mac">Recent</div>
              {filteredSessions.length === 0 ? (
                <div className="empty-sessions">
                  <span>No conversations yet</span>
                </div>
              ) : (
                filteredSessions.map(session => (
                  <div
                    key={session.session_id}
                    className={`session-row-mac ${session.session_id === currentSessionId ? 'active' : ''}`}
                    onClick={() => onSessionClick(session.session_id)}
                  >
                    <svg className="session-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                    <div className="s-name-mac">{session.session_name}</div>
                    <button className="dots-btn-mac" onClick={(e) => toggleMenu(e, session.session_id)}>
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                        <circle cx="8" cy="3" r="1.5" fill="currentColor"/>
                        <circle cx="8" cy="8" r="1.5" fill="currentColor"/>
                        <circle cx="8" cy="13" r="1.5" fill="currentColor"/>
                      </svg>
                    </button>
                    {menuOpenId === session.session_id && (
                      <div className="mac-context-menu">
                        <button 
                          className="mac-menu-item delete" 
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSession(session.session_id, session.session_name);
                            setMenuOpenId(null);
                          }}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 6H5H21" />
                            <path d="M8 6V4C8 3.44772 8.44772 3 9 3H15C15.5523 3 16 3.44772 16 4V6M19 6V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V6H19Z" />
                          </svg>
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          <div className="sb-list-mac collapsed-list">
            <button className="collapsed-icon-btn" onClick={onNewChatRequest} title="New Chat">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="sb-footer-mac">
        <div className="nav-item-mac" onClick={() => onViewChange('knowledge_base')} title="Knowledge Base">
          <svg className="nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
          {!isCollapsed && <span>Knowledge Base</span>}
        </div>
        <div className="footer-divider"></div>
        <UserProfileMenu 
          userEmail={user?.email}
          onLogout={onLogout}
          isCollapsed={isCollapsed}
        />
      </div>

      {menuOpenId && <div className="click-overlay-mac" onClick={() => setMenuOpenId(null)} />}
    </aside>
  );
};

export default Sidebar;
