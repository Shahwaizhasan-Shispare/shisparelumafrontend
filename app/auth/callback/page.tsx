'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { setToken } from '@/lib/auth-client';
import { useAuth } from '@/components/auth-provider';

// OAuth success target: the API redirects here with #access_token=... in the fragment.
export default function OAuthCallbackPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [msg, setMsg] = useState('Signing you in…');

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    const token = new URLSearchParams(hash).get('access_token');
    if (!token) {
      setMsg('No token returned. Please try logging in again.');
      return;
    }
    setToken(token);
    void refresh().then(() => router.replace('/home'));
  }, [refresh, router]);

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-sm flex-col items-center justify-center px-6">
      <p className="text-fg-subtle">{msg}</p>
    </main>
  );
}
