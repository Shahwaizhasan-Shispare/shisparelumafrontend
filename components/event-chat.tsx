'use client';

import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/auth-client';
import { useAuth } from './auth-provider';

interface Msg {
  id: string;
  body: string;
  createdAt: string;
  user: { id: string; name: string | null };
}

/** In-event chat for registered guests + hosts (Luma community feature). */
export function EventChat({ eventId }: { eventId: string }) {
  const { user, loading } = useAuth();
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [text, setText] = useState('');
  const [denied, setDenied] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      setMsgs(await apiFetch<Msg[]>(`/events/${eventId}/chat`));
    } catch {
      setDenied(true);
    }
  }

  useEffect(() => {
    if (loading || !user) return;
    void load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading, eventId]);

  useEffect(() => {
    boxRef.current?.scrollTo(0, boxRef.current.scrollHeight);
  }, [msgs]);

  if (loading || !user || denied) return null;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    await apiFetch(`/events/${eventId}/chat`, { method: 'POST', body: { body: text } });
    setText('');
    void load();
  }

  return (
    <div className="card mt-8 p-5">
      <h2 className="text-lg font-semibold">Event chat</h2>
      <div ref={boxRef} className="mt-3 max-h-64 space-y-2 overflow-y-auto text-sm">
        {msgs?.length === 0 && <p className="text-fg-subtle">No messages yet. Say hi 👋</p>}
        {msgs?.map((m) => (
          <div key={m.id}>
            <span className="font-medium text-brand-400">{m.user.name ?? 'Guest'}: </span>
            <span className="text-fg">{m.body}</span>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Message…" className="input" />
        <button type="submit" className="btn">
          Send
        </button>
      </form>
    </div>
  );
}
