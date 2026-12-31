import { useDashboardLive } from './useDashboardLive';
import { useCallback, useEffect, useState } from 'react';
import { useAppSelector } from '../../../store/hooks';
import api from '../../../services/api/axios';
import { API_ENDPOINTS } from '../../../services/api/endpoints';
import type { ApiResponse } from '../../../types/api.types';
import type { Dashboard } from '../dashboard.types';

const unavailable: Dashboard = {
  user: null,
  jobs: null,
  applications: null,
  interviews: null,
};

export function useCandidateDashboard() {
  const userId = useAppSelector((state) => state.auth.user?.id);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const connected = useDashboardLive(reload);
  const [result, setResult] = useState<{ data: Dashboard; version: number; userId?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    const finish = (data: Dashboard) => {
      if (!controller.signal.aborted) setResult({ version, data, userId });
    };
    // StrictMode can clean up the first effect before its request starts.
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      api
        .get<ApiResponse<Dashboard>>(API_ENDPOINTS.CANDIDATE_DASHBOARD, {
          signal: controller.signal,
        })
        .then(({ data }) => {
          const user = data.data?.user;
          finish(
            user && user.id === userId && user.role === 'CANDIDATE' && user.status === 'ACTIVE'
              ? data.data
              : unavailable,
          );
        })
        .catch(() => finish(unavailable));
    });
    return () => controller.abort();
  }, [version, userId]);
  const current = result?.userId === userId ? result : undefined;
  return {
    data: current?.data ?? unavailable,
    pending: !current,
    refreshing: current?.version !== version,
    connected,
    reload,
  };
}
