import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppSelector } from '../../../store/hooks';
import api from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import {
  API_ERROR_KINDS,
  API_ERROR_MESSAGES,
} from '../../../services/api/constants/axios.constants';
import { isNormalizedApiError } from '../../../services/api/interceptors/response.interceptor';
import type { ApiResponse } from '../../../types/api.types';
import { DASHBOARD_FAILURES, DASHBOARD_UNAVAILABLE } from '../constants/dashboard.constants';
import type { Dashboard } from '../types/dashboard.types';
import { useDashboardLive } from './useDashboardLive';

const unavailable: Dashboard = {
  user: null,
  jobs: null,
  applications: null,
  interviews: null,
};

function dashboardFailure(error: unknown) {
  if (!isNormalizedApiError(error)) return { message: DASHBOARD_UNAVAILABLE };
  const { status, kind } = error;
  if (kind === API_ERROR_KINDS.TIMEOUT) return { message: API_ERROR_MESSAGES.TIMEOUT };
  if (kind === API_ERROR_KINDS.NETWORK) return { message: API_ERROR_MESSAGES.NETWORK };
  return { status, message: DASHBOARD_FAILURES[status ?? 0] ?? DASHBOARD_UNAVAILABLE };
}

interface Result {
  session: number;
  userId: string;
  data: Dashboard;
  failure?: { status?: number; message: string };
}

export function useCandidateDashboard() {
  const userId = useAppSelector((state) => state.auth.user?.id);
  const session = useAppSelector((state) => state.auth.sessionGeneration);
  const [result, setResult] = useState<Result>();
  const [busy, setBusy] = useState(false);
  const request = useRef<() => void>(() => {});
  const reload = useCallback(() => request.current(), []);
  const connected = useDashboardLive(reload);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const { signal } = controller;
    let running = false;
    let queued = false;

    // Each session owns one active GET and at most one follow-up refresh.
    async function load(owner: string) {
      if (signal.aborted) return;
      if (running) {
        queued = true;
        return;
      }
      running = true;
      setBusy(true);
      do {
        queued = false;
        try {
          const { data } = await api.get<ApiResponse<Dashboard>>(
            API_ENDPOINTS.CANDIDATE_DASHBOARD,
            { signal },
          );
          if (signal.aborted) return;
          const user = data.data?.user;
          if (!user || user.id !== owner || user.role !== 'CANDIDATE' || user.status !== 'ACTIVE') {
            setResult({ session, userId: owner, data: unavailable });
            break;
          }
          setResult({ session, userId: owner, data: data.data });
        } catch (error) {
          if (signal.aborted) return;
          if (isNormalizedApiError(error) && error.isCancelled) break;
          const failure = dashboardFailure(error);
          setResult({ session, userId: owner, data: unavailable, failure });
          if (failure.status === 401 || failure.status === 403) break;
        }
      } while (queued);
      running = false;
      setBusy(false);
    }

    request.current = () => void load(userId);
    queueMicrotask(request.current);
    return () => {
      request.current = () => {};
      controller.abort();
    };
  }, [session, userId]);

  const current = result?.session === session && result.userId === userId ? result : undefined;
  return {
    data: current?.data ?? unavailable,
    failure: current?.failure,
    pending: !current,
    refreshing: busy || !current,
    connected,
    reload,
  };
}
