import React from 'react';
import { useNavigate } from 'react-router-dom';
import './NotFoundPage.css';

function NotFoundPage() {
    const navigate = useNavigate();
    
    return (
        <div className="not-found-page">
            <div className="not-found-content">
                <h1>404</h1>
                <h2>Halaman Tidak Ditemukan</h2>
                <p>Maaf, halaman yang Anda cari tidak ada.</p>
                <button 
                    className="back-to-chat-btn"
                    onClick={() => navigate('/chat')}
                >
                    Kembali ke Chat
                </button>
            </div>
        </div>
    );
}

export default NotFoundPage;
