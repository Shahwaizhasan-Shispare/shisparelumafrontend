import { ImageResponse } from 'next/og';
import { getEventBySlug, formatInTimezone } from '@/lib/api';

// Edge runtime bundles the default font as an asset (avoids a Windows-only
// font-path bug in @vercel/og under the Node runtime).
export const runtime = 'edge';
export const alt = 'Event';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Dynamically generated social share image (spec §1.3 auto-preview).
export default async function OgImage({ params }: { params: { slug: string } }) {
  const event = await getEventBySlug(params.slug);
  const title = event?.title ?? 'Event not found';
  const when = event ? formatInTimezone(event.startAt, event.timezone) : '';

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 30, opacity: 0.85 }}>{when}</div>
        <div style={{ fontSize: 68, fontWeight: 700, marginTop: 20, lineHeight: 1.1 }}>{title}</div>
        {event?.host?.name && (
          <div style={{ fontSize: 32, marginTop: 30, opacity: 0.9 }}>
            Hosted by {event.host.name}
          </div>
        )}
      </div>
    ),
    size,
  );
}
