const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface EventHost {
  id: string;
  name: string | null;
  avatarUrl: string | null;
}

export interface EventQuestion {
  id: string;
  label: string;
  type: string;
  required: boolean;
  options: string[] | null;
}

export interface PublicEvent {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  startAt: string;
  endAt: string;
  timezone: string;
  locationType: 'physical' | 'online' | 'hybrid';
  address: Record<string, unknown> | null;
  onlineUrl?: string | null;
  externalUrl?: string | null;
  visibility: string;
  tokenGate?: Record<string, unknown> | null;
  theme?: { accent?: string } | null;
  tags?: string[];
  agenda?: { time?: string; title?: string; speaker?: string }[] | null;
  metaPixelId?: string | null;
  gaId?: string | null;
  taxRatePct?: number | null;
  host: EventHost;
  questions?: EventQuestion[];
  goingCount?: number;
  goingAvatars?: { id: string; name: string | null; avatarUrl: string | null }[];
  recap?: { body?: string; photos?: string[] } | null;
}

export const API_BASE = API_URL;

/** Fetch a public event by slug. Returns null on 404. */
export async function getEventBySlug(slug: string): Promise<PublicEvent | null> {
  const res = await fetch(`${API_URL}/events/${encodeURIComponent(slug)}`, {
    next: { revalidate: 60 },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to load event (${res.status})`);
  return res.json();
}

/** Fetch upcoming public events, optionally filtered by keyword, tag, or nearby coords. */
export async function listPublicEvents(
  limit = 50,
  q?: string,
  near?: { lat: string; lng: string; radius?: string },
): Promise<PublicEvent[]> {
  const qs = new URLSearchParams({ limit: String(limit) });
  if (q) qs.set('q', q);
  if (near) {
    qs.set('lat', near.lat);
    qs.set('lng', near.lng);
    if (near.radius) qs.set('radius', near.radius);
  }
  const res = await fetch(`${API_URL}/events?${qs.toString()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to load events (${res.status})`);
  return res.json();
}

/** Featured (curated) upcoming public events. */
export async function listFeaturedEvents(): Promise<PublicEvent[]> {
  const res = await fetch(`${API_URL}/events/featured`, { cache: 'no-store' });
  if (!res.ok) return [];
  return res.json();
}

export interface CalendarHub {
  calendar: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    bannerUrl: string | null;
    logoUrl: string | null;
    theme?: { accent?: string } | null;
    _count?: { subscriptions: number };
  };
  events: PublicEvent[];
}

/** Fetch a public calendar hub (details + approved events). Null on 404. */
export async function getCalendar(slug: string): Promise<CalendarHub | null> {
  const res = await fetch(`${API_URL}/calendars/${encodeURIComponent(slug)}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to load calendar (${res.status})`);
  return res.json();
}

export interface PublicProfile {
  id: string;
  name: string | null;
  avatarUrl: string | null;
  bio: string | null;
  createdAt: string;
  hostedEvents: {
    id: string;
    slug: string;
    title: string;
    coverUrl: string | null;
    startAt: string;
    endAt: string;
    timezone: string;
  }[];
}

/** Fetch a host's public profile (name/bio/avatar + their upcoming public events). Null on 404. */
export async function getPublicProfile(id: string): Promise<PublicProfile | null> {
  const res = await fetch(`${API_URL}/users/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to load profile (${res.status})`);
  return res.json();
}

/** Format a UTC timestamp in the event's own timezone. */
export function formatInTimezone(iso: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: timezone,
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toUTCString();
  }
}
