'use client';

import { useCallback, useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface Info {
  status: string;
  event: { title: string; slug: string; startAt: string; timezone: string };
}

export default function InvitePage({ params }: { params: { token: string } }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const respond = useCallback(
    async (action: 'accept' | 'decline') => {
      setBusy(true);
      setErr('');
      try {
        const res = await fetch(`${API}/invites/${params.token}/respond`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message ?? 'Failed');
        setResult(
          data.status === 'going'
            ? "🎉 You're going! See you there."
            : data.status === 'waitlist'
              ? "You're on the waitlist."
              : 'You declined this invite.',
        );
      } catch (e) {
        setErr((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [params.token],
  );

  useEffect(() => {
    fetch(`${API}/invites/${params.token}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.event) setInfo(d);
        else setErr(d.message ?? 'Invalid invite');
      })
      .catch(() => setErr('Invalid invite'));
    // Auto-respond if the email link carried ?a=accept|decline.
    const a = new URLSearchParams(window.location.search).get('a');
    if (a === 'accept' || a === 'decline') void respond(a);
  }, [params.token, respond]);

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-6">
      <div className="card p-7 text-center">
        {err ? (
          <p className="text-red-600">{err}</p>
        ) : !info ? (
          <p className="text-fg-muted">Loading invite…</p>
        ) : (
          <>
            <span className="pill mx-auto mb-4">You&apos;re invited</span>
            <h1 className="text-2xl font-bold tracking-tight">{info.event.title}</h1>
            <p className="mt-2 text-sm text-fg-muted">
              {new Date(info.event.startAt).toLocaleString()}
            </p>

            {result ? (
              <p className="mt-6 font-medium">{result}</p>
            ) : (
              <div className="mt-6 flex gap-3">
                <button onClick={() => respond('accept')} disabled={busy} className="btn flex-1 py-3">
                  Accept
                </button>
                <button onClick={() => respond('decline')} disabled={busy} className="btn-outline flex-1 py-3">
                  Decline
                </button>
              </div>
            )}
            <a href={`/${info.event.slug}`} className="mt-4 inline-block text-sm link">
              View event page →
            </a>
          </>
        )}
      </div>
    </main>
  );
}
