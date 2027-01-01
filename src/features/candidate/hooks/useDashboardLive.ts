import { useEffect, useRef, useState } from 'react';
import { useAppSelector } from '../../../store/hooks';
import { API_ENDPOINTS } from '../../../services/api/endpoints';

export function useDashboardLive(reload: () => void) {
  const token = useAppSelector((state) => state.auth.accessToken);
  const [connectedToken, setConnectedToken] = useState<string>();
  const reconnecting = useRef(false);
  useEffect(() => {
    if (!token) return;
    let stopped = false;
    let socket: WebSocket | undefined;
    let retry: number | undefined;
    let debounce: number | undefined;
    let attempts = 0;
    const refresh = () => {
      if (!document.hidden) {
        window.clearTimeout(debounce);
        debounce = window.setTimeout(reload, 200);
      }
    };
    function connect() {
      if (stopped || typeof WebSocket === 'undefined') return;
      const url = new URL(import.meta.env.VITE_API_BASE_URL ?? '/api/v1', window.location.origin);
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      url.pathname = url.pathname.replace(/\/$/, '') + API_ENDPOINTS.CANDIDATE_DASHBOARD + '/live';
      socket = new WebSocket(url);
      socket.onopen = () => {
        if (!stopped) socket?.send('Bearer ' + token);
      };
      socket.onmessage = (event) => {
        if (stopped) return;
        try {
          const { type } = JSON.parse(event.data);
          if (type === 'dashboard.connected') {
            setConnectedToken(token ?? undefined);
            if (attempts || reconnecting.current) refresh();
            reconnecting.current = true;
            attempts = 0;
          } else if (type === 'dashboard.updated') refresh();
        } catch {
          socket?.close();
        }
      };
      socket.onclose = (event) => {
        if (stopped) return;
        setConnectedToken(undefined);
        // A rejected credential must not be replayed. Axios owns session recovery.
        if (event.code === 1008) {
          reconnecting.current = true;
          refresh();
          return;
        }
        retry = window.setTimeout(connect, Math.min(30000, 1000 * 2 ** attempts++));
      };
    }
    queueMicrotask(connect);
    const poll = window.setInterval(refresh, 35000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      stopped = true;
      window.clearTimeout(retry);
      window.clearTimeout(debounce);
      window.clearInterval(poll);
      document.removeEventListener('visibilitychange', refresh);
      socket?.close();
    };
  }, [token, reload]);
  return !!token && connectedToken === token;
}
