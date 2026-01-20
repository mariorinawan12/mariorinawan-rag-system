import { createSlice } from '@reduxjs/toolkit';

const uploadSlice = createSlice({
    name: 'upload',
    initialState: {
        pendingUploads: []
    },
    reducers: {
        addPendingUploads: (state, action) => {
            state.pendingUploads = [...state.pendingUploads, ...action.payload];
        },
        removePendingUpload: (state, action) => {
            state.pendingUploads = state.pendingUploads.filter(
                f => f.item_id !== action.payload
            );
        },
        clearPendingUploads: (state) => {
            state.pendingUploads = [];
        }
    }
});

export const { addPendingUploads, removePendingUpload, clearPendingUploads } = uploadSlice.actions;
export default uploadSlice.reducer;
