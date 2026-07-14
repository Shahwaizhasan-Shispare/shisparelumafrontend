'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/auth-client';
import { useAuth } from '@/components/auth-provider';

interface MyCalendar {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status?: string;
  _count?: { subscriptions: number; events: number };
}

export default function CalendarsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [calendars, setCalendars] = useState<MyCalendar[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    apiFetch<MyCalendar[]>('/calendars/mine')
      .then(setCalendars)
      .finally(() => setReady(true));
  }, [user, loading, router]);

  if (loading || !ready) return <main className="p-10 text-fg-subtle">Loading…</main>;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Calendars</h1>
          <p className="mt-1 text-fg-muted">Branded hubs that group your events.</p>
        </div>
        <Link href="/calendars/new" className="btn">
          + Create calendar
        </Link>
      </div>

      {calendars.length === 0 ? (
        <div className="card mt-10 p-12 text-center">
          <p className="text-fg-muted">You don&apos;t have any calendars yet.</p>
          <Link href="/calendars/new" className="btn mt-4 inline-flex">
            Create your first calendar
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {calendars.map((c) => (
            <li key={c.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div className="font-semibold">{c.name}</div>
                {c.status && c.status !== 'active' && <span className="pill">{c.status.replace('_', ' ')}</span>}
              </div>
              {c.description && <p className="mt-1 line-clamp-2 text-sm text-fg-muted">{c.description}</p>}
              <div className="mt-2 text-sm text-fg-subtle">
                {c._count?.events ?? 0} events · {c._count?.subscriptions ?? 0} subscribers
              </div>
              <div className="mt-3 flex gap-3 text-sm">
                <Link href={`/c/${c.slug}`} className="link">
                  View hub
                </Link>
                <Link href={`/calendars/${c.id}/manage`} className="link">
                  Manage
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
