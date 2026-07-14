'use client';

import { useState } from 'react';
import { apiFetch } from '@/lib/auth-client';
import { useAuth } from './auth-provider';

export function SaveButton({ eventId }: { eventId: string }) {
  const { user, loading } = useAuth();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading || !user) return null;

  async function toggle() {
    setBusy(true);
    try {
      if (saved) {
        await apiFetch(`/events/${eventId}/save`, { method: 'DELETE' });
        setSaved(false);
      } else {
        await apiFetch(`/events/${eventId}/save`, { method: 'POST' });
        setSaved(true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className="mt-4 text-sm text-fg-subtle hover:text-brand"
    >
      {saved ? '★ Saved' : '☆ Save event'}
    </button>
  );
}
