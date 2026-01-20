import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { login, logout, selectIsAuthenticated } from './store/slices/authSlice';
import { logoutUser } from './services/auth.api';
import './App.css';

// Pages
import LoginPage from './components/LoginPage';
import ChatPage from './pages/ChatPage';
import KnowledgeBasePage from './pages/KnowledgeBasePage';
import NotFoundPage from './pages/NotFoundPage';

// Routing
import ProtectedRoute from './routing/ProtectedRoute';

function App() {
    const dispatch = useDispatch();
    const isAuthenticated = useSelector(selectIsAuthenticated);

    const handleLoginSuccess = (response) => {
        console.log('📥 Login successful:', response);
        
        // response should contain: { accessToken, user }
        dispatch(login({
            accessToken: response.accessToken,
            user: response.user
        }));
    };

    const handleLogout = async () => {
        if (window.confirm("Apakah Anda yakin ingin keluar?")) {
            try {
                await logoutUser();
            } catch (error) {
                console.error('Logout error:', error);
            } finally {
                dispatch(logout());
            }
        }
    };

    return (
        <Routes>
            {/* Public Route - Login */}
            <Route 
                path="/" 
                element={
                    isAuthenticated ? (
                        <Navigate to="/chat" replace />
                    ) : (
                        <LoginPage onLoginSuccess={handleLoginSuccess} />
                    )
                } 
            />

            {/* Protected Routes - Chat */}
            <Route 
                path="/chat" 
                element={
                    <ProtectedRoute>
                        <ChatPage onLogout={handleLogout} />
                    </ProtectedRoute>
                } 
            />

            <Route 
                path="/chat/:sessionId" 
                element={
                    <ProtectedRoute>
                        <ChatPage onLogout={handleLogout} />
                    </ProtectedRoute>
                } 
            />

            {/* Protected Route - Knowledge Base */}
            <Route 
                path="/knowledge-base" 
                element={
                    <ProtectedRoute>
                        <KnowledgeBasePage onLogout={handleLogout} />
                    </ProtectedRoute>
                } 
            />

            {/* 404 Route */}
            <Route path="*" element={<NotFoundPage />} />
        </Routes>
    );
}

export default App;
