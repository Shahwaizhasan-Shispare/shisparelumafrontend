'use client';

import { useState } from 'react';
import { useAuth } from './auth-provider';

/** "Invite friends" — copies the event link with the viewer's referral tag. */
export function ShareInvite({ slug }: { slug: string }) {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  async function copy() {
    const base = `${window.location.origin}/${slug}`;
    const url = user ? `${base}?ref=${user.id}` : base;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <button type="button" onClick={copy} className="btn-outline w-full">
      {copied ? 'Link copied ✓' : 'Invite friends'}
    </button>
  );
}
