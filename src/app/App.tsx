import { consumeGoogleRedirect } from '../features/auth/services/googleRedirect';
import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { logout, refreshSessionThunk, setAccessToken } from '../features/auth';
import { router, ROUTES } from '../router';
import {
  registerAuthFailureHandler,
  registerTokenRefreshedHandler,
} from '../services/api/axios';
import { registerAccessTokenProvider } from '../services/api/interceptors/request.interceptor';
import { store } from '../store';

let bootstrapPromise: Promise<unknown> | null = null;

function App() {
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    registerAccessTokenProvider(() => store.getState().auth.accessToken);
    registerTokenRefreshedHandler((accessToken) => {
      store.dispatch(setAccessToken(accessToken));
    });
    registerAuthFailureHandler(() => {
      store.dispatch(logout());
      void router.navigate(ROUTES.LOGIN, { replace: true });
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
