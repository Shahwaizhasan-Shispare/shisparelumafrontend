import Link from 'next/link';
import { listPublicEvents, listFeaturedEvents, formatInTimezone } from '@/lib/api';
import { NearbyButton } from '@/components/nearby-button';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Discover events',
  description: 'Browse upcoming public events.',
};

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: { q?: string; lat?: string; lng?: string; radius?: string };
}) {
  const q = searchParams.q ?? '';
  const near =
    searchParams.lat && searchParams.lng
      ? { lat: searchParams.lat, lng: searchParams.lng, radius: searchParams.radius }
      : undefined;
  const [events, featured] = await Promise.all([
    listPublicEvents(50, q, near),
    q || near ? Promise.resolve([]) : listFeaturedEvents(),
  ]);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Discover</h1>
          <p className="mt-1 text-fg-muted">Upcoming public events.</p>
        </div>
        <form action="/discover" method="get" className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Search events…" className="input sm:w-72" />
          <button type="submit" className="btn">
            Search
          </button>
          <NearbyButton />
        </form>
      </div>

      {featured.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-400">★ Featured</h2>
          <ul className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((e) => (
              <li key={e.id}>
                <Link href={`/${e.slug}`} className="card group block overflow-hidden ring-1 ring-brand/40 transition hover:border-brand/60">
                  <div className="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden bg-brand-grad">
                    {e.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={e.coverUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-5xl font-bold text-white/25">{e.title[0]?.toUpperCase()}</span>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="text-xs font-medium uppercase tracking-wide text-brand-400">
                      {formatInTimezone(e.startAt, e.timezone)}
                    </div>
                    <div className="mt-1 font-semibold">{e.title}</div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {events.length === 0 ? (
        <div className="card mt-10 p-12 text-center text-fg-muted">
          {q ? `No events match “${q}”.` : 'No upcoming public events yet.'}
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/${e.slug}`} className="card group block overflow-hidden transition hover:border-brand/40">
                <div className="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden bg-brand-grad">
                  {e.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.coverUrl} alt="" className="h-full w-full object-cover transition group-hover:scale-105" />
                  ) : (
                    <span className="text-5xl font-bold text-white/25">{e.title[0]?.toUpperCase()}</span>
                  )}
                </div>
                <div className="p-4">
                  <div className="text-xs font-medium uppercase tracking-wide text-brand-400">
                    {formatInTimezone(e.startAt, e.timezone)}
                  </div>
                  <div className="mt-1 line-clamp-2 font-semibold">{e.title}</div>
                  <div className="mt-2 text-sm text-fg-muted">
                    {e.locationType} · {e.host.name ?? 'a host'}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
