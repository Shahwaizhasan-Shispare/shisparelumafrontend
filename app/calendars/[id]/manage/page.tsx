'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch, type ApiError } from '@/lib/auth-client';
import { useAuth } from '@/components/auth-provider';
import { THEME_SWATCHES } from '@/lib/theme-swatches';
import { BrandingUpload } from '@/components/branding-upload';
import { formatInTimezone } from '@/lib/api';

interface CalendarData {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  theme: { accent?: string } | null;
  status: string;
}
interface CalEvent {
  id: string;
  slug: string;
  title: string;
  coverUrl: string | null;
  startAt: string;
  endAt: string;
  timezone: string;
  status: string;
  visibility: string;
  _count?: { registrations: number };
}
interface Submission {
  id: string;
  title: string;
  host: { name: string | null; email: string };
}
interface ApiKeyRow {
  id: string;
  name: string;
  prefix: string;
}
interface WebhookRow {
  id: string;
  url: string;
  events: string[];
}

export default function CalendarManagePage({ params }: { params: { id: string } }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [cal, setCal] = useState<CalendarData | null>(null);
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [eventsTab, setEventsTab] = useState<'upcoming' | 'past'>('upcoming');
  const [subs, setSubs] = useState<Submission[]>([]);
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [hooks, setHooks] = useState<WebhookRow[]>([]);
  const [newKey, setNewKey] = useState('');
  const [msg, setMsg] = useState('');
  const [ready, setReady] = useState(false);

  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [accent, setAccent] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const load = useCallback(async () => {
    const [c, ev, s, k, w] = await Promise.all([
      apiFetch<CalendarData>(`/calendars/manage/${params.id}`),
      apiFetch<CalEvent[]>(`/calendars/${params.id}/events`).catch(() => []),
      apiFetch<Submission[]>(`/calendars/${params.id}/submissions`).catch(() => []),
      apiFetch<ApiKeyRow[]>(`/calendars/${params.id}/api-keys`).catch(() => []),
      apiFetch<WebhookRow[]>(`/calendars/${params.id}/webhooks`).catch(() => []),
    ]);
    setCal(c);
    setEvents(ev);
    setLogoUrl(c.logoUrl ?? '');
    setBannerUrl(c.bannerUrl ?? '');
    setAccent(c.theme?.accent ?? '');
    setSubs(s);
    setKeys(k);
    setHooks(w);
  }, [params.id]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    load().finally(() => setReady(true));
  }, [user, loading, router, load]);

  if (loading || !ready || !cal) return <main className="p-10 text-fg-subtle">Loading…</main>;

  async function saveSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!cal) return;
    setSavingSettings(true);
    setMsg('');
    const f = new FormData(e.currentTarget);
    const slug = String(f.get('slug') || '').trim();
    try {
      await apiFetch(`/calendars/${params.id}`, {
        method: 'PATCH',
        body: {
          name: String(f.get('name')),
          description: String(f.get('description') || ''),
          logoUrl: logoUrl.trim() || undefined,
          bannerUrl: bannerUrl.trim() || undefined,
          theme: accent ? { accent } : undefined,
          status: String(f.get('status')),
          slug: slug && slug !== cal.slug ? slug : undefined,
        },
      });
      setMsg('Settings saved.');
      await load();
    } catch (er) {
      setMsg((er as ApiError).message);
    } finally {
      setSavingSettings(false);
    }
  }

  async function decide(eventId: string, action: 'approve' | 'reject') {
    await apiFetch(`/calendars/${params.id}/submissions/${eventId}/${action}`, { method: 'POST' });
    await load();
  }
  async function addMember(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await apiFetch(`/calendars/${params.id}/members`, { method: 'POST', body: { userId: String(f.get('userId')) } });
      (e.target as HTMLFormElement).reset();
      setMsg('Member added.');
    } catch (er) {
      setMsg((er as ApiError).message);
    }
  }
  async function genKey(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const res = await apiFetch<{ key: string }>(`/calendars/${params.id}/api-keys`, {
        method: 'POST',
        body: { name: String(f.get('name') || 'API key') },
      });
      setNewKey(res.key);
      (e.target as HTMLFormElement).reset();
      await load();
    } catch (er) {
      setMsg((er as ApiError).message);
    }
  }
  async function addHook(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await apiFetch(`/calendars/${params.id}/webhooks`, {
        method: 'POST',
        body: { url: String(f.get('url')), events: ['registration.created'] },
      });
      (e.target as HTMLFormElement).reset();
      await load();
    } catch (er) {
      setMsg((er as ApiError).message);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{cal.name}</h1>
        <Link href={`/c/${cal.slug}`} className="btn-outline text-sm">
          Calendar Page ↗
        </Link>
      </div>
      {msg && <p className="mt-2 text-sm text-brand">{msg}</p>}

      <section className="card mt-6 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Events</h2>
          <Link href={`/events/new?calendarId=${cal.id}`} className="btn-solid text-sm">
            + Add Event
          </Link>
        </div>

        <div className="mt-3 flex gap-2">
          {(['upcoming', 'past'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setEventsTab(t)}
              className={eventsTab === t ? 'btn-solid px-4 py-1.5 text-sm' : 'btn-ghost text-sm'}
            >
              {t === 'upcoming' ? 'Upcoming' : 'Past'}
            </button>
          ))}
        </div>

        {(() => {
          const now = Date.now();
          const list = events.filter((e) =>
            eventsTab === 'upcoming' ? new Date(e.endAt).getTime() >= now : new Date(e.endAt).getTime() < now,
          );
          if (list.length === 0) {
            return (
              <p className="mt-4 text-sm text-fg-subtle">
                {eventsTab === 'upcoming' ? 'No upcoming events in this calendar yet.' : 'No past events.'}
              </p>
            );
          }
          return (
            <ul className="mt-4 space-y-2">
              {list.map((e) => (
                <li key={e.id} className="flex items-center justify-between rounded-lg bg-surface px-4 py-3 text-sm">
                  <div>
                    <div className="font-medium">{e.title}</div>
                    <div className="text-fg-subtle">
                      {formatInTimezone(e.startAt, e.timezone)} · {e._count?.registrations ?? 0} registered
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Link href={`/${e.slug}`} className="link">View</Link>
                    <Link href={`/events/${e.id}/manage`} className="link">Manage</Link>
                  </div>
                </li>
              ))}
            </ul>
          );
        })()}
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Settings</h2>
        <form onSubmit={saveSettings} className="mt-3 space-y-6">
          <BrandingUpload
            coverUrl={bannerUrl}
            onCoverChange={setBannerUrl}
            logoUrl={logoUrl}
            onLogoChange={setLogoUrl}
            coverHeightClass="h-28"
            logoSize={56}
          />

          <div className="card space-y-4 p-4">
            <div>
              <label className="label">Calendar name</label>
              <input name="name" required defaultValue={cal.name} className="input" />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea name="description" rows={2} defaultValue={cal.description ?? ''} className="input" />
            </div>
          </div>

          <div className="card p-4">
            <h3 className="font-semibold">Customization</h3>
            <div className="mt-3">
              <label className="label">Tint color</label>
              <div className="flex flex-wrap gap-2">
                {THEME_SWATCHES.map((c) => (
                  <button
                    key={c || 'none'}
                    type="button"
                    onClick={() => setAccent(c)}
                    title={c || 'Default'}
                    className={`h-8 w-8 rounded-full border-2 ${accent === c ? 'border-white' : 'border-transparent'}`}
                    style={{ background: c || 'linear-gradient(135deg,#8482e0,#c98fb0)' }}
                  />
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <label className="label">Public URL</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-fg-subtle">/c/</span>
                  <input name="slug" defaultValue={cal.slug} className="input flex-1" />
                </div>
              </div>
              <div>
                <label className="label">Status</label>
                <select name="status" defaultValue={cal.status} className="input">
                  <option value="active">Active</option>
                  <option value="coming_soon">Coming soon</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
          </div>

          <button type="submit" disabled={savingSettings} className="btn">
            {savingSettings ? 'Saving…' : 'Save settings'}
          </button>
        </form>
      </section>

      <section className="card mt-8 p-4">
        <h2 className="text-lg font-semibold">Pending submissions</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {subs.map((s) => (
            <li key={s.id} className="flex items-center justify-between">
              <span>{s.title} · {s.host.name ?? s.host.email}</span>
              <span className="flex gap-3">
                <button onClick={() => decide(s.id, 'approve')} className="text-green-600 hover:text-green-700">Approve</button>
                <button onClick={() => decide(s.id, 'reject')} className="text-red-600 hover:text-red-700">Reject</button>
              </span>
            </li>
          ))}
          {subs.length === 0 && <li className="text-fg-subtle">No pending submissions.</li>}
        </ul>
      </section>

      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Sub-admins</h2>
        <form onSubmit={addMember} className="mt-3 flex gap-2">
          <input name="userId" required placeholder="User ID" className="input flex-1" />
          <button className="btn-solid text-sm">Add</button>
        </form>
      </section>

      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">
          API keys <span className="text-xs text-fg-subtle">(Plus)</span>
        </h2>
        {newKey && (
          <p className="mt-3 break-all rounded-lg bg-surface p-2 text-xs text-fg-muted">
            Copy now (shown once): <b>{newKey}</b>
          </p>
        )}
        <ul className="mt-3 space-y-1 text-sm text-fg-muted">
          {keys.map((k) => (
            <li key={k.id}>{k.name} · {k.prefix}…</li>
          ))}
        </ul>
        <form onSubmit={genKey} className="mt-3 flex gap-2">
          <input name="name" placeholder="Key name" className="input flex-1" />
          <button className="btn-solid text-sm">Generate</button>
        </form>
      </section>

      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Webhooks</h2>
        <ul className="mt-3 space-y-1 text-sm text-fg-muted">
          {hooks.map((h) => (
            <li key={h.id}>{h.url} · {h.events.join(', ')}</li>
          ))}
          {hooks.length === 0 && <li className="text-fg-subtle">No webhooks.</li>}
        </ul>
        <form onSubmit={addHook} className="mt-3 flex gap-2">
          <input name="url" required placeholder="https://your-endpoint" className="input flex-1" />
          <button className="btn-solid text-sm">Add</button>
        </form>
      </section>
    </main>
  );
}
