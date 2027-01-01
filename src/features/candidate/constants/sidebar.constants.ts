import { ROUTES } from '../../../router/routes';
import {
  House,
  Search,
  ClipboardList,
  Star,
  Clock3,
  CircleUserRound,
  Bell,
  Settings,
} from 'lucide-react';

export const CANDIDATE_SIDEBAR_ITEMS = [
  [House, 'Overview', ROUTES.HOME],
  [Search, 'Find jobs', ROUTES.CANDIDATE_JOBS],
  [ClipboardList, 'My applications', ROUTES.CANDIDATE_APPLICATIONS],
  [Star, 'Saved jobs', ROUTES.CANDIDATE_SAVED_JOBS],
  [Clock3, 'Interviews', ROUTES.CANDIDATE_INTERVIEWS],
  [CircleUserRound, 'Profile', ROUTES.CANDIDATE_PROFILE],
  [Bell, 'Notifications', ROUTES.CANDIDATE_NOTIFICATIONS],
  [Settings, 'Account settings', ROUTES.CANDIDATE_SETTINGS],
] as const;
