'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getToken, type ApiError } from '@/lib/auth-client';
import { useAuth } from '@/components/auth-provider';
import { CheckinPanel } from '@/components/checkin-panel';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
import { IntegrationsPanel } from '@/components/integrations-panel';
import { AddGuests } from '@/components/add-guests';
import { AddToCalendar } from '@/components/add-to-calendar';

interface Guest {
  id: string;
  status: string;
  user: { name: string | null; email: string };
}
interface TicketType {
  id: string;
  name: string;
  kind: string;
  priceCents: number;
  quantitySold: number;
  quantityTotal: number | null;
}
interface Discount {
  id: string;
  code: string;
  kind: string;
  value: number;
  usedCount: number;
  maxUses: number | null;
}
interface EventDetail {
  id: string;
  slug: string;
  title: string;
  featured?: boolean;
  description?: string | null;
  startAt?: string;
  endAt?: string;
  locationType?: string;
  address?: { text?: string } | null;
  recap?: { body?: string; photos?: string[] } | null;
}
interface Cohost {
  id: string;
  user: { id: string; name: string | null; email: string };
}
interface Insights {
  going: number;
  checkedIn: number;
  checkInRate: number;
  revenueCents: number;
  counts: Record<string, number>;
  referrals: { userId: string; count: number }[];
}

export default function ManagePage({ params }: { params: { id: string } }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [cohosts, setCohosts] = useState<Cohost[]>([]);
  const [insights, setInsights] = useState<Insights | null>(null);
  const [audit, setAudit] = useState<{ id: string; action: string; createdAt: string }[]>([]);
  const [recapBody, setRecapBody] = useState('');
  const [recapPhotos, setRecapPhotos] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    const [ev, gs, tt, dc, ch, ins, au] = await Promise.all([
      apiFetch<EventDetail>(`/events/manage/${params.id}`),
      apiFetch<Guest[]>(`/events/${params.id}/registrations`),
      apiFetch<TicketType[]>(`/events/${params.id}/ticket-types`, { auth: false }),
      apiFetch<Discount[]>(`/events/${params.id}/discount-codes`).catch(() => []),
      apiFetch<Cohost[]>(`/events/${params.id}/cohosts`).catch(() => []),
      apiFetch<Insights>(`/events/${params.id}/registrations/insights`).catch(() => null),
      apiFetch<{ id: string; action: string; createdAt: string }[]>(`/events/${params.id}/audit`).catch(() => []),
    ]);
    setEvent(ev);
    setRecapBody(ev.recap?.body ?? '');
    setRecapPhotos((ev.recap?.photos ?? []).join('\n'));
    setGuests(gs);
    setTickets(tt);
    setDiscounts(dc);
    setCohosts(ch);
    setInsights(ins);
    setAudit(au);
  }, [params.id]);

  async function changeStatus(regId: string, status: string) {
    await apiFetch(`/registrations/${regId}`, { method: 'PATCH', body: { status } });
    await load();
  }
  async function downloadCsv() {
    const res = await fetch(`${API}/events/${params.id}/registrations/csv`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'guests.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
  async function toggleFeatured() {
    await apiFetch(`/events/${params.id}`, { method: 'PATCH', body: { featured: !event?.featured } });
    await load();
  }
  async function saveRecap(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const photos = recapPhotos.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
    try {
      await apiFetch(`/events/${params.id}`, {
        method: 'PATCH',
        body: { recap: { body: recapBody, photos } },
      });
      setErr('Recap saved.');
      await load();
    } catch (er) {
      setErr((er as ApiError).message);
    }
  }
  async function transfer(regId: string) {
    const email = window.prompt('Transfer this ticket to (email):');
    if (!email) return;
    try {
      await apiFetch(`/registrations/${regId}/transfer`, { method: 'POST', body: { email } });
      await load();
    } catch (er) {
      setErr((er as ApiError).message);
    }
  }
  async function sendSms(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const phones = String(f.get('phones') || '').split(/[\s,;]+/).filter(Boolean);
    try {
      await apiFetch(`/events/${params.id}/registrations/invite/sms`, { method: 'POST', body: { phones } });
      (e.target as HTMLFormElement).reset();
      setErr('SMS invites sent.');
    } catch (er) {
      setErr((er as ApiError).message);
    }
  }

  async function addCohost(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await apiFetch(`/events/${params.id}/cohosts`, { method: 'POST', body: { email: String(f.get('email')) } });
      (e.target as HTMLFormElement).reset();
      await load();
    } catch (er) {
      setErr((er as ApiError).message);
    }
  }
  async function removeCohost(userId: string) {
    await apiFetch(`/events/${params.id}/cohosts/${userId}`, { method: 'DELETE' });
    await load();
  }

  async function addDiscount(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const kind = String(f.get('kind'));
    try {
      await apiFetch(`/events/${params.id}/discount-codes`, {
        method: 'POST',
        body: {
          code: String(f.get('code')),
          kind,
          value: kind === 'pct' ? Number(f.get('value')) : Number(f.get('value')) * 100,
        },
      });
      (e.target as HTMLFormElement).reset();
      await load();
    } catch (er) {
      setErr((er as ApiError).message);
    }
  }

  async function delDiscount(id: string) {
    await apiFetch(`/discount-codes/${id}`, { method: 'DELETE' });
    await load();
  }

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    load().catch((e) => setErr((e as ApiError).message));
  }, [user, loading, router, load]);

  async function act(regId: string, action: string) {
    await apiFetch(`/registrations/${regId}/${action}`, { method: 'POST' });
    await load();
  }

  async function addTicket(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const kind = String(f.get('kind'));
    try {
      await apiFetch(`/events/${params.id}/ticket-types`, {
        method: 'POST',
        body: {
          name: String(f.get('name')),
          kind,
          priceCents: kind === 'paid' ? Number(f.get('price')) * 100 : 0,
          quantityTotal: f.get('qty') ? Number(f.get('qty')) : undefined,
        },
      });
      (e.target as HTMLFormElement).reset();
      await load();
    } catch (er) {
      setErr((er as ApiError).message);
    }
  }

  if (loading || !event) return <main className="p-10 text-fg-subtle">Loading…</main>;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-bold">{event.title}</h1>
      <div className="mt-2 flex flex-wrap gap-4 text-sm">
        <a href={`/${event.slug}`} className="link">
          View public page
        </a>
        <a href={`/events/${event.id}/edit`} className="link">
          Edit event
        </a>
        <button onClick={downloadCsv} className="link">
          Export CSV
        </button>
        <button onClick={toggleFeatured} className="link">
          {event.featured ? '★ Featured (unfeature)' : '☆ Feature'}
        </button>
        <a href={`/embed/${event.slug}`} className="link" target="_blank" rel="noreferrer">
          Embed
        </a>
      </div>
      {event.startAt && event.endAt && (
        <div className="mt-3">
          <AddToCalendar
            compact
            slug={event.slug}
            title={event.title}
            description={event.description}
            startAt={event.startAt}
            endAt={event.endAt}
            location={event.locationType === 'online' ? 'Online' : event.address?.text}
          />
        </div>
      )}
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}

      {/* Insights */}
      {insights && (
        <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { k: 'Going', v: insights.going },
            { k: 'Checked in', v: `${insights.checkedIn} (${insights.checkInRate}%)` },
            { k: 'Waitlist', v: insights.counts.waitlist ?? 0 },
            { k: 'Revenue', v: `$${(insights.revenueCents / 100).toFixed(2)}` },
          ].map((s) => (
            <div key={s.k} className="card p-4">
              <div className="text-2xl font-bold">{s.v}</div>
              <div className="label mt-1">{s.k}</div>
            </div>
          ))}
        </section>
      )}

      {/* Co-hosts */}
      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Co-hosts</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {cohosts.map((c) => (
            <li key={c.id} className="flex items-center gap-3 text-fg-muted">
              {c.user.name ?? c.user.email}
              <button onClick={() => removeCohost(c.user.id)} className="text-red-600 hover:text-red-700">
                remove
              </button>
            </li>
          ))}
          {cohosts.length === 0 && <li className="text-fg-subtle">No co-hosts yet.</li>}
        </ul>
        <form onSubmit={addCohost} className="mt-3 flex gap-2">
          <input name="email" type="email" required placeholder="Co-host email" className="input flex-1" />
          <button type="submit" className="btn-solid text-sm">
            Add co-host
          </button>
        </form>
      </section>

      {/* Ticket types */}
      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Tickets</h2>
        <ul className="mt-2 space-y-1 text-sm text-fg-muted">
          {tickets.map((t) => (
            <li key={t.id}>
              {t.name} · {t.kind} · ${(t.priceCents / 100).toFixed(2)} · sold {t.quantitySold}
              {t.quantityTotal != null ? `/${t.quantityTotal}` : ''}
            </li>
          ))}
          {tickets.length === 0 && <li className="text-fg-subtle">No ticket types yet.</li>}
        </ul>
        <form onSubmit={addTicket} className="mt-3 flex flex-wrap gap-2 text-sm">
          <input name="name" required placeholder="Ticket name" className="input flex-1" />
          <select name="kind" className="input w-auto" defaultValue="free">
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
          <input name="price" type="number" step="0.01" placeholder="Price $" className="input w-24" />
          <input name="qty" type="number" placeholder="Qty" className="input w-20" />
          <button type="submit" className="btn-solid text-sm">
            Add
          </button>
        </form>
      </section>

      {/* Discount codes */}
      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Discount codes</h2>
        <ul className="mt-2 space-y-1 text-sm text-fg-muted">
          {discounts.map((d) => (
            <li key={d.id} className="flex items-center gap-3">
              <b>{d.code}</b> · {d.kind === 'pct' ? `${d.value}%` : `$${(d.value / 100).toFixed(2)}`} · used {d.usedCount}
              <button onClick={() => delDiscount(d.id)} className="text-red-600 hover:text-red-700">
                remove
              </button>
            </li>
          ))}
          {discounts.length === 0 && <li className="text-fg-subtle">No codes yet.</li>}
        </ul>
        <form onSubmit={addDiscount} className="mt-3 flex flex-wrap gap-2 text-sm">
          <input name="code" required placeholder="CODE" className="input flex-1" />
          <select name="kind" className="input w-auto" defaultValue="pct">
            <option value="pct">% off</option>
            <option value="fixed">$ off</option>
          </select>
          <input name="value" type="number" step="0.01" required placeholder="Value" className="input w-24" />
          <button type="submit" className="btn-solid text-sm">
            Add code
          </button>
        </form>
      </section>

      {/* Check-in (QR scanner + live counter) */}
      <CheckinPanel eventId={params.id} />

      {/* Integrations (Zoom / Google contacts import) */}
      <IntegrationsPanel eventId={params.id} />

      {/* Guests */}
      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Guests ({guests.length})</h2>
        <AddGuests eventId={params.id} onDone={load} />
        <form onSubmit={sendSms} className="mt-2 flex gap-2 text-sm">
          <input name="phones" placeholder="SMS invite — phone numbers (comma-separated)" className="input flex-1" />
          <button type="submit" className="btn-outline text-sm">
            SMS invite
          </button>
        </form>
        <ul className="mt-2 divide-y divide-white/5">
          {guests.map((g) => (
            <li key={g.id} className="flex items-center justify-between py-2 text-sm text-fg">
              <span>{g.user.name ?? g.user.email}</span>
              <span className="flex items-center gap-2">
                {g.status === 'going' && (
                  <button onClick={() => act(g.id, 'check-in')} className="text-brand-400 hover:text-brand">
                    Check in
                  </button>
                )}
                <button onClick={() => transfer(g.id)} className="text-fg-muted hover:text-brand-400">
                  transfer
                </button>
                {/* Edit a guest's status directly */}
                <select
                  value={g.status}
                  onChange={(e) => changeStatus(g.id, e.target.value)}
                  className="rounded-lg border border-line bg-surface px-2 py-1 text-xs"
                >
                  {['going', 'waitlist', 'pending_approval', 'invited', 'declined', 'cancelled', 'checked_in'].map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ),
                  )}
                </select>
              </span>
            </li>
          ))}
          {guests.length === 0 && <li className="py-2 text-fg-subtle">No guests yet.</li>}
        </ul>
      </section>

      {/* Event recap (post-event) */}
      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Event recap</h2>
        <p className="mt-1 text-sm text-fg-subtle">
          Share a summary and photos after the event — shown on the event page once it has ended.
        </p>
        <form onSubmit={saveRecap} className="mt-3 space-y-3">
          <textarea
            value={recapBody}
            onChange={(e) => setRecapBody(e.target.value)}
            rows={4}
            placeholder="Thanks to everyone who came! Highlights…"
            className="input"
          />
          <textarea
            value={recapPhotos}
            onChange={(e) => setRecapPhotos(e.target.value)}
            rows={2}
            placeholder="Photo URLs — one per line or comma-separated"
            className="input"
          />
          <button type="submit" className="btn-solid text-sm">
            Save recap
          </button>
        </form>
      </section>

      {/* Audit log */}
      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Activity log</h2>
        <ul className="mt-2 space-y-1 text-sm text-fg-muted">
          {audit.map((a) => (
            <li key={a.id}>
              {new Date(a.createdAt).toLocaleString()} — {a.action}
            </li>
          ))}
          {audit.length === 0 && <li className="text-fg-subtle">No activity yet.</li>}
        </ul>
      </section>
    </main>
  );
}
