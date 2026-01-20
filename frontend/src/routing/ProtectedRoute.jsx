import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../store/slices/authSlice';

function ProtectedRoute({ children }) {
    const isAuthenticated = useSelector(selectIsAuthenticated);
    
    console.log('🛡️ ProtectedRoute - isAuthenticated:', isAuthenticated);
    console.log('🛡️ ProtectedRoute - children:', children);

    if (!isAuthenticated) {
        console.log('❌ Not authenticated, redirecting to /');
        return <Navigate to="/" replace />;
    }
    
    console.log('✅ Authenticated, rendering children');
    return children;
}

export default ProtectedRoute;
