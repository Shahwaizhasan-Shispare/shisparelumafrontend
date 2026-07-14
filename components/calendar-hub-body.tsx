'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/auth-client';
import { API_BASE, type PublicEvent } from '@/lib/api';
import { useAuth } from './auth-provider';
import { SubscribeButton } from './subscribe-button';
import { AddEventMenu } from './add-event-menu';
import { GoogleCalendarConnect } from './google-calendar-connect';

interface Calendar {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  theme?: { accent?: string } | null;
  _count?: { subscriptions: number };
}

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** yyyy-mm-dd key in the viewer's local timezone (used to group + match days). */
function dayKey(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA');
}
function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
function dayHeading(iso: string): { big: string; small: string } {
  const d = new Date(iso);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const key = d.toLocaleDateString('en-CA');
  let big = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  if (key === today.toLocaleDateString('en-CA')) big = 'Today';
  else if (key === tomorrow.toLocaleDateString('en-CA')) big = 'Tomorrow';
  return { big, small: d.toLocaleDateString([], { weekday: 'long' }) };
}
function gmtLabel(): string {
  const offsetMin = -new Date().getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const h = Math.floor(Math.abs(offsetMin) / 60);
  const m = Math.abs(offsetMin) % 60;
  return `GMT${sign}${h}${m ? ':' + String(m).padStart(2, '0') : ''}`;
}

export function CalendarHubBody({ calendar, events }: { calendar: Calendar; events: PublicEvent[] }) {
  const accent = calendar.theme?.accent;
  const { user, loading } = useAuth();
  const [isManager, setIsManager] = useState(false);
  const [view, setView] = useState<'cards' | 'list'>('cards');
  const [query, setQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  // Live clock in the header (client-only to avoid hydration mismatch).
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (loading || !user) return;
    apiFetch<{ id: string }[]>('/calendars/mine')
      .then((mine) => setIsManager(mine.some((c) => c.id === calendar.id)))
      .catch(() => setIsManager(false));
  }, [user, loading, calendar.id]);

  const nowMs = Date.now();
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      if (selectedDay && dayKey(e.startAt) !== selectedDay) return false;
      if (q && !e.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [events, query, selectedDay]);

  const upcoming = filtered.filter((e) => new Date(e.endAt).getTime() >= nowMs);
  const past = filtered
    .filter((e) => new Date(e.endAt).getTime() < nowMs)
    .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());

  const addEventHref = `/events/new?calendarId=${calendar.id}`;

  return (
    <>
      {/* Header: logo + name + timezone clock + Manage */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-brand-grad text-2xl font-semibold text-white">
            {calendar.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={calendar.logoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              calendar.name[0]?.toUpperCase()
            )}
          </span>
          <div>
            <h1 className="text-3xl font-bold" style={accent ? { color: accent } : undefined}>
              {calendar.name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-fg-subtle">
              <span>🕐</span>
              Times in {gmtLabel()}
              {now && <span> — {now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>}
            </p>
            {calendar.description && <p className="mt-2 max-w-lg text-fg-muted">{calendar.description}</p>}
          </div>
        </div>
        {isManager && (
          <Link
            href={`/calendars/${calendar.id}/manage`}
            className="btn-outline shrink-0 text-sm"
            style={accent ? { color: accent, borderColor: accent } : undefined}
          >
            Manage ↗
          </Link>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-[1fr_300px]">
        {/* Left: events timeline */}
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Events</h2>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setView('cards')}
                title="Card view"
                className={`grid h-8 w-8 place-items-center rounded-lg ${view === 'cards' ? 'bg-surface-2 text-fg' : 'text-fg-subtle hover:bg-surface-2'}`}
              >
                ▦
              </button>
              <button
                onClick={() => setView('list')}
                title="List view"
                className={`grid h-8 w-8 place-items-center rounded-lg ${view === 'list' ? 'bg-surface-2 text-fg' : 'text-fg-subtle hover:bg-surface-2'}`}
              >
                ☰
              </button>
              <button
                onClick={() => setShowSearch((v) => !v)}
                title="Search"
                className="grid h-8 w-8 place-items-center rounded-lg text-fg-subtle hover:bg-surface"
              >
                🔍
              </button>
            </div>
          </div>

          {showSearch && (
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events…"
              className="input mt-3"
            />
          )}
          {selectedDay && (
            <button onClick={() => setSelectedDay(null)} className="mt-3 text-sm link">
              Showing {new Date(selectedDay).toLocaleDateString([], { month: 'long', day: 'numeric' })} · clear ✕
            </button>
          )}

          {/* Upcoming */}
          <div className="mt-4">
            {upcoming.length === 0 ? (
              <div className="card flex items-center justify-between p-5">
                <div>
                  <div className="font-semibold">No Upcoming Events</div>
                  <div className="text-sm text-fg-subtle">
                    {isManager ? 'Why not create a new event now?' : 'Check back soon for new events.'}
                  </div>
                </div>
                {isManager && (
                  <Link href={addEventHref} className="link font-medium" style={accent ? { color: accent } : undefined}>
                    Create Event →
                  </Link>
                )}
              </div>
            ) : (
              <Timeline events={upcoming} view={view} isManager={isManager} accent={accent} />
            )}
          </div>

          {/* Past */}
          {past.length > 0 && (
            <div className="mt-10">
              <h3 className="mb-4 text-lg font-semibold text-fg-muted">Past Events</h3>
              <Timeline events={past} view={view} isManager={isManager} accent={accent} />
            </div>
          )}
        </div>

        {/* Right: add event + mini calendar + subscribe */}
        <aside className="space-y-4 md:sticky md:top-24 md:self-start">
          {isManager && (
            <div className="space-y-2">
              <AddEventMenu calendarId={calendar.id} accent={accent} />
              <GoogleCalendarConnect returnTo={`/c/${calendar.slug}`} accent={accent} />
            </div>
          )}
          <MiniCalendar
            events={events}
            selectedDay={selectedDay}
            onSelectDay={(k) => setSelectedDay((cur) => (cur === k ? null : k))}
            accent={accent}
          />
          <div className="card space-y-3 p-4">
            <SubscribeButton calendarId={calendar.id} accent={accent} />
            <a
              href={`${API_BASE}/calendars/${calendar.slug}/ics`}
              className="block text-center text-xs link"
              style={accent ? { color: accent } : undefined}
            >
              Subscribe via iCal
            </a>
          </div>
        </aside>
      </div>
    </>
  );
}

/** Events grouped by day with a vertical timeline rail. */
function Timeline({
  events,
  view,
  isManager,
  accent,
}: {
  events: PublicEvent[];
  view: 'cards' | 'list';
  isManager: boolean;
  accent?: string;
}) {
  const groups = new Map<string, PublicEvent[]>();
  for (const e of events) {
    const k = dayKey(e.startAt);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }

  return (
    <div className="space-y-8">
      {[...groups.entries()].map(([key, evs]) => {
        const { big, small } = dayHeading(evs[0]!.startAt);
        return (
          <div key={key} className="relative pl-5">
            <span className="absolute left-0 top-2 h-2 w-2 -translate-x-1/2 rounded-full bg-neutral-500" />
            <span className="absolute left-0 top-3 h-full w-px -translate-x-1/2 bg-surface-2" />
            <div className="mb-3 flex items-baseline gap-2">
              <span className="font-semibold">{big}</span>
              <span className="text-sm text-fg-subtle">{small}</span>
            </div>
            <div className="space-y-3">
              {evs.map((e) =>
                view === 'list' ? (
                  <ListRow key={e.id} e={e} isManager={isManager} accent={accent} />
                ) : (
                  <EventCard key={e.id} e={e} isManager={isManager} />
                ),
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function locationText(e: PublicEvent): string {
  if (e.locationType === 'online') return 'Online';
  return (e.address?.text as string | undefined) ?? 'Location TBA';
}

/** External events link out (new tab); internal events go to their event page. */
function EvLink({ e, className, children }: { e: PublicEvent; className?: string; children: React.ReactNode }) {
  if (e.externalUrl) {
    return (
      <a href={e.externalUrl} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={`/${e.slug}`} className={className}>
      {children}
    </Link>
  );
}

function EventCard({ e, isManager }: { e: PublicEvent; isManager: boolean }) {
  return (
    <div className="card p-4">
      <div className="flex gap-4">
        <div className="min-w-0 flex-1">
          <div className="text-sm text-fg-muted">{timeLabel(e.startAt)}</div>
          <EvLink e={e} className="mt-0.5 block text-lg font-semibold hover:underline">
            {e.title}
            {e.externalUrl && <span className="ml-1 text-xs font-normal text-fg-subtle">↗ External</span>}
          </EvLink>
          <div className="mt-2 flex items-center gap-2 text-sm text-fg-muted">
            <span className="grid h-5 w-5 place-items-center overflow-hidden rounded-full bg-brand-grad text-[10px] font-semibold text-white">
              {e.host.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={e.host.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                (e.host.name ?? '?')[0]?.toUpperCase()
              )}
            </span>
            By {e.host.name ?? 'Host'}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-sm text-fg-muted">
            <span>📍</span>
            {locationText(e)}
          </div>
          {isManager && !e.externalUrl && (
            <Link href={`/events/${e.id}/manage`} className="btn-outline mt-3 inline-flex text-xs">
              Manage Event →
            </Link>
          )}
        </div>
        <EvLink
          e={e}
          className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-grad text-2xl font-bold text-white/80"
        >
          {e.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={e.coverUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            e.title[0]?.toUpperCase()
          )}
        </EvLink>
      </div>
    </div>
  );
}

function ListRow({ e, isManager, accent }: { e: PublicEvent; isManager: boolean; accent?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-surface px-4 py-2.5 text-sm">
      <div className="flex min-w-0 items-center gap-3">
        <span className="w-16 shrink-0 text-fg-muted">{timeLabel(e.startAt)}</span>
        <EvLink e={e} className="truncate font-medium hover:underline">
          {e.title}
        </EvLink>
      </div>
      {isManager && !e.externalUrl ? (
        <Link href={`/events/${e.id}/manage`} className="shrink-0 link" style={accent ? { color: accent } : undefined}>
          Manage
        </Link>
      ) : (
        <EvLink e={e} className="shrink-0 link">
          View
        </EvLink>
      )}
    </div>
  );
}

/** Compact month grid with a dot under days that have events; click filters the list. */
function MiniCalendar({
  events,
  selectedDay,
  onSelectDay,
  accent,
}: {
  events: PublicEvent[];
  selectedDay: string | null;
  onSelectDay: (dayKey: string) => void;
  accent?: string;
}) {
  const first = events[0] ? new Date(events[0].startAt) : new Date();
  const [cursor, setCursor] = useState(new Date(first.getFullYear(), first.getMonth(), 1));
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventDays = new Set(
    events
      .map((e) => new Date(e.startAt))
      .filter((d) => d.getFullYear() === year && d.getMonth() === month)
      .map((d) => d.getDate()),
  );

  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const monthName = cursor.toLocaleString('en-US', { month: 'long' });

  return (
    <div className="card p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold">
          {monthName} {year}
        </span>
        <div className="flex gap-1">
          <button
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="grid h-6 w-6 place-items-center rounded text-fg-muted hover:bg-surface"
          >
            ‹
          </button>
          <button
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="grid h-6 w-6 place-items-center rounded text-fg-muted hover:bg-surface"
          >
            ›
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-[10px] text-fg-subtle">
        {DOW.map((d, i) => (
          <div key={i} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 text-center text-xs">
        {cells.map((day, i) => {
          if (!day) return <div key={i} className="py-1.5" />;
          const key = new Date(year, month, day).toLocaleDateString('en-CA');
          const has = eventDays.has(day);
          const selected = selectedDay === key;
          return (
            <button
              key={i}
              onClick={() => has && onSelectDay(key)}
              disabled={!has}
              className={`relative mx-auto flex h-7 w-7 items-center justify-center rounded-full ${
                selected ? 'text-white' : has ? 'text-fg hover:bg-surface-2' : 'text-fg-muted'
              }`}
              style={selected ? { background: accent || '#8482e0' } : undefined}
            >
              {day}
              {has && !selected && (
                <span
                  className="absolute bottom-0.5 h-1 w-1 rounded-full"
                  style={{ background: accent || '#8482e0' }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
