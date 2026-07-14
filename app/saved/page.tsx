'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/auth-client';
import { useAuth } from '@/components/auth-provider';

interface SavedEvent {
  id: string;
  slug: string;
  title: string;
  startAt: string;
}

export default function SavedPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [events, setEvents] = useState<SavedEvent[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    apiFetch<SavedEvent[]>('/events/saved')
      .then(setEvents)
      .finally(() => setReady(true));
  }, [user, loading, router]);

  if (loading || !ready) return <main className="p-10 text-fg-subtle">Loading…</main>;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-bold">Saved events</h1>
      {events.length === 0 ? (
        <p className="mt-8 text-fg-muted">No saved events yet.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/${e.slug}`} className="block rounded-xl border border-neutral-200 p-4 hover:border-brand dark:border-neutral-800">
                <div className="text-sm text-brand">{new Date(e.startAt).toLocaleString()}</div>
                <div className="mt-1 font-semibold">{e.title}</div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
