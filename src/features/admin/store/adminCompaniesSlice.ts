import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { adminSignedIn, logout } from '../../auth/store/authSlice';
import {
  loginThunk,
  logoutThunk,
  refreshSessionThunk,
  resetPasswordThunk,
} from '../../auth/store/authThunk';
import { recomputeCompanyStats } from '../pages/companies/companyDetails.data';
import type {
  AdminCompaniesState,
  AdminCompany,
} from '../types/adminCompanies.types';
import { fetchAdminCompaniesThunk } from './adminCompaniesThunk';

const EMPTY_STATS = {
  total: 0,
  verified: 0,
  pending: 0,
  rejected: 0,
  flagged: 0,
};

const EMPTY_PAGINATION = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
};

const initialState: AdminCompaniesState = {
  companies: [],
  stats: EMPTY_STATS,
  pagination: EMPTY_PAGINATION,
  loading: false,
  unavailable: false,
  error: null,
};

const adminCompaniesSlice = createSlice({
  name: 'adminCompanies',
  initialState,
  reducers: {
    resetAdminCompanies() {
      return initialState;
    },
    upsertAdminCompany(state, action: PayloadAction<AdminCompany>) {
      const index = state.companies.findIndex(
        (company) => company.id === action.payload.id,
      );
      if (index >= 0) {
        state.companies[index] = action.payload;
      } else {
        state.companies.unshift(action.payload);
        state.pagination.total += 1;
        state.stats = recomputeCompanyStats(state.companies);
      }
    },
    removeAdminCompany(state, action: PayloadAction<string>) {
      const removed = state.companies.find(
        (company) => company.id === action.payload,
      );
      if (!removed) {
        return;
      }
      state.companies = state.companies.filter(
        (company) => company.id !== action.payload,
      );
      state.pagination.total = Math.max(0, state.pagination.total - 1);
      state.pagination.totalPages = Math.max(
        1,
        Math.ceil(state.pagination.total / state.pagination.limit),
      );
      state.stats.total = Math.max(0, state.stats.total - 1);
      state.stats[removed.status] = Math.max(
        0,
        state.stats[removed.status] - 1,
      );
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminCompaniesThunk.pending, (state) => {
        state.loading = true;
        state.unavailable = false;
        state.error = null;
      })
      .addCase(fetchAdminCompaniesThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.companies = action.payload.companies;
        state.stats = action.payload.stats;
        state.pagination = action.payload.pagination;
        state.unavailable = false;
        state.error = null;
      })
      .addCase(fetchAdminCompaniesThunk.rejected, (state, action) => {
        if (action.meta.aborted) {
          return;
        }
        state.loading = false;
        state.unavailable = action.payload?.kind !== 'denied';
        state.error =
          action.payload?.message ??
          'Unable to load companies. Check your connection and try again.';
      })
      .addCase(logout, () => initialState)
      .addCase(adminSignedIn, () => initialState)
      .addCase(loginThunk.fulfilled, () => initialState)
      .addCase(logoutThunk.fulfilled, () => initialState)
      .addCase(logoutThunk.rejected, () => initialState)
      .addCase(resetPasswordThunk.fulfilled, () => initialState)
      .addCase(refreshSessionThunk.rejected, (state, action) => {
        if (action.payload === 'denied') {
          return initialState;
        }
        return state;
      });
  },
});

export const {
  resetAdminCompanies,
  upsertAdminCompany,
  removeAdminCompany,
} = adminCompaniesSlice.actions;
export default adminCompaniesSlice.reducer;
