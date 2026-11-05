import { useEffect, useState } from 'react';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let unsubscribe;
    import('../services/firebase.js')
      .then((service) => {
        if (!active) return;
        unsubscribe = service.watchUser(
          (nextUser) => {
            if (active) {
              setUser(nextUser);
              setReady(true);
            }
          },
          () => {
            if (active) {
              setError('Could not restore sign-in. Try signing in again.');
              setReady(true);
            }
          },
        );
      })
      .catch(() => {
        if (active) {
          setError('Cloud sign-in is unavailable. Try again when Firebase is available.');
          setReady(true);
        }
      });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  async function authenticate() {
    setBusy(true);
    setError('');
    try {
      const service = await import('../services/firebase.js');
      if (user) await service.logOut();
      else await service.signIn();
    } catch (error) {
      setError(
        error.code === 'auth/popup-closed-by-user'
          ? 'Sign-in cancelled.'
          : 'Sign-in could not be completed. Check Firebase settings and try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  return { user, ready, busy, error, authenticate };
}
