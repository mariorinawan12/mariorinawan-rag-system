import { configureStore } from '@reduxjs/toolkit';

// Import slices (nanti kita bikin)
 import authReducer from './slices/authSlice';
 import uploadReducer from './slices/uploadSlice'
// import sessionReducer from './slices/sessionSlice';
// import toastReducer from './slices/toastSlice';

const store = configureStore({
    reducer: {
        // Nanti kita uncomment ini
         auth: authReducer,
         upload: uploadReducer
        // session: sessionReducer,
        // toast: toastReducer,
    },
});

export default store;
