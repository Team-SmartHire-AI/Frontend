// @vitest-environment node
import { createServer, type RequestListener } from 'node:http';
import { once } from 'node:events';
import { afterEach, expect, it, vi } from 'vitest';
import api, {
  registerAuthFailureHandler,
  registerTokenRefreshedHandler,
} from '../../src/services/api/axios';
import { registerAccessTokenProvider } from '../../src/services/api/interceptors/request.interceptor';
import { API_ENDPOINTS } from '../../src/services/api/endpoints';
import { authService } from '../../src/features/auth/services/auth.service';
import { adminService } from '../../src/features/auth/services/admin.service';

const { ADMIN, AUTH } = API_ENDPOINTS;
const originalURL = api.defaults.baseURL;
const server = createServer();

async function listen(handler: RequestListener) {
  server.on('request', handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw Error('No HTTP address');
  api.defaults.baseURL = 'http://127.0.0.1:' + address.port;
}

afterEach(async () => {
  api.defaults.baseURL = originalURL;
  registerAccessTokenProvider(() => null);
  registerAuthFailureHandler(() => {});
  registerTokenRefreshedHandler(() => {});
  server.removeAllListeners('request');
  if (server.listening) {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

it('sends real JSON login requests and never refreshes failed credentials or a forbidden response', async () => {
  const paths: string[] = [];
  const bodies: unknown[] = [];
  await listen(async (req, res) => {
    paths.push(req.method + ' ' + req.url);
    let raw = '';
    for await (const chunk of req) raw += chunk;
    if (raw) bodies.push(JSON.parse(raw));
    res.writeHead(req.url === ADMIN.ME ? 403 : 401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Denied' }));
  });
  const credentials = {
    email: crypto.randomUUID() + '@example.invalid',
    password: crypto.randomUUID(),
  };
  await expect(adminService.login(credentials)).rejects.toMatchObject({
    status: 401,
    message: 'Denied',
  });
  await expect(authService.login(credentials)).rejects.toMatchObject({ status: 401 });
  await expect(api.get(ADMIN.ME)).rejects.toMatchObject({ status: 403 });
  expect(bodies).toEqual([credentials, credentials]);
  expect(paths).toEqual(['POST ' + ADMIN.LOGIN, 'POST ' + AUTH.LOGIN, 'GET ' + ADMIN.ME]);
});

it('shares explicit refresh calls and permits a new rotation once settled', async () => {
  let calls = 0;
  await listen((req, res) => {
    if (req.url === AUTH.REFRESH && req.method === 'POST') calls++;
    res.end(
      JSON.stringify({
        data: { accessToken: crypto.randomUUID(), user: { id: crypto.randomUUID() } },
      }),
    );
  });
  const [first, second] = await Promise.all([authService.refresh(), authService.refresh()]);
  expect(first).toEqual(second);
  expect(calls).toBe(1);
  await authService.refresh();
  expect(calls).toBe(2);
});

it.each([true, false])(
  'limits concurrent refresh and retries when refresh succeeds = %s',
  async (success) => {
    let token: string = crypto.randomUUID();
    const renewed = crypto.randomUUID();
    const failure = vi.fn();
    registerAuthFailureHandler(failure);
    registerAccessTokenProvider(() => token);
    const update = vi.fn((value: string) => {
      token = value;
    });
    registerTokenRefreshedHandler(update);
    let refreshes = 0;
    let retries = 0;
    const waiting: (() => void)[] = [];
    await listen((req, res) => {
      if (req.url === AUTH.REFRESH) {
        refreshes++;
        res.statusCode = success ? 200 : 401;
        res.end(
          JSON.stringify({
            data: { accessToken: renewed, user: { id: crypto.randomUUID() } },
          }),
        );
        return;
      }
      res.statusCode = 401;
      if (req.headers.authorization === 'Bearer ' + renewed) {
        retries++;
        res.end();
        return;
      }
      waiting.push(() => res.end());
      if (waiting.length === 3) waiting.forEach((send) => send());
    });
    const results = await Promise.allSettled(
      Array.from({ length: 3 }, () => api.get(ADMIN.ME)),
    );
    expect(results.every((r) => r.status === 'rejected' && r.reason.status === 401)).toBe(
      true,
    );
    expect(refreshes).toBe(1);
    expect(failure).toHaveBeenCalledTimes(success ? 0 : 1);
    expect(update).toHaveBeenCalledTimes(success ? 1 : 0);
    expect(retries).toBe(success ? 3 : 0);
  },
);
