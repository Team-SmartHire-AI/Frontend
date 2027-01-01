import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAccessDenied } from '../../../services/api/refresh';
import { logout } from '../../auth/store/authSlice';
import { adminCompaniesService } from '../services/adminCompanies.service';
import type {
  AdminCompaniesQueryParams,
  AdminCompaniesResponseData,
} from '../types/adminCompanies.types';
import { extractAdminErrorMessage } from './adminError';

export interface AdminCompaniesThunkError {
  message: string;
  kind: 'denied' | 'unavailable';
}

export const fetchAdminCompaniesThunk = createAsyncThunk<
  AdminCompaniesResponseData,
  AdminCompaniesQueryParams | undefined,
  { rejectValue: AdminCompaniesThunkError }
>('adminCompanies/fetch', async (params, { dispatch, rejectWithValue, signal }) => {
  try {
    const response = await adminCompaniesService.getCompanies(params, signal);
    return response.data;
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
        'Unable to load companies. Check your connection and try again.',
      ),
      kind: 'unavailable',
    });
  }
});
