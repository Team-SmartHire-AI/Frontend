import { configureStore } from '@reduxjs/toolkit';
import { rootReducer } from './rootReducer';
import type { AuthState } from '../features/auth/types/auth.types';

export const store = configureStore({
  reducer: rootReducer,
  devTools: import.meta.env.DEV && {
    // Thunk metadata can include credentials. Only show the action name for auth.
    actionSanitizer: (action) =>
      action.type.startsWith('auth/') ? ({ type: action.type } as typeof action) : action,
    stateSanitizer: (state) => {
      const { auth } = state as { auth: AuthState };
      return { ...state, auth: { ...auth, accessToken: null, user: auth.user?.role } };
    },
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
