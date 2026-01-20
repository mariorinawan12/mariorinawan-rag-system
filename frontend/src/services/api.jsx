import axios from "axios";
import store from '../store';
import { logout } from '../store/slices/authSlice';

// Use environment variable or fallback to localhost for development
const API_BASE_URL = import.meta.env.VITE_API_URL;

const apiClient = axios.create({
    baseURL: API_BASE_URL,
});

// Request Interceptor: Attach Access Token
apiClient.interceptors.request.use(
    (config) => {
        const state = store.getState();
        const accessToken = state.auth.accessToken;
        
        if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`;
        }
        
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response Interceptor: Handle 401 - Logout on token expiry
apiClient.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error) => {
        // If 401, token expired - logout user
        if (error.response?.status === 401) {
            store.dispatch(logout());
            
            // Redirect to login if not already there
            if (window.location.pathname !== '/') {
                window.location.href = '/';
            }
        }
        
        return Promise.reject(error);
    }
);

export default apiClient;
