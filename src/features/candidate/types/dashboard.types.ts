type Numeric = string | number | null;
export interface Job {
  id: string;
  title: string;
  description?: string | null;
  employment_type: string;
  work_mode: string;
  salary_min?: Numeric;
  salary_max?: Numeric;
  experience_min?: Numeric;
  experience_max?: Numeric;
  location?: string | null;
  status: string;
  deadline?: string | null;
  created_at: string;
}
export interface Application {
  id: string;
  candidate_id: string;
  job_id: string;
  job_title?: string | null;
  status: string;
  applied_at: string;
}
export interface Schedule {
  id: string;
  interview_id: string;
  interview_scheduled_at: string | null;
  status: string;
  candidate_response?: string | null;
}
export interface Dashboard {
  stale?: Partial<Record<'jobs' | 'applications' | 'interviews', string>>;
  degraded?: boolean;
  user: { id: string; name: string; role: 'CANDIDATE'; status: 'ACTIVE' } | null;
  jobs: Job[] | null;
  applications: Application[] | null;
  interviews: Schedule[] | null;
}
