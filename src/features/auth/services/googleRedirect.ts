import { authService } from './auth.service';

// Only a UI hint. Identity verifies OAuth state and owns the HttpOnly cookies.
const pendingKey = 'smarthire.google.pending';

// Match Identity Service's Google flow cookie lifetime.
const pendingLifetimeMs = 10 * 60 * 1000;

export function startGoogleSignIn() {
  try {
    sessionStorage.setItem(pendingKey, String(Date.now()));
  } catch {
    // Storage restrictions should not prevent the browser redirect.
  }
  window.location.assign(authService.getOAuthUrl('google'));
}

export function consumeGoogleRedirect(): boolean {
  try {
    const pending = sessionStorage.getItem(pendingKey);
    sessionStorage.removeItem(pendingKey);
    if (pending === null) return false;

    const startedAt = Number(pending);
    const age = Date.now() - startedAt;
    return Number.isSafeInteger(startedAt) && startedAt > 0 && age >= 0 && age < pendingLifetimeMs;
  } catch {
    return false;
  }
}
