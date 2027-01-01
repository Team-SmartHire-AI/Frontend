import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useCandidateDashboard } from '../../src/features/candidate/hooks/useCandidateDashboard';
import { useDashboardLive } from '../../src/features/candidate/hooks/useDashboardLive';
import { API_ERROR_KINDS } from '../../src/services/api/constants/axios.constants';

const { get, auth } = vi.hoisted(() => ({
  get: vi.fn(),
  auth: {
    user: { id: crypto.randomUUID(), role: 'CANDIDATE', status: 'ACTIVE' },
    sessionGeneration: 1,
    accessToken: '',
  },
}));
vi.mock('../../src/services/api/axios', () => ({ default: { get } }));
vi.mock('../../src/store/hooks', () => ({
  useAppSelector: (select: (state: { auth: typeof auth }) => unknown) => select({ auth }),
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  auth.accessToken = '';
  get.mockReset();
});

test('bursts queue one refresh and only unmount aborts the active read', async () => {
  let finish!: (value: unknown) => void;
  get.mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const { result, unmount } = renderHook(useCandidateDashboard);
  await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
  act(() => {
    for (let i = 0; i < 10; i++) result.current.reload();
  });
  expect(get).toHaveBeenCalledTimes(1);
  expect(get.mock.calls[0][1].signal.aborted).toBe(false);
  await act(async () =>
    finish({ data: { data: { user: auth.user, jobs: [], applications: [], interviews: [] } } }),
  );
  expect(result.current.data.user?.id).toBe(auth.user.id);
  expect(get).toHaveBeenCalledTimes(2);
  unmount();
  expect(get.mock.calls[1][1].signal.aborted).toBe(true);
});

test.each([401, 403, 502, 503, 504])(
  'preserves HTTP status %i without exposing the server message',
  async (status) => {
    get.mockRejectedValue({
      kind: API_ERROR_KINDS.HTTP,
      status,
      message: 'private detail',
      isCancelled: false,
    });
    const { result } = renderHook(useCandidateDashboard);
    await waitFor(() => expect(result.current.failure?.status).toBe(status));
    expect(result.current.failure?.message).not.toContain('private detail');
    expect(result.current.data.user).toBeNull();
  },
);

test.each([1006, 1011])(
  'refreshes on first authentication, waits on 1008 and retries %i',
  async (code) => {
    vi.useFakeTimers();
    const sockets: Socket[] = [];
    class Socket {
      onclose!: (event: { code: number }) => void;
      onmessage!: (event: { data: string }) => void;
      close = vi.fn();
      constructor() {
        sockets.push(this);
      }
    }
    vi.stubGlobal('WebSocket', Socket);
    auth.accessToken = crypto.randomUUID();
    const reload = vi.fn();
    const { rerender } = renderHook(() => useDashboardLive(reload));
    const advance = async (ms: number) =>
      act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
      });
    await advance(0);
    act(() => sockets[0].onmessage({ data: JSON.stringify({ type: 'dashboard.connected' }) }));
    expect(reload).toHaveBeenCalledOnce();
    reload.mockClear();
    act(() => sockets[0].onclose({ code: 1008 }));
    await advance(5000);
    expect(sockets).toHaveLength(1);
    expect(reload).toHaveBeenCalledOnce();
    auth.accessToken = crypto.randomUUID();
    rerender();
    await advance(0);
    expect(sockets).toHaveLength(2);
    act(() => sockets[1].onclose({ code }));
    await advance(1000);
    expect(sockets).toHaveLength(3);
    act(() => sockets[2].onmessage({ data: JSON.stringify({ type: 'dashboard.connected' }) }));
    await advance(200);
    expect(reload).toHaveBeenCalledTimes(2);
  },
);
