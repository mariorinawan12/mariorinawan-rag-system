import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    accessToken: localStorage.getItem('accessToken'),
    user: JSON.parse(localStorage.getItem('user') || 'null'),
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        login: (state, action) => {
            const { accessToken, user } = action.payload;
            
            state.accessToken = accessToken;
            state.user = user;
            
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('user', JSON.stringify(user));
        },
        
        logout: (state) => {
            state.accessToken = null;
            state.user = null;
            
            localStorage.removeItem('accessToken');
            localStorage.removeItem('user');
        },
    },
});

export const { login, logout } = authSlice.actions;

// Selectors
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => !!state.auth.accessToken;

export default authSlice.reducer;
