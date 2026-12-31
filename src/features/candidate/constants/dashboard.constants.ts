import { ROUTES } from '../../../router/routes';
import { CalendarDays, CircleUserRound, FileUp, Mic, Send } from 'lucide-react';

export const CANDIDATE_DASHBOARD_COLORS = [
  { background: 'bg-[#efedff]', text: 'text-[#7256f6]' },
  { background: 'bg-[#ecf1ff]', text: 'text-[#4569ed]' },
  { background: 'bg-[#e6f6f1]', text: 'text-[#088465]' },
] as const;

export const CANDIDATE_DASHBOARD_METRICS = [
  ['Applications sent', Send, ROUTES.CANDIDATE_APPLICATIONS],
  ['Interviews scheduled', CalendarDays, ROUTES.CANDIDATE_INTERVIEWS],
  ['Account status', CircleUserRound, ROUTES.CANDIDATE_PROFILE],
] as const;

export const CANDIDATE_DASHBOARD_STEPS = [
  [
    'Complete your profile',
    'Add your latest experience',
    CircleUserRound,
    ROUTES.CANDIDATE_PROFILE,
  ],
  ['Upload your resume', 'Keep your CV up to date', FileUp, ROUTES.CANDIDATE_RESUMES],
  ['Practice an interview', 'Build confidence with AI', Mic, ROUTES.CANDIDATE_PRACTICE],
] as const;
