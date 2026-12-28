import { configureStore } from '@reduxjs/toolkit';
import { endSessionRequests } from '../services/api/session';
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

let generation = store.getState().auth.sessionGeneration;
store.subscribe(() => {
  const next = store.getState().auth.sessionGeneration;
  if (generation !== next) {
    generation = next;
    endSessionRequests();
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
