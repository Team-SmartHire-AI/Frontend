import { registerSessionUserProvider } from '../../src/services/api/refresh';
import type { LoginResponseData } from '../../src/features/auth/types/auth.types';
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
const user = {
  id: crypto.randomUUID(),
  role: 'ADMIN',
  status: 'ACTIVE',
  email: crypto.randomUUID() + '@example.invalid',
  name: 'Admin',
};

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
  registerSessionUserProvider(() => null);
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
        data: { accessToken: crypto.randomUUID(), user },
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
    registerSessionUserProvider(() => user);
    const update = vi.fn((value: LoginResponseData) => {
      token = value.accessToken;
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
            data: { accessToken: renewed, user },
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

it.each(['other user', 'role change', 'suspended', 'unavailable', 'session changed'])(
  'does not install a token or retry after %s',
  async (scenario) => {
    const failure = vi.fn();
    const update = vi.fn();
    let token = crypto.randomUUID();
    registerAuthFailureHandler(failure);
    registerTokenRefreshedHandler(update);
    registerSessionUserProvider(() => user);
    registerAccessTokenProvider(() => token);
    let attempts = 0;
    await listen((req, res) => {
      if (req.url !== AUTH.REFRESH) {
        attempts++;
        res.statusCode = 401;
        res.end();
        return;
      }
      const returned = { ...user };
      if (scenario === 'other user') returned.id = crypto.randomUUID();
      if (scenario === 'role change') returned.role = 'CANDIDATE';
      if (scenario === 'suspended') returned.status = 'SUSPENDED';
      if (scenario === 'unavailable') res.statusCode = 503;
      if (scenario === 'session changed') token = crypto.randomUUID();
      res.end(JSON.stringify({ data: { user: returned, accessToken: crypto.randomUUID() } }));
    });
    await expect(api.get(ADMIN.ME)).rejects.toBeDefined();
    expect(attempts).toBe(1);
    expect(update).not.toHaveBeenCalled();
    expect(failure).toHaveBeenCalledTimes(
      ['unavailable', 'session changed'].includes(scenario) ? 0 : 1,
    );
  },
);
