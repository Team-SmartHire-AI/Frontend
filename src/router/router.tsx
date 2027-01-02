import { createBrowserRouter } from 'react-router-dom';
import {
  AdminProfilePage,
  CompanyDetailsPage,
  CompanyJobsPage,
  CompanyVerificationPage,
} from '../features/admin';
import { CandidateProfilePage } from '../features/candidate';
import { OrganizationProfilePage } from '../features/organization';
import {
  CandidateRegister,
  ForgotPasswordPage,
  LoginPage,
  OtpVerificationPage,
  RecruiterRegisterPage,
  ResetPasswordPage,
  VerifyOtpPage,
} from '../features/auth';
import { CandidateDashboard } from '../features/candidate/pages/CandidateDashboard';
import { AdminLayout, CandidateLayout, OrganizationLayout } from '../layouts';
import { AdminLoginPage } from '../features/auth/pages/AdminLoginPage';
import { AdminDashboard } from '../features/auth/pages/AdminDashboard';
import { AdminRouteGuard } from './AdminRouteGuard';
import { CandidateRouteGuard } from './CandidateRouteGuard';
import { RecruiterRouteGuard, RoleHomeRoute } from './RecruiterRouteGuard';
import {
  GuestOnlyRoute,
  ProtectedRoute,
  ResetPasswordRoute,
  VerifyEmailRoute,
} from './AuthGuards';
import { ROUTES } from './routes';

export const router = createBrowserRouter([
  { path: ROUTES.ADMIN_LOGIN, element: <AdminLoginPage /> },
  { path: ROUTES.ADMIN_DASHBOARD, element: <AdminDashboard /> },
  {
    element: <AdminRouteGuard />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { path: ROUTES.ADMIN_PROFILE, element: <AdminProfilePage /> },
          { path: ROUTES.ADMIN_COMPANIES, element: <CompanyVerificationPage /> },
          { path: ROUTES.ADMIN_COMPANY_DETAILS, element: <CompanyDetailsPage /> },
          { path: ROUTES.ADMIN_COMPANY_JOBS, element: <CompanyJobsPage /> },
        ],
      },
    ],
  },
  {
    element: <RecruiterRouteGuard />,
    children: [
      {
        element: <OrganizationLayout />,
        children: [
          {
            path: ROUTES.ORGANIZATION_PROFILE,
            element: <OrganizationProfilePage />,
          },
        ],
      },
    ],
  },
  {
    element: <CandidateRouteGuard />,
    children: [
      {
        element: <CandidateLayout />,
        children: [
          {
            path: ROUTES.CANDIDATE_PROFILE,
            element: <CandidateProfilePage />,
          },
        ],
      },
    ],
  },
  {
    path: ROUTES.HOME,
    element: (
      <ProtectedRoute>
        <RoleHomeRoute />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <CandidateDashboard /> },
      // Reserved destinations render only the shared candidate layout.
      ...[
        ROUTES.CANDIDATE_JOBS,
        ROUTES.CANDIDATE_APPLICATIONS,
        ROUTES.CANDIDATE_SAVED_JOBS,
        ROUTES.CANDIDATE_INTERVIEWS,
        ROUTES.CANDIDATE_NOTIFICATIONS,
        ROUTES.CANDIDATE_SETTINGS,
        ROUTES.CANDIDATE_HELP,
        ROUTES.CANDIDATE_RESUMES,
        ROUTES.CANDIDATE_PRACTICE,
      ].map((path) => ({ path, element: null })),
    ],
  },
  {
    path: ROUTES.LOGIN,
    element: (
      <GuestOnlyRoute>
        <LoginPage />
      </GuestOnlyRoute>
    ),
  },
  {
    path: ROUTES.RECRUITER_REGISTER,
    element: (
      <GuestOnlyRoute>
        <RecruiterRegisterPage />
      </GuestOnlyRoute>
    ),
  },
  {
    path: ROUTES.VERIFY_EMAIL,
    element: (
      <VerifyEmailRoute>
        <OtpVerificationPage />
      </VerifyEmailRoute>
    ),
  },
  {
    path: ROUTES.REGISTER,
    element: (
      <GuestOnlyRoute>
        <CandidateRegister />
      </GuestOnlyRoute>
    ),
  },
  {
    path: ROUTES.VERIFY_OTP,
    element: (
      <VerifyEmailRoute>
        <VerifyOtpPage />
      </VerifyEmailRoute>
    ),
  },
  {
    path: ROUTES.FORGOT_PASSWORD,
    element: (
      <VerifyEmailRoute>
        <ForgotPasswordPage />
      </VerifyEmailRoute>
    ),
  },
  {
    path: ROUTES.RESET_PASSWORD,
    element: (
      <ResetPasswordRoute>
        <ResetPasswordPage />
      </ResetPasswordRoute>
    ),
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
