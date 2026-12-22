// Shared slice reducer map for both the application store and test stores.
// Add feature slice reducers here (for example: auth: authReducer).
import authReducer from '../features/auth/store/authSlice';

export const rootReducer = {
    auth: authReducer
};
