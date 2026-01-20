// components/Chat/ChatHeader.jsx
import React from 'react';
import './ChatHeader.css';

const ChatHeader = ({ sessionName }) => {
    if (!sessionName) return null;

    return (
        <div className="chat-header">
            <h2 className="chat-header-title">
                {sessionName}
                <svg
                    className="chat-header-chevron"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </h2>
        </div>
    );
};

export default ChatHeader;
