import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getEventBySlug, formatInTimezone } from '@/lib/api';
import { RegisterButton } from '@/components/register-button';
import { SaveButton } from '@/components/save-button';
import { LocationMap } from '@/components/location-map';
import { ShareInvite } from '@/components/share-invite';
import { EventChat } from '@/components/event-chat';
import { ContactHost } from '@/components/contact-host';
import { RichText } from '@/components/rich-text';
import { AddToCalendar } from '@/components/add-to-calendar';

interface Props {
  params: { slug: string };
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

// SEO + social share preview (spec §1.5, §2.2).
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEventBySlug(params.slug);
  if (!event) return { title: 'Event not found' };
  const description = event.description?.slice(0, 200) ?? 'Join this event on ShispareLuma.';
  const url = `${SITE_URL}/${event.slug}`;
  return {
    title: event.title,
    description,
    openGraph: {
      title: event.title,
      description,
      url,
      type: 'website',
      images: event.coverUrl ? [{ url: event.coverUrl }] : undefined,
    },
    twitter: { card: 'summary_large_image', title: event.title, description },
    alternates: { canonical: url },
  };
}

export default async function EventPage({ params }: Props) {
  const event = await getEventBySlug(params.slug);
  if (!event) notFound();

  const location =
    event.locationType === 'online'
      ? 'Online event'
      : (event.address?.text as string | undefined) ?? 'Location shared after registration';

  const ended = new Date(event.endAt).getTime() < Date.now();
  const recap = event.recap;
  const hasRecap = ended && !!(recap?.body || (recap?.photos && recap.photos.length > 0));

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.4fr_1fr]">
        {/* Left: cover + details */}
        <div>
          <div className="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-3xl bg-brand-grad shadow-glow">
            {event.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={event.coverUrl} alt={event.title} className="h-full w-full object-cover" />
            ) : (
              <span className="text-7xl font-bold text-white/25">{event.title[0]?.toUpperCase()}</span>
            )}
          </div>
          <span
            className="pill mt-6"
            style={event.theme?.accent ? { background: event.theme.accent, color: '#fff', borderColor: 'transparent' } : undefined}
          >
            {event.locationType}
          </span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight">{event.title}</h1>

          {hasRecap && (
            <div className="mt-6 rounded-2xl border border-brand/30 bg-brand/5 p-5">
              <h2 className="text-lg font-semibold text-brand-400">Event recap</h2>
              {recap?.body && (
                <RichText text={recap.body} className="mt-3 space-y-2 leading-relaxed text-fg-muted" />
              )}
              {recap?.photos && recap.photos.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {recap.photos.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={src} alt="" className="aspect-square w-full rounded-xl object-cover" />
                  ))}
                </div>
              )}
            </div>
          )}

          {event.description && (
            <RichText text={event.description} className="mt-6 space-y-2 leading-relaxed text-fg-muted" />
          )}
          {Array.isArray(event.agenda) && event.agenda.length > 0 && (
            <div className="mt-8">
              <h2 className="text-lg font-semibold">Agenda</h2>
              <ul className="mt-3 space-y-2">
                {event.agenda.map((a, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="w-20 shrink-0 text-brand-400">{a.time}</span>
                    <span>
                      <b>{a.title}</b>
                      {a.speaker ? <span className="text-fg-muted"> · {a.speaker}</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {event.locationType !== 'online' && (event.address?.text as string | undefined) && (
            <div className="mt-6">
              <div className="label">Location</div>
              <LocationMap address={event.address!.text as string} />
            </div>
          )}
        </div>

        {/* Right: sticky registration card */}
        <aside className="md:sticky md:top-24 md:self-start">
          <div className="card p-6">
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-lg">🗓</span>
                <div>
                  <div className="font-medium">{formatInTimezone(event.startAt, event.timezone)}</div>
                  <div className="text-fg-subtle">to {formatInTimezone(event.endAt, event.timezone)}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-lg">📍</span>
                <div className="font-medium">{location}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-grad text-sm font-semibold uppercase text-white">
                  {(event.host.name ?? 'H')[0]}
                </span>
                <div>
                  <div className="text-fg-subtle">Hosted by</div>
                  <div className="font-medium">{event.host.name ?? 'a host'}</div>
                </div>
              </div>
            </div>

            {typeof event.goingCount === 'number' && event.goingCount > 0 && (
              <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
                <div className="flex -space-x-2">
                  {(event.goingAvatars ?? []).slice(0, 5).map((a) => (
                    <span
                      key={a.id}
                      className="grid h-7 w-7 place-items-center rounded-full border border-canvas bg-brand-grad text-[11px] font-semibold uppercase text-white"
                    >
                      {(a.name ?? '?')[0]}
                    </span>
                  ))}
                </div>
                <span className="text-sm text-fg-muted">{event.goingCount} going</span>
              </div>
            )}

            <RegisterButton eventId={event.id} tokenGated={!!event.tokenGate} />
            <div className="mt-3 space-y-2">
              <AddToCalendar
                slug={event.slug}
                title={event.title}
                description={event.description}
                startAt={event.startAt}
                endAt={event.endAt}
                location={event.locationType === 'online' ? 'Online' : (event.address?.text as string | undefined)}
              />
              <ShareInvite slug={event.slug} />
              <div className="text-center">
                <SaveButton eventId={event.id} />
              </div>
              <ContactHost eventId={event.id} />
            </div>
          </div>
        </aside>
      </div>

      <EventChat eventId={event.id} />
    </main>
  );
}
