import { notFound } from 'next/navigation';
import { getEventBySlug, formatInTimezone } from '@/lib/api';
import { RegisterButton } from '@/components/register-button';

export const dynamic = 'force-dynamic';

// Minimal, iframe-embeddable registration card (spec §1.9 embed).
export default async function EmbedPage({ params }: { params: { slug: string } }) {
  const event = await getEventBySlug(params.slug);
  if (!event) notFound();
  return (
    <main className="mx-auto max-w-md p-4">
      <div className="card p-5">
        <div className="text-xs font-medium uppercase tracking-wide text-brand-400">
          {formatInTimezone(event.startAt, event.timezone)}
        </div>
        <h1 className="mt-1 text-xl font-bold">{event.title}</h1>
        {typeof event.goingCount === 'number' && event.goingCount > 0 && (
          <div className="mt-1 text-sm text-fg-muted">{event.goingCount} going</div>
        )}
        <RegisterButton eventId={event.id} tokenGated={!!event.tokenGate} />
      </div>
    </main>
  );
}
