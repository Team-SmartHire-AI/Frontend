import { test, expect } from '@playwright/test';
import { ROUTES } from '../../src/router/routes';
import { API_ENDPOINTS } from '../../src/services/api/endpoints';

test('admin cookie rotates once for concurrent 401s and disappears on logout', async ({
  page,
  context,
}) => {
  const email = process.env.E2E_ADMIN_EMAIL;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!email || !password)
    throw new Error(
      'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD for a provisioned local test account.',
    );
  const { ADMIN, AUTH } = API_ENDPOINTS;
  await page.goto(ROUTES.ADMIN_DASHBOARD);
  await expect(page).toHaveURL(ROUTES.ADMIN_LOGIN);
  await page.getByLabel('Work email').fill(email);
  const field = page.locator('input[name=password]');
  const submit = page.getByRole('button', { name: 'Continue securely' });
  await field.fill(crypto.randomUUID().slice(0, 18));
  await submit.click();
  await expect(page.getByRole('alert')).toBeVisible();
  await field.fill(password);
  const login = page.waitForResponse(
    (r) => r.url().endsWith(ADMIN.LOGIN) && r.request().method() === 'POST',
  );
  await submit.click();
  const api = (await login).url().slice(0, -ADMIN.LOGIN.length);
  const signOut = page.getByRole('button', { name: 'Sign out' });
  await expect(signOut).toBeVisible();
  const cookies = () => context.cookies(api + AUTH.REFRESH);
  const [first] = await cookies();
  expect(first.httpOnly).toBe(true);
  expect(first.sameSite).toBe('Lax');
  expect(first.path).toBe(new URL(api + AUTH.REFRESH).pathname.replace(/\/[^/]+$/, ''));
  expect((await context.cookies(api + ADMIN.ME)).some((c) => c.name === first.name)).toBe(
    false,
  );
  await page.route(api + ADMIN.ME, route => route.abort('internetdisconnected'), { times: 1 });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Unable to verify');
  await expect(signOut).toBeHidden();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(signOut).toBeVisible();
  await page.reload();
  await expect(signOut).toBeVisible();
  const [second] = await cookies();
  expect(second.value !== first.value).toBe(true);
  let refreshes = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url() === api + AUTH.REFRESH) refreshes++;
  });
  // Invalidate only the first two bearer headers. Identity generates both real 401s.
  let invalidated = 0;
  await page.route(api + ADMIN.ME, async (route) => {
    if (route.request().method() !== 'GET' || invalidated >= 2) return route.continue();
    invalidated++;
    await route.continue({
      headers: { ...route.request().headers(), authorization: 'Bearer ' + crypto.randomUUID() },
    });
  });
  const results = await page.evaluate(async (path) => {
    const modulePath = '/src/services/api/axios.ts';
    const { default: client } = await import(modulePath);
    return Promise.all(
      [client.get(path), client.get(path)].map(async (response) => (await response).status),
    );
  }, ADMIN.ME);
  expect(results).toEqual([200, 200]);
  expect(invalidated).toBe(2);
  expect(refreshes).toBe(1);
  expect((await cookies())[0].value !== second.value).toBe(true);
  await signOut.click();
  await expect(page).toHaveURL(ROUTES.ADMIN_LOGIN);
  expect((await cookies()).some((c) => c.name === first.name)).toBe(false);
  await page.goto(ROUTES.ADMIN_DASHBOARD);
  await expect(page).toHaveURL(ROUTES.ADMIN_LOGIN);
});
