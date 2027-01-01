import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAccessDenied } from '../../../services/api/refresh';
import { logout } from '../../auth/store/authSlice';
import { adminProfileService } from '../services/adminProfile.service';
import type {
  AdminProfile,
  UpdateAdminProfilePayload,
} from '../types/adminProfile.types';
import { extractAdminErrorMessage } from './adminError';

export interface AdminProfileThunkError {
  message: string;
  kind: 'denied' | 'unavailable';
}

export const fetchAdminProfileThunk = createAsyncThunk<
  AdminProfile,
  void,
  { rejectValue: AdminProfileThunkError }
>('adminProfile/fetch', async (_, { dispatch, rejectWithValue, signal }) => {
  try {
    const response = await adminProfileService.getProfile(signal);
    return response.data.profile;
  } catch (error) {
    if (isAccessDenied(error)) {
      dispatch(logout());
      return rejectWithValue({
        message: extractAdminErrorMessage(error, 'Administrator access denied.'),
        kind: 'denied',
      });
    }
    return rejectWithValue({
      message: extractAdminErrorMessage(
        error,
        'Unable to verify administrator access. Check your connection and try again.',
      ),
      kind: 'unavailable',
    });
  }
});

export const updateAdminProfileThunk = createAsyncThunk<
  AdminProfile,
  UpdateAdminProfilePayload,
  { rejectValue: AdminProfileThunkError }
>('adminProfile/update', async (payload, { dispatch, rejectWithValue }) => {
  try {
    const response = await adminProfileService.updateProfile(payload);
    return response.data.profile;
  } catch (error) {
    if (isAccessDenied(error)) {
      dispatch(logout());
      return rejectWithValue({
        message: extractAdminErrorMessage(error, 'Administrator access denied.'),
        kind: 'denied',
      });
    }
    return rejectWithValue({
      message: extractAdminErrorMessage(error, 'Failed to update admin profile.'),
      kind: 'unavailable',
    });
  }
});
