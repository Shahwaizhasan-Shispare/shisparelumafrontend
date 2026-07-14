'use client';

import { useState } from 'react';
import Link from 'next/link';
import { apiFetch, type ApiError } from '@/lib/auth-client';
import { useAuth } from './auth-provider';

export function SubscribeButton({ calendarId, accent }: { calendarId: string; accent?: string }) {
  const { user, loading } = useAuth();
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (loading) return null;
  if (!user) {
    return (
      <Link href="/login" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-fg">
        Log in to subscribe
      </Link>
    );
  }

  async function toggle() {
    setBusy(true);
    setErr('');
    try {
      if (subscribed) {
        await apiFetch(`/calendars/${calendarId}/subscribe`, { method: 'DELETE' });
        setSubscribed(false);
      } else {
        await apiFetch(`/calendars/${calendarId}/subscribe`, { method: 'POST' });
        setSubscribed(true);
      }
    } catch (e) {
      setErr((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        style={!subscribed && accent ? { background: accent } : undefined}
        className={`rounded-lg px-4 py-2 text-sm font-medium ${
          subscribed
            ? 'border border-neutral-300 dark:border-neutral-700'
            : accent
              ? 'text-white'
              : 'bg-brand text-brand-fg'
        }`}
      >
        {subscribed ? 'Subscribed ✓' : 'Subscribe'}
      </button>
      {err && <span className="text-sm text-red-500">{err}</span>}
    </span>
  );
}
