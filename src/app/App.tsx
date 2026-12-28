import { consumeGoogleRedirect } from '../features/auth/services/googleRedirect';
import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { logout, refreshSessionThunk } from '../features/auth';
import { router, ROUTES } from '../router';
import {
  registerAuthFailureHandler,
  registerTokenRefreshedHandler,
} from '../services/api/axios';
import { registerAccessTokenProvider } from '../services/api/interceptors/request.interceptor';
import { registerSessionUserProvider } from '../services/api/refresh';
import { sessionRestored } from '../features/auth/store/authSlice';
import { store } from '../store';

let bootstrapPromise: Promise<unknown> | null = null;

function App() {
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    registerAccessTokenProvider(() => store.getState().auth.accessToken);
    registerSessionUserProvider(() => store.getState().auth.user);
    registerTokenRefreshedHandler((session) => {
      store.dispatch(sessionRestored(session));
    });
    registerAuthFailureHandler(() => {
      store.dispatch(logout());
      const target = window.location.pathname === ROUTES.ADMIN_DASHBOARD
        ? ROUTES.ADMIN_LOGIN : ROUTES.LOGIN;
      void router.navigate(target, { replace: true });
    });

    if (!bootstrapPromise) {
      const fromGoogle = consumeGoogleRedirect() && window.location.pathname === ROUTES.HOME;
      bootstrapPromise = store.dispatch(refreshSessionThunk()).then((action) => {
        if (fromGoogle && refreshSessionThunk.rejected.match(action)) {
          return router.navigate(ROUTES.LOGIN + '?error=google_session', { replace: true });
        }
      });
    }

    void bootstrapPromise.finally(() => {
      setIsBootstrapping(false);
    });

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void store.dispatch(refreshSessionThunk());
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  if (isBootstrapping) {
    return null;
  }

  return (
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
}

export default App;
