'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, setToken, oauthUrl, type ApiError } from '@/lib/auth-client';
import { useAuth } from '@/components/auth-provider';

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [step, setStep] = useState<'email' | 'code' | 'twofa'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [ticket, setTicket] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function finishLogin(accessToken: string) {
    setToken(accessToken);
    await refresh();
    router.push('/home');
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await apiFetch('/auth/otp/request', { method: 'POST', body: { email }, auth: false });
      setStep('code');
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiFetch<{ accessToken?: string; twoFactorRequired?: boolean; ticket?: string }>(
        '/auth/otp/verify',
        { method: 'POST', body: { email, code }, auth: false },
      );
      if (res.twoFactorRequired && res.ticket) {
        setTicket(res.ticket);
        setCode('');
        setStep('twofa');
      } else if (res.accessToken) {
        await finishLogin(res.accessToken);
      }
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify2fa(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiFetch<{ accessToken: string }>('/auth/2fa/verify', {
        method: 'POST',
        body: { ticket, code },
        auth: false,
      });
      await finishLogin(res.accessToken);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  async function passkeyLogin() {
    setError('');
    if (!email) {
      setError('Enter your email first, then use passkey.');
      return;
    }
    setBusy(true);
    try {
      const { startAuthentication } = await import('@simplewebauthn/browser');
      const { options } = await apiFetch<{ options: unknown }>('/auth/passkey/login/options', {
        method: 'POST',
        body: { email },
        auth: false,
      });
      const response = await startAuthentication(options as never);
      const res = await apiFetch<{ accessToken: string }>('/auth/passkey/login/verify', {
        method: 'POST',
        body: { email, response },
        auth: false,
      });
      await finishLogin(res.accessToken);
    } catch (err) {
      setError((err as ApiError).message ?? 'Passkey sign-in failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[85vh] max-w-sm flex-col justify-center px-6">
      <div className="card p-7">
        <h1 className="text-2xl font-bold tracking-tight">Welcome</h1>
        <p className="mt-1 text-sm text-fg-muted">Sign in or create your account.</p>

        {step === 'email' && (
          <form onSubmit={sendCode} className="mt-6 space-y-3">
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
            />
            <button type="submit" disabled={busy} className="btn w-full py-3">
              {busy ? 'Sending…' : 'Send code'}
            </button>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={verify} className="mt-6 space-y-3">
            <p className="text-sm text-fg-muted">
              We sent a 6-digit code to <b className="text-fg">{email}</b>.
            </p>
            <input
              inputMode="numeric"
              required
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="input text-center text-lg tracking-[0.4em]"
            />
            <button type="submit" disabled={busy} className="btn w-full py-3">
              {busy ? 'Verifying…' : 'Verify & continue'}
            </button>
            <button type="button" onClick={() => setStep('email')} className="btn-ghost w-full">
              ← Use a different email
            </button>
          </form>
        )}

        {step === 'twofa' && (
          <form onSubmit={verify2fa} className="mt-6 space-y-3">
            <p className="text-sm text-fg-muted">Enter the 6-digit code from your authenticator app.</p>
            <input
              inputMode="numeric"
              required
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="input text-center text-lg tracking-[0.4em]"
            />
            <button type="submit" disabled={busy} className="btn w-full py-3">
              {busy ? 'Verifying…' : 'Verify'}
            </button>
          </form>
        )}

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        {step !== 'twofa' && (
          <>
            <div className="my-6 flex items-center gap-3 text-xs text-fg-subtle">
              <span className="h-px flex-1 bg-surface-2" /> OR <span className="h-px flex-1 bg-surface-2" />
            </div>
            <div className="space-y-2">
              <button type="button" onClick={passkeyLogin} disabled={busy} className="btn-outline w-full">
                Sign in with a passkey
              </button>
              <a href={oauthUrl('google')} className="btn-outline w-full">
                Continue with Google
              </a>
              <a href={oauthUrl('apple')} className="btn-outline w-full">
                Continue with Apple
              </a>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
