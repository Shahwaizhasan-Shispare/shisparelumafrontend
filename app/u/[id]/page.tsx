import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublicProfile, formatInTimezone } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const profile = await getPublicProfile(params.id);
  if (!profile) return { title: 'Profile not found' };
  return { title: profile.name ?? 'Host profile', description: profile.bio ?? undefined };
}

export default async function ProfilePage({ params }: { params: { id: string } }) {
  const profile = await getPublicProfile(params.id);
  if (!profile) notFound();

  const joined = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
    new Date(profile.createdAt),
  );

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex items-center gap-4">
        <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-grad text-2xl font-semibold uppercase text-white">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            (profile.name ?? '?')[0]
          )}
        </span>
        <div>
          <h1 className="text-2xl font-bold">{profile.name ?? 'Host'}</h1>
          <p className="text-sm text-fg-subtle">Joined {joined}</p>
        </div>
      </div>

      {profile.bio && <p className="mt-6 max-w-xl text-fg-muted">{profile.bio}</p>}

      <h2 className="mt-10 text-lg font-semibold">Upcoming events</h2>
      {profile.hostedEvents.length === 0 ? (
        <p className="mt-4 text-fg-muted">No upcoming public events.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {profile.hostedEvents.map((e) => (
            <li key={e.id}>
              <Link
                href={`/${e.slug}`}
                className="block rounded-xl border border-neutral-200 p-4 hover:border-brand dark:border-neutral-800"
              >
                <div className="text-sm text-brand">{formatInTimezone(e.startAt, e.timezone)}</div>
                <div className="mt-1 font-semibold">{e.title}</div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
