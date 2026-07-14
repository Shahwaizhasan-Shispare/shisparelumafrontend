'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { CurrentUser } from './auth-provider';

interface Props {
  user: CurrentUser;
  onLogout: () => Promise<void>;
}

/** Avatar button that opens an account dropdown — Profile / Settings / Saved / Log out. */
export function AccountMenu({ user, onLogout }: Props) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [open]);

  const initial = (user.name ?? user.email)[0]?.toUpperCase() ?? '?';

  return (
    <div ref={rootRef} className="relative ml-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={user.email}
        className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-surface-2 text-xs font-semibold uppercase text-fg transition hover:bg-surface-2"
      >
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          initial
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-surface py-1.5 shadow-card"
        >
          <div className="px-3.5 py-2">
            <div className="truncate text-sm font-medium text-fg">{user.name ?? 'Account'}</div>
            <div className="truncate text-xs text-fg-subtle">{user.email}</div>
          </div>
          <div className="my-1 border-t border-line" />

          <Link href={`/u/${user.id}`} onClick={() => setOpen(false)} className="block px-3.5 py-2 text-sm text-fg hover:bg-surface">
            Profile
          </Link>
          <Link href="/settings" onClick={() => setOpen(false)} className="block px-3.5 py-2 text-sm text-fg hover:bg-surface">
            Settings
          </Link>
          <Link href="/saved" onClick={() => setOpen(false)} className="block px-3.5 py-2 text-sm text-fg hover:bg-surface">
            Saved Events
          </Link>

          <div className="my-1 border-t border-line" />
          <button
            type="button"
            onClick={async () => {
              setOpen(false);
              await onLogout();
              router.push('/');
            }}
            className="block w-full px-3.5 py-2 text-left text-sm text-red-600 hover:bg-surface"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
