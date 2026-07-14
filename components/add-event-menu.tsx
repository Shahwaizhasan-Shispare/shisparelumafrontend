'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch, type ApiError } from '@/lib/auth-client';

interface MyEvent {
  id: string;
  title: string;
  startAt: string;
  calendarId: string | null;
}

/**
 * "+ Add Event" dropdown for a calendar hub — Luma's three options:
 *  • New event      → full create form, pre-bound to this calendar
 *  • Existing event → attach one of my events (POST /calendars/:id/submit)
 *  • External event → quick form for an event hosted elsewhere (externalUrl)
 */
export function AddEventMenu({ calendarId, accent }: { calendarId: string; accent?: string }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState<'existing' | 'external' | null>(null);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  const item = 'block w-full px-4 py-2.5 text-left text-sm text-fg hover:bg-surface';

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="btn w-full justify-center"
        style={accent ? { background: accent } : undefined}
      >
        + Add Event ▾
      </button>
      {open && (
        <div className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-xl border border-line bg-surface py-1.5 shadow-card">
          <Link href={`/events/new?calendarId=${calendarId}`} className={item} onClick={() => setOpen(false)}>
            <b>New event</b>
            <span className="block text-xs text-fg-subtle">Create a brand-new event</span>
          </Link>
          <button className={item} onClick={() => { setOpen(false); setModal('existing'); }}>
            <b>Add existing event</b>
            <span className="block text-xs text-fg-subtle">Attach one of your events</span>
          </button>
          <button className={item} onClick={() => { setOpen(false); setModal('external'); }}>
            <b>Add external event</b>
            <span className="block text-xs text-fg-subtle">Link an event hosted elsewhere</span>
          </button>
        </div>
      )}

      {modal === 'existing' && (
        <ExistingEventModal
          calendarId={calendarId}
          onClose={() => setModal(null)}
          onDone={() => { setModal(null); router.refresh(); }}
        />
      )}
      {modal === 'external' && (
        <ExternalEventModal
          calendarId={calendarId}
          onClose={() => setModal(null)}
          onDone={() => { setModal(null); router.refresh(); }}
        />
      )}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onMouseDown={onClose}>
      <div className="card w-full max-w-md p-5" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="text-fg-muted hover:text-fg">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ExistingEventModal({
  calendarId,
  onClose,
  onDone,
}: {
  calendarId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [events, setEvents] = useState<MyEvent[] | null>(null);
  const [busyId, setBusyId] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    apiFetch<MyEvent[]>('/events/mine')
      .then((all) => setEvents(all.filter((e) => e.calendarId !== calendarId)))
      .catch(() => setEvents([]));
  }, [calendarId]);

  async function attach(eventId: string) {
    setBusyId(eventId);
    setErr('');
    try {
      await apiFetch(`/calendars/${calendarId}/submit`, { method: 'POST', body: { eventId } });
      onDone();
    } catch (e) {
      setErr((e as ApiError).message);
      setBusyId('');
    }
  }

  return (
    <Modal title="Add an existing event" onClose={onClose}>
      {events === null ? (
        <p className="text-sm text-fg-subtle">Loading your events…</p>
      ) : events.length === 0 ? (
        <p className="text-sm text-fg-subtle">You have no other events to add.</p>
      ) : (
        <ul className="max-h-80 space-y-2 overflow-y-auto">
          {events.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2 text-sm">
              <div className="min-w-0">
                <div className="truncate font-medium">{e.title}</div>
                <div className="text-xs text-fg-subtle">{new Date(e.startAt).toLocaleDateString()}</div>
              </div>
              <button onClick={() => attach(e.id)} disabled={!!busyId} className="btn-solid shrink-0 text-xs">
                {busyId === e.id ? 'Adding…' : 'Add'}
              </button>
            </li>
          ))}
        </ul>
      )}
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
    </Modal>
  );
}

function ExternalEventModal({
  calendarId,
  onClose,
  onDone,
}: {
  calendarId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const f = new FormData(e.currentTarget);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    try {
      await apiFetch('/events', {
        method: 'POST',
        body: {
          title: String(f.get('title')),
          startAt: new Date(String(f.get('startAt'))).toISOString(),
          endAt: new Date(String(f.get('endAt'))).toISOString(),
          timezone: tz,
          locationType: 'online',
          externalUrl: String(f.get('externalUrl')),
          address: f.get('location') ? { text: String(f.get('location')) } : undefined,
          visibility: 'public',
          status: 'live',
          calendarId,
        },
      });
      onDone();
    } catch (er) {
      setErr((er as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Add an external event" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Event name</label>
          <input name="title" required placeholder="Community meetup" className="input" />
        </div>
        <div>
          <label className="label">Event URL</label>
          <input name="externalUrl" type="url" required placeholder="https://…" className="input" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Start</label>
            <input name="startAt" type="datetime-local" required className="input" />
          </div>
          <div>
            <label className="label">End</label>
            <input name="endAt" type="datetime-local" required className="input" />
          </div>
        </div>
        <div>
          <label className="label">Location (optional)</label>
          <input name="location" placeholder="City / venue" className="input" />
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button type="submit" disabled={busy} className="btn w-full">
          {busy ? 'Adding…' : 'Add external event'}
        </button>
      </form>
    </Modal>
  );
}
