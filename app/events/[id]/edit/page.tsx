'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, type ApiError } from '@/lib/auth-client';
import { useAuth } from '@/components/auth-provider';
import { LocationMap } from '@/components/location-map';
import { THEME_SWATCHES } from '@/lib/theme-swatches';
import { CoverUpload } from '@/components/cover-upload';

interface QRow {
  label: string;
  type: string;
}

interface EventData {
  id: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  startAt: string;
  endAt: string;
  locationType: string;
  address: Record<string, unknown> | null;
  onlineUrl: string | null;
  visibility: string;
  status: string;
  capacity: number | null;
  calendarId: string | null;
  theme: { accent?: string } | null;
  tags: string[];
  recurrenceRule: string | null;
  tokenGate: { chain?: string; contract?: string } | null;
  agenda: { time?: string; title?: string }[] | null;
  taxRatePct: number | null;
  metaPixelId: string | null;
  gaId: string | null;
  questions?: { label: string; type: string }[];
}

// Convert an ISO string to the value a datetime-local input expects.
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function recurrenceFromRule(rule: string | null): string {
  const freq = rule?.match(/FREQ=([A-Z]+)/)?.[1];
  return freq ? freq.toLowerCase() : 'none';
}

export default function EditEventPage({ params }: { params: { id: string } }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [ev, setEv] = useState<EventData | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [calendars, setCalendars] = useState<{ id: string; name: string }[]>([]);
  const [questions, setQuestions] = useState<QRow[]>([]);
  const [tokenGated, setTokenGated] = useState(false);
  const [location, setLocation] = useState('');
  const [locationType, setLocationType] = useState('physical');
  const [coverUrl, setCoverUrl] = useState('');
  const [accent, setAccent] = useState('');
  const [agenda, setAgenda] = useState<{ time: string; title: string }[]>([]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    Promise.all([
      apiFetch<EventData>(`/events/manage/${params.id}`),
      apiFetch<{ id: string; name: string }[]>('/calendars/mine').catch(() => []),
    ])
      .then(([data, cals]) => {
        setEv(data);
        setCalendars(cals);
        setLocationType(data.locationType);
        setLocation((data.address?.text as string | undefined) ?? '');
        setCoverUrl(data.coverUrl ?? '');
        setAccent(data.theme?.accent ?? '');
        setAgenda((data.agenda ?? []).map((a) => ({ time: a.time ?? '', title: a.title ?? '' })));
        setTokenGated(!!data.tokenGate);
        setQuestions((data.questions ?? []).map((q) => ({ label: q.label, type: q.type })));
      })
      .catch((e) => setError((e as ApiError).message));
  }, [user, loading, router, params.id]);

  if (loading || !ev) return <main className="p-10 text-fg-subtle">Loading…</main>;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const f = new FormData(e.currentTarget);
    const recurrence = String(f.get('recurrence') || 'none');
    const tags = String(f.get('tags') || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    try {
      await apiFetch(`/events/${params.id}`, {
        method: 'PATCH',
        body: {
          title: String(f.get('title')),
          description: String(f.get('description') || ''),
          coverUrl: coverUrl.trim() || undefined,
          startAt: new Date(String(f.get('startAt'))).toISOString(),
          endAt: new Date(String(f.get('endAt'))).toISOString(),
          locationType,
          address: f.get('location') ? { text: String(f.get('location')) } : undefined,
          onlineUrl: String(f.get('onlineUrl') || '').trim() || undefined,
          visibility: String(f.get('visibility')),
          status: String(f.get('status')),
          capacity: f.get('capacity') ? Number(f.get('capacity')) : undefined,
          calendarId: String(f.get('calendarId') || '') || undefined,
          recurrenceRule: recurrence === 'none' ? undefined : `FREQ=${recurrence.toUpperCase()}`,
          theme: accent ? { accent } : undefined,
          tags: tags.length ? tags : [],
          tokenGate: tokenGated
            ? { chain: String(f.get('gateChain') || 'sol'), contract: String(f.get('gateContract') || '') }
            : undefined,
          agenda: agenda.filter((a) => a.title.trim()),
          questions: questions.filter((q) => q.label.trim()).map((q) => ({ label: q.label, type: q.type })),
          taxRatePct: f.get('taxRatePct') ? Number(f.get('taxRatePct')) : undefined,
          metaPixelId: String(f.get('metaPixelId') || '') || undefined,
          gaId: String(f.get('gaId') || '') || undefined,
        },
      });
      router.push(`/events/${params.id}/manage`);
    } catch (err) {
      setError((err as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <h1 className="text-2xl font-bold">Edit event</h1>
      <form onSubmit={submit} className="mt-6 space-y-6">
        <div className="card space-y-4 p-4">
          <div>
            <label className="label">Event title</label>
            <input name="title" required defaultValue={ev.title} className="input" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea name="description" rows={3} defaultValue={ev.description ?? ''} className="input" />
          </div>
          <div>
            <label className="label">Cover image</label>
            <CoverUpload value={coverUrl} onChange={setCoverUrl} heightClass="h-44" />
          </div>
        </div>

        <div className="card space-y-4 p-4">
          <h2 className="font-semibold">Date &amp; location</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Start</label>
              <input name="startAt" type="datetime-local" required defaultValue={toLocalInput(ev.startAt)} className="input" />
            </div>
            <div>
              <label className="label">End</label>
              <input name="endAt" type="datetime-local" required defaultValue={toLocalInput(ev.endAt)} className="input" />
            </div>
          </div>
          <select name="locationType" className="input" value={locationType} onChange={(e) => setLocationType(e.target.value)}>
            <option value="physical">In person</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
          </select>
          {locationType !== 'online' && (
            <>
              <input
                name="location"
                placeholder="Location / address"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="input"
              />
              <LocationMap address={location} />
            </>
          )}
          {locationType !== 'physical' && (
            <input
              name="onlineUrl"
              defaultValue={ev.onlineUrl ?? ''}
              placeholder="Meeting link (Zoom, Meet…) — leave blank to auto-provision"
              className="input"
            />
          )}
        </div>

        <div className="card space-y-4 p-4">
          <h2 className="font-semibold">Registration</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Visibility</label>
              <select name="visibility" className="input" defaultValue={ev.visibility}>
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="approval">Approval required</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select name="status" className="input" defaultValue={ev.status}>
                <option value="live">Live</option>
                <option value="draft">Draft</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Capacity</label>
            <input name="capacity" type="number" min={1} defaultValue={ev.capacity ?? ''} placeholder="Unlimited" className="input" />
          </div>
          <div>
            <label className="label">Tags</label>
            <input name="tags" defaultValue={(ev.tags ?? []).join(', ')} placeholder="tech, networking" className="input" />
          </div>
          {calendars.length > 0 && (
            <div>
              <label className="label">Calendar (optional)</label>
              <select name="calendarId" className="input" defaultValue={ev.calendarId ?? ''}>
                <option value="">— None —</option>
                {calendars.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="card p-4">
          <h2 className="font-semibold">Customization</h2>
          <div className="mt-3">
            <label className="label">Theme</label>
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
          <label className="mt-4 block">
            <span className="label">Repeat</span>
            <select name="recurrence" className="input" defaultValue={recurrenceFromRule(ev.recurrenceRule)}>
              <option value="none">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>
        </div>

        <div className="card space-y-5 p-4">
          <h2 className="font-semibold">Advanced</h2>

          {/* Custom registration questions */}
          <div>
            <div className="flex items-center justify-between">
              <span className="label !mb-0">Registration questions</span>
              <button
                type="button"
                onClick={() => setQuestions([...questions, { label: '', type: 'short_text' }])}
                className="text-sm text-brand-400 hover:text-brand"
              >
                + Add question
              </button>
            </div>
            {questions.map((q, i) => (
              <div key={i} className="mt-2 flex gap-2">
                <input
                  value={q.label}
                  onChange={(e) => {
                    const next = [...questions];
                    next[i] = { ...q, label: e.target.value };
                    setQuestions(next);
                  }}
                  placeholder="Question"
                  className="input"
                />
                <select
                  value={q.type}
                  onChange={(e) => {
                    const next = [...questions];
                    next[i] = { ...q, type: e.target.value };
                    setQuestions(next);
                  }}
                  className="input w-auto"
                >
                  <option value="short_text">Text</option>
                  <option value="long_text">Paragraph</option>
                  <option value="single_select">Single</option>
                  <option value="checkbox">Checkbox</option>
                </select>
                <button type="button" onClick={() => setQuestions(questions.filter((_, j) => j !== i))} className="text-red-600 hover:text-red-700">
                  ×
                </button>
              </div>
            ))}
          </div>

          {/* Token gating */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-fg">
              <input type="checkbox" checked={tokenGated} onChange={(e) => setTokenGated(e.target.checked)} />
              Token-gate this event (crypto)
            </label>
            {tokenGated && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <select name="gateChain" className="input" defaultValue={ev.tokenGate?.chain ?? 'sol'}>
                  <option value="sol">Solana</option>
                  <option value="eth">Ethereum</option>
                </select>
                <input name="gateContract" defaultValue={ev.tokenGate?.contract ?? ''} placeholder="Token / contract" className="input" />
              </div>
            )}
          </div>

          {/* Agenda */}
          <div>
            <div className="flex items-center justify-between">
              <span className="label !mb-0">Agenda</span>
              <button type="button" onClick={() => setAgenda([...agenda, { time: '', title: '' }])} className="text-sm text-brand-400 hover:text-brand">
                + Add item
              </button>
            </div>
            {agenda.map((a, i) => (
              <div key={i} className="mt-2 flex gap-2">
                <input
                  value={a.time}
                  onChange={(e) => { const n = [...agenda]; n[i] = { ...a, time: e.target.value }; setAgenda(n); }}
                  placeholder="6:00 PM"
                  className="input w-28"
                />
                <input
                  value={a.title}
                  onChange={(e) => { const n = [...agenda]; n[i] = { ...a, title: e.target.value }; setAgenda(n); }}
                  placeholder="Session title"
                  className="input"
                />
                <button type="button" onClick={() => setAgenda(agenda.filter((_, j) => j !== i))} className="text-red-600 hover:text-red-700">
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <input name="taxRatePct" type="number" min={0} max={100} defaultValue={ev.taxRatePct ?? ''} placeholder="Tax %" className="input" />
            <input name="metaPixelId" defaultValue={ev.metaPixelId ?? ''} placeholder="Meta Pixel ID" className="input" />
            <input name="gaId" defaultValue={ev.gaId ?? ''} placeholder="GA ID" className="input" />
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn w-full py-3">
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </main>
  );
}
