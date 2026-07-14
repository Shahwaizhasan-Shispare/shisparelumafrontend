'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from './auth-provider';
import { AccountMenu } from './account-menu';

export function Header() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();

  // Hide chrome on embeddable / standalone routes.
  if (pathname?.startsWith('/embed')) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-grad text-sm text-white shadow-glow">
            S
          </span>
          <span>Shispare<span className="bg-brand-grad bg-clip-text text-transparent">Luma</span></span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/discover" className="btn-ghost">
            Discover
          </Link>
          {loading ? null : user ? (
            <>
              <Link href="/home" className="btn-ghost">
                My Events
              </Link>
              <Link href="/calendars" className="btn-ghost hidden sm:inline-flex">
                Calendars
              </Link>
              <Link href="/events/new" className="btn ml-1">
                Create event
              </Link>
              <AccountMenu user={user} onLogout={logout} />
            </>
          ) : (
            <Link href="/login" className="btn ml-1">
              Log in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
