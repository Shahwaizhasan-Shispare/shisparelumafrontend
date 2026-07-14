'use client';

import { useState } from 'react';
import { apiFetch, type ApiError } from '@/lib/auth-client';
import { useAuth } from './auth-provider';

export function ContactHost({ eventId }: { eventId: string }) {
  const { user, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');

  if (loading || !user) return null;

  async function send() {
    if (!text.trim()) return;
    try {
      await apiFetch(`/events/${eventId}/registrations/contact-host`, {
        method: 'POST',
        body: { message: text },
      });
      setMsg('Message sent to the host ✓');
      setText('');
      setOpen(false);
    } catch (e) {
      setMsg((e as ApiError).message);
    }
  }

  return (
    <div className="mt-2 text-center">
      {!open ? (
        <button onClick={() => setOpen(true)} className="text-sm text-fg-muted hover:text-brand">
          Contact host
        </button>
      ) : (
        <div className="mt-2 space-y-2 text-left">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            placeholder="Message to the host…"
            className="input"
          />
          <div className="flex gap-2">
            <button onClick={send} className="btn flex-1">
              Send
            </button>
            <button onClick={() => setOpen(false)} className="btn-outline">
              Cancel
            </button>
          </div>
        </div>
      )}
      {msg && <p className="mt-2 text-sm text-fg-muted">{msg}</p>}
    </div>
  );
}
