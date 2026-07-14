'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/auth-client';
import { useAuth } from './auth-provider';

/**
 * Manager-only: connect Google Calendar once so events added to this calendar are inserted into
 * the host's Google Calendar automatically (no per-event "Save"). Reuses the app's existing
 * Google OAuth client — the user just grants the calendar scope once.
 */
export function GoogleCalendarConnect({ returnTo, accent }: { returnTo: string; accent?: string }) {
  const { user, loading } = useAuth();
  const [connected, setConnected] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading || !user) return;
    apiFetch<{ connected: boolean }>('/integrations/google/calendar/status')
      .then((r) => setConnected(r.connected))
      .catch(() => setConnected(false));
  }, [user, loading]);

  if (loading || !user || connected === null) return null;

  async function connect() {
    setBusy(true);
    try {
      const { url } = await apiFetch<{ url: string }>(
        `/integrations/google/connect/start?next=${encodeURIComponent(returnTo)}`,
      );
      window.location.href = url;
    } catch {
      setBusy(false);
    }
  }

  if (connected) {
    return (
      <p className="flex items-center gap-1.5 text-center text-xs text-fg-muted">
        <span style={accent ? { color: accent } : { color: '#6fbf94' }}>✓</span>
        New events auto-add to your Google Calendar
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={connect}
      disabled={busy}
      className="btn-outline w-full text-sm"
      style={accent ? { color: accent, borderColor: accent } : undefined}
    >
      {busy ? 'Connecting…' : 'Connect Google Calendar'}
    </button>
  );
}
