import { authService } from './auth.service';

// Only a UI hint. Identity verifies OAuth state and owns the HttpOnly cookies.
const pendingKey = 'smarthire.google.pending';

export function startGoogleSignIn() {
  try {
    sessionStorage.setItem(pendingKey, '1');
  } catch {
    // Storage restrictions should not prevent the browser redirect.
  }
  window.location.assign(authService.getOAuthUrl('google'));
}

export function consumeGoogleRedirect(): boolean {
  try {
    const pending = sessionStorage.getItem(pendingKey) === '1';
    sessionStorage.removeItem(pendingKey);
    return pending;
  } catch {
    return false;
  }
}
