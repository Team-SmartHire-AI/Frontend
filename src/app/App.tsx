import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { logout, setAccessToken } from '../features/auth';
import { router, ROUTES } from '../router';
import {
  registerAuthFailureHandler,
  registerTokenRefreshedHandler,
} from '../services/api/axios';
import { registerAccessTokenProvider } from '../services/api/interceptors/request.interceptor';
import { store } from '../store';

function App() {
  useEffect(() => {
    registerAccessTokenProvider(() => store.getState().auth.accessToken);
    registerTokenRefreshedHandler((accessToken) => {
      store.dispatch(setAccessToken(accessToken));
    });
    registerAuthFailureHandler(() => {
      store.dispatch(logout());
      void router.navigate(ROUTES.LOGIN, { replace: true });
    });
  }, []);

  return (
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
}

export default App;
