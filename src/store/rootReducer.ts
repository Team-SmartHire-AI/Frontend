// Shared slice reducer map for both the application store and test stores.
import authReducer from '../features/auth/store/authSlice';
import passwordRecoveryReducer from '../features/auth/store/passwordRecoverySlice';

export const rootReducer = {
  auth: authReducer,
  passwordRecovery: passwordRecoveryReducer,
};
