import { createBrowserRouter, Navigate } from 'react-router-dom';
import {
  CandidateRegister,
  ForgotPasswordRoutePage,
  LoginPage,
  ResetPasswordRoutePage,
  VerifyOtpRoutePage,
} from '../features/auth';
import { ROUTES } from './routes';

export const router = createBrowserRouter([
  {
    path: ROUTES.HOME,
    element: <Navigate to={ROUTES.LOGIN} replace />,
  },
  {
    path: ROUTES.LOGIN,
    element: <LoginPage />,
  },
  {
    path: ROUTES.REGISTER,
    element: <CandidateRegister />,
  },
  {
    path: ROUTES.VERIFY_OTP,
    element: <VerifyOtpRoutePage />,
  },
  {
    path: ROUTES.FORGOT_PASSWORD,
    element: <ForgotPasswordRoutePage />,
  },
  {
    path: ROUTES.RESET_PASSWORD,
    element: <ResetPasswordRoutePage />,
  },

  // Add feature, auth, or protected layout routes here
  {
    path: ROUTES.NOT_FOUND,
    element: (
      <main className="min-h-screen bg-[#f7f8fb] text-[#1d3157] flex items-center justify-center p-6">
        <h1 className="text-xl font-semibold">404 — Page Not Found</h1>
      </main>
    ),
  },
]);
