'use client';

import { useState } from 'react';
import { apiFetch, type ApiError } from '@/lib/auth-client';

/** Luma-style add-guests: paste one or many emails (comma/space/newline separated). */
export function AddGuests({ eventId, onDone }: { eventId: string; onDone: () => void }) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  function parseEmails(text: string): string[] {
    return [...new Set(text.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter((s) => s.includes('@')))];
  }

  async function submit() {
    const emails = parseEmails(value);
    if (emails.length === 0) {
      setMsg('Enter at least one email.');
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      const res = await apiFetch<{ invited: number }>(`/events/${eventId}/registrations/invite/bulk`, {
        method: 'POST',
        body: { emails },
      });
      setMsg(`Added ${res.invited} guest(s) — invitations sent.`);
      setValue('');
      onDone();
    } catch (e) {
      setMsg((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  const count = parseEmails(value).length;

  return (
    <div className="mt-2">
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={2}
        placeholder="Add guests — paste emails separated by commas, spaces, or new lines"
        className="input"
      />
      <div className="mt-2 flex items-center gap-3">
        <button onClick={submit} disabled={busy || count === 0} className="btn-solid text-sm disabled:opacity-50">
          {busy ? 'Adding…' : `Add ${count || ''} guest${count === 1 ? '' : 's'}`.trim()}
        </button>
        {msg && <span className="text-sm text-fg-subtle">{msg}</span>}
      </div>
    </div>
  );
}
