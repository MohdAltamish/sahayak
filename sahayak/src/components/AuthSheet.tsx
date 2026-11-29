import { useState, type FormEvent } from 'react';

import {
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutAccount,
  signUpWithEmail,
  useAuth,
} from '../store/firebaseAuth';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Initials } from '../ui/Initials';
import { Notice } from '../ui/Notice';

type Props = {
  open: boolean;
  onClose: () => void;
};

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.73-2.47 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.03v3.14C3.04 21.14 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.01a7.21 7.21 0 0 1 0-4.02V6.85H1.03a11.99 11.99 0 0 0 0 10.3l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.85c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.86 1.03 6.85l4 3.14c.98-2.95 3.73-5.14 6.97-5.14Z"
      />
    </svg>
  );
}

export default function AuthSheet({ open, onClose }: Props) {
  const auth = useAuth();

  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogle = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err: any) {
      setErrorMsg(String(err?.message || 'Google sign-in failed'));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Enter both email and password.');
      return;
    }
    setBusy(true);
    try {
      if (tab === 'signup') {
        await signUpWithEmail(email, password, name);
      } else {
        await signInWithEmail(email, password);
      }
      setPassword('');
      onClose();
    } catch (err: any) {
      setErrorMsg(String(err?.message || 'Sign-in failed'));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your email address first to receive a password reset link.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setInfoMsg(`Password reset email sent to ${email.trim()}.`);
    } catch (err: any) {
      setErrorMsg(String(err?.message || 'Could not send reset email'));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutAccount();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const title =
    auth.status === 'signed_in' && auth.user
      ? 'Account'
      : tab === 'signup'
        ? 'Create account'
        : 'Sign in to Sahayak';

  return (
    <BottomSheet open={open} title={title} onClose={onClose}>
      {auth.status === 'signed_in' && auth.user ? (
        <div className="space-y-4">
          <Card variant="plain" className="flex items-center gap-3">
            <Initials name={auth.user.displayName} />
            <div className="min-w-0 flex-1">
              <p className="t-title-md text-ink truncate">{auth.user.displayName}</p>
              {auth.user.email && (
                <p className="t-body-md text-muted truncate">{auth.user.email}</p>
              )}
              <p className="text-[12px] text-muted mt-0.5 capitalize">
                Signed in via {auth.user.provider === 'google' ? 'Google' : 'Email'}
              </p>
            </div>
          </Card>

          <Button
            variant="outline"
            size="md"
            fullWidth
            disabled={busy}
            onClick={() => void handleSignOut()}
          >
            Sign out
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {auth.status === 'loading' && (
            <Notice tone="lavender" icon="info">
              Connecting to sign-in service…
            </Notice>
          )}

          {auth.status === 'unconfigured' && (
            <Notice tone="warn" icon="alert">
              {auth.error ||
                'Sign-in is not set up on this build. Add the VITE_FIREBASE_* (or FIREBASE_*) values to .env.local and restart.'}
            </Notice>
          )}

          {errorMsg && (
            <Notice tone="warn" icon="alert">
              {errorMsg}
            </Notice>
          )}

          {infoMsg && (
            <Notice tone="lavender" icon="info">
              {infoMsg}
            </Notice>
          )}

          {/* Google Sign-In */}
          <button
            type="button"
            disabled={!auth.configured || busy}
            onClick={() => void handleGoogle()}
            className="w-full min-h-[56px] rounded-md border-[1.5px] border-ink bg-field text-ink px-5 inline-flex items-center justify-center gap-2.5 t-label hover:bg-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <GoogleMark />
            <span>Continue with Google</span>
          </button>

          <div className="flex items-center gap-3 text-[12px] text-muted">
            <span className="h-px flex-1 bg-ink/10" />
            <span>or use email</span>
            <span className="h-px flex-1 bg-ink/10" />
          </div>

          {/* Email Sign in / Sign up tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-md bg-container p-1">
            {(['signin', 'signup'] as const).map((modeKey) => {
              const active = tab === modeKey;
              return (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => {
                    setTab(modeKey);
                    setErrorMsg(null);
                  }}
                  className={[
                    'min-h-[48px] rounded text-[13px] font-semibold transition-colors',
                    active ? 'bg-sand text-ink' : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {modeKey === 'signin' ? 'Sign in' : 'Create account'}
                </button>
              );
            })}
          </div>

          <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3">
            {tab === 'signup' && (
              <label className="block space-y-1">
                <span className="text-[13px] font-medium text-muted">Your name</span>
                <input
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sunita Devi"
                  className="w-full min-h-[48px] rounded-md border-[1.5px] border-outline bg-field px-3.5 t-body text-ink focus:border-ink"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-[13px] font-medium text-muted">Email</span>
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="asha@example.com"
                className="w-full min-h-[48px] rounded-md border-[1.5px] border-outline bg-field px-3.5 t-body text-ink focus:border-ink"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[13px] font-medium text-muted">Password</span>
              <input
                type="password"
                autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full min-h-[48px] rounded-md border-[1.5px] border-outline bg-field px-3.5 t-body text-ink focus:border-ink"
              />
            </label>

            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              disabled={!auth.configured || busy}
            >
              {busy ? 'Please wait…' : tab === 'signup' ? 'Create account' : 'Sign in'}
            </Button>

            {tab === 'signin' && (
              <button
                type="button"
                disabled={!auth.configured || busy}
                onClick={() => void handleReset()}
                className="w-full min-h-[48px] text-[13px] font-medium text-muted underline disabled:opacity-50"
              >
                Forgot password?
              </button>
            )}
          </form>
        </div>
      )}
    </BottomSheet>
  );
}
