import apiClient from "./api";

export const loginUser = async (email, password) => {
    try {
        const response = await apiClient.post('/auth/login', { email, password });
        return response.data; 
    } catch (error) {
        throw error.response?.data?.error || "Gagal Login";
    }
};

export const registerUser = async (name, email, password) => {
    try {
        const response = await apiClient.post('/auth/signup', { name, email, password });
        return response.data;
    } catch (error) {
        throw error.response?.data?.error || "Gagal Registrasi";
    }
};

export const handleGoogleLogin = async (credential) => {
    try {
        const response = await apiClient.post('/auth/google', { credential });
        return response.data;
    } catch (error) {
        throw error.response?.data?.message || "Gagal Login dengan Google";
    }
};




/**
 * Logout (Simplified - No refresh token)
 */
export const logoutUser = async () => {
    try {
        const response = await apiClient.post('/auth/logout');
        return response.data;
    } catch (error) {
        // Logout should always succeed client-side
        return { success: true };
    }
};
