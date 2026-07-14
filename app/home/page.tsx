'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/auth-client';
import { useAuth } from '@/components/auth-provider';

interface MyEvent {
  id: string;
  slug: string;
  title: string;
  startAt: string;
  endAt: string;
  status?: string;
  _count?: { registrations: number };
}
interface Attending {
  id: string;
  slug: string;
  title: string;
  startAt: string;
  endAt: string;
  status: string;
}
interface MyCalendar {
  id: string;
  slug: string;
  name: string;
  _count?: { subscriptions: number; events: number };
}

function splitByTime<T extends { endAt: string }>(list: T[]) {
  const now = Date.now();
  const upcoming = list.filter((e) => new Date(e.endAt).getTime() >= now);
  const past = list.filter((e) => new Date(e.endAt).getTime() < now);
  return { upcoming, past };
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [hosted, setHosted] = useState<MyEvent[]>([]);
  const [attending, setAttending] = useState<Attending[]>([]);
  const [calendars, setCalendars] = useState<MyCalendar[]>([]);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    Promise.all([
      apiFetch<MyEvent[]>('/events/mine').then(setHosted),
      apiFetch<Attending[]>('/registrations/mine').then(setAttending).catch(() => setAttending([])),
      apiFetch<MyCalendar[]>('/calendars/mine').then(setCalendars).catch(() => setCalendars([])),
    ]).finally(() => setReady(true));
  }, [user, loading, router]);

  if (loading || !ready) return <main className="p-10 text-fg-subtle">Loading…</main>;

  const h = splitByTime(hosted);
  const a = splitByTime(attending.filter((x) => x.endAt));
  const hostedList = tab === 'upcoming' ? h.upcoming : h.past;
  const attendingList = tab === 'upcoming' ? a.upcoming : a.past;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      {/* Calendars */}
      <section className="mb-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">My Calendars</h2>
          <Link href="/calendars/new" className="btn-outline text-sm">
            + New calendar
          </Link>
        </div>
        {calendars.length === 0 ? (
          <p className="mt-3 text-sm text-fg-muted">No calendars yet.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-3">
            {calendars.map((c) => (
              <li key={c.id} className="card px-4 py-3 text-sm">
                <div className="font-semibold">{c.name}</div>
                <div className="text-fg-subtle">
                  {c._count?.events ?? 0} events · {c._count?.subscriptions ?? 0} subs
                </div>
                <div className="mt-1 flex gap-3">
                  <Link href={`/c/${c.slug}`} className="link">View</Link>
                  <Link href={`/calendars/${c.id}/manage`} className="link">Manage</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Events</h1>
        <Link href="/events/new" className="btn text-sm">
          + Create event
        </Link>
      </div>

      {/* Upcoming / Past toggle */}
      <div className="mt-4 flex gap-2">
        {(['upcoming', 'past'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={tab === t ? 'btn-solid px-4 py-1.5 text-sm' : 'btn-ghost text-sm'}
          >
            {t === 'upcoming' ? 'Upcoming' : 'Past'}
          </button>
        ))}
      </div>

      {/* Hosting */}
      <h3 className="label mt-6">Hosting</h3>
      {hostedList.length === 0 ? (
        <p className="mt-2 text-sm text-fg-subtle">No {tab} events you host.</p>
      ) : (
        <ul className="mt-2 space-y-3">
          {hostedList.map((e) => (
            <li key={e.id} className="card flex items-center justify-between p-4">
              <div>
                <div className="font-semibold">{e.title}</div>
                <div className="text-sm text-fg-subtle">
                  {new Date(e.startAt).toLocaleString()} · {e._count?.registrations ?? 0} registered
                </div>
              </div>
              <div className="flex gap-3 text-sm">
                <Link href={`/${e.slug}`} className="link">View</Link>
                <Link href={`/events/${e.id}/manage`} className="link">Manage</Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Attending */}
      <h3 className="label mt-8">Attending</h3>
      {attendingList.length === 0 ? (
        <p className="mt-2 text-sm text-fg-subtle">No {tab} events you&apos;re attending.</p>
      ) : (
        <ul className="mt-2 space-y-3">
          {attendingList.map((e) => (
            <li key={e.id} className="card flex items-center justify-between p-4">
              <div>
                <div className="font-semibold">{e.title}</div>
                <div className="text-sm text-fg-subtle">
                  {new Date(e.startAt).toLocaleString()} · {e.status}
                </div>
              </div>
              <Link href={`/${e.slug}`} className="link text-sm">
                View
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
