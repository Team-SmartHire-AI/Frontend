import { useState, type FormEvent } from 'react';
import { useAppDispatch } from '../../../store/hooks';
import { adminService } from '../services/admin.service';
import { adminSignedIn } from '../store/authSlice';

export function useAdminLogin() {
  const dispatch = useAppDispatch();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    try {
      // Credentials stay out of Redux actions and browser storage.
      const session = await adminService.login({
        email: String(form.get('email')).trim(),
        password: String(form.get('password')),
      });
      dispatch(adminSignedIn(session));
    } catch {
      setError('Unable to sign in. Check your credentials or contact your platform operator.');
    } finally {
      setPending(false);
    }
  }

  return { submit, pending, error };
}
