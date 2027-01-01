// Shared slice reducer map for both the application store and test stores.
import adminCompaniesReducer from '../features/admin/store/adminCompaniesSlice';
import adminProfileReducer from '../features/admin/store/adminProfileSlice';
import authReducer from '../features/auth/store/authSlice';
import passwordRecoveryReducer from '../features/auth/store/passwordRecoverySlice';
import organizationProfileReducer from '../features/organization/store/organizationProfileSlice';
import resumeReducer from '../features/resume/store/resumeSlice';

export const rootReducer = {
  auth: authReducer,
  passwordRecovery: passwordRecoveryReducer,
  adminProfile: adminProfileReducer,
  adminCompanies: adminCompaniesReducer,
  organizationProfile: organizationProfileReducer,
  resume: resumeReducer,
};
