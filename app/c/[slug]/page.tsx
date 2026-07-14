import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCalendar } from '@/lib/api';
import { CalendarHubBody } from '@/components/calendar-hub-body';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const hub = await getCalendar(params.slug);
  if (!hub) return { title: 'Calendar not found' };
  return { title: hub.calendar.name, description: hub.calendar.description ?? undefined };
}

export default async function CalendarPage({ params }: { params: { slug: string } }) {
  const hub = await getCalendar(params.slug);
  if (!hub) notFound();
  const { calendar, events } = hub;
  const accent = calendar.theme?.accent;

  return (
    <>
      {/* Soft themed banner strip (custom banner if set, else a tint gradient). */}
      {calendar.bannerUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={calendar.bannerUrl} alt="" className="h-44 w-full object-cover" />
      ) : (
        <div
          className="h-32 w-full"
          style={{
            background: accent
              ? `linear-gradient(180deg, ${accent}22, transparent)`
              : 'linear-gradient(180deg, rgba(132,130,224,0.15), transparent)',
          }}
        />
      )}
      <main className="mx-auto -mt-10 max-w-4xl px-6 pb-16">
        <CalendarHubBody calendar={calendar} events={events} />
      </main>
    </>
  );
}
