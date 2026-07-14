'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch, type ApiError } from '@/lib/auth-client';
import { LocationMap } from '@/components/location-map';
import { THEME_SWATCHES } from '@/lib/theme-swatches';
import { CoverUpload } from '@/components/cover-upload';

interface QRow {
  label: string;
  type: string;
}

export default function NewEventPage() {
  return (
    <Suspense fallback={<main className="p-10 text-fg-subtle">Loading…</main>}>
      <NewEventForm />
    </Suspense>
  );
}

function NewEventForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedCalendarId = searchParams.get('calendarId') ?? '';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [questions, setQuestions] = useState<QRow[]>([]);
  const [tokenGated, setTokenGated] = useState(false);
  const [location, setLocation] = useState('');
  const [accent, setAccent] = useState('');
  const [agenda, setAgenda] = useState<{ time: string; title: string }[]>([]);
  const [calendars, setCalendars] = useState<{ id: string; name: string }[]>([]);
  const [locationType, setLocationType] = useState('physical');
  const [coverUrl, setCoverUrl] = useState('');

  useEffect(() => {
    apiFetch<{ id: string; name: string }[]>('/calendars/mine')
      .then(setCalendars)
      .catch(() => setCalendars([]));
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const recurrence = String(f.get('recurrence') || 'none');
    try {
      const tags = String(f.get('tags') || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const body: Record<string, unknown> = {
        title: String(f.get('title')),
        description: String(f.get('description') || ''),
        coverUrl: coverUrl.trim() || undefined,
        startAt: new Date(String(f.get('startAt'))).toISOString(),
        endAt: new Date(String(f.get('endAt'))).toISOString(),
        timezone: tz,
        locationType: String(f.get('locationType')),
        address: f.get('location') ? { text: String(f.get('location')) } : undefined,
        onlineUrl: String(f.get('onlineUrl') || '').trim() || undefined,
        visibility: String(f.get('visibility')),
        capacity: f.get('capacity') ? Number(f.get('capacity')) : undefined,
        status: 'live',
        recurrenceRule: recurrence === 'none' ? undefined : `FREQ=${recurrence.toUpperCase()}`,
        questions: questions.filter((q) => q.label.trim()).map((q) => ({ label: q.label, type: q.type })),
        tokenGate: tokenGated ? { chain: String(f.get('gateChain') || 'sol'), contract: String(f.get('gateContract') || '') } : undefined,
        theme: accent ? { accent } : undefined,
        tags: tags.length ? tags : undefined,
        agenda: agenda.filter((a) => a.title.trim()),
        calendarId: String(f.get('calendarId') || '') || undefined,
        taxRatePct: f.get('taxRatePct') ? Number(f.get('taxRatePct')) : undefined,
        metaPixelId: String(f.get('metaPixelId') || '') || undefined,
        gaId: String(f.get('gaId') || '') || undefined,
      };
      const ev = await apiFetch<{ id: string; slug: string }>('/events', { method: 'POST', body });
      // Invite guests entered during creation.
      const emails = String(f.get('invites') || '')
        .split(/[\s,;]+/)
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s.includes('@'));
      if (emails.length) {
        await apiFetch(`/events/${ev.id}/registrations/invite/bulk`, {
          method: 'POST',
          body: { emails },
        }).catch(() => undefined);
      }
      router.push(`/${ev.slug}`);
    } catch (err) {
      setError((err as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <h1 className="text-2xl font-bold">Create event</h1>
      <form onSubmit={submit} className="mt-6 space-y-6">
        <div className="card space-y-4 p-4">
          <div>
            <label className="label">Event title</label>
            <input name="title" required placeholder="Karachi Tech Meetup" className="input" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea name="description" rows={3} placeholder="What's this event about?" className="input" />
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
              <input name="startAt" type="datetime-local" required className="input" />
            </div>
            <div>
              <label className="label">End</label>
              <input name="endAt" type="datetime-local" required className="input" />
            </div>
          </div>
          <select
            name="locationType"
            className="input"
            value={locationType}
            onChange={(e) => setLocationType(e.target.value)}
          >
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
            <input name="onlineUrl" placeholder="Meeting link (Zoom, Meet…) — leave blank to auto-provision" className="input" />
          )}
        </div>

        <div className="card space-y-4 p-4">
          <h2 className="font-semibold">Registration</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Visibility</label>
              <select name="visibility" className="input" defaultValue="public">
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="approval">Approval required</option>
              </select>
            </div>
            <div>
              <label className="label">Capacity</label>
              <input name="capacity" type="number" min={1} placeholder="Unlimited" className="input" />
            </div>
          </div>
          <div>
            <label className="label">Tags</label>
            <input name="tags" placeholder="tech, networking" className="input" />
          </div>
          {calendars.length > 0 && (
            <div>
              <label className="label">Add to calendar (optional)</label>
              <select name="calendarId" className="input" defaultValue={preselectedCalendarId}>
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
            <select name="recurrence" className="input" defaultValue="none">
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
                <select name="gateChain" className="input" defaultValue="sol">
                  <option value="sol">Solana</option>
                  <option value="eth">Ethereum</option>
                </select>
                <input name="gateContract" placeholder="Token / contract" className="input" />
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
            <input name="taxRatePct" type="number" min={0} max={100} placeholder="Tax %" className="input" />
            <input name="metaPixelId" placeholder="Meta Pixel ID" className="input" />
            <input name="gaId" placeholder="GA ID" className="input" />
          </div>
        </div>

        <div className="card p-4">
          <label className="label">Invite guests (optional)</label>
          <textarea
            name="invites"
            rows={2}
            placeholder="Emails separated by commas or new lines — they'll get an invite to accept"
            className="input"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn w-full py-3">
          {busy ? 'Creating…' : 'Publish event'}
        </button>
      </form>
    </main>
  );
}
