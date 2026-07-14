'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, type ApiError } from '@/lib/auth-client';
import { useAuth } from '@/components/auth-provider';
import { SecuritySettings } from '@/components/security-settings';
import { Receipts } from '@/components/receipts';
import { LogoUpload } from '@/components/logo-upload';

export default function SettingsPage() {
  const { user, loading, refresh } = useAuth();
  const router = useRouter();
  const [connected, setConnected] = useState<string | null>(null);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setConnected(p.get('connected'));
    setOauthError(p.get('error'));
  }, []);
  const [optOut, setOptOut] = useState(false);
  const [integrations, setIntegrations] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  useEffect(() => {
    if (user) setAvatarUrl(user.avatarUrl ?? '');
  }, [user]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    Promise.all([
      apiFetch<{ emailOptOut: boolean }>('/notifications/preferences').then((p) => setOptOut(p.emailOptOut)),
      apiFetch<{ provider: string }[]>('/integrations').then((r) => setIntegrations(r.map((x) => x.provider))),
    ]).finally(() => setReady(true));
  }, [user, loading, router]);

  if (loading || !ready || !user) return <main className="p-10 text-fg-subtle">Loading…</main>;

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg('');
    const f = new FormData(e.currentTarget);
    try {
      await apiFetch('/users/me', {
        method: 'PATCH',
        body: {
          name: String(f.get('name') || ''),
          avatarUrl: avatarUrl.trim() || undefined,
          bio: String(f.get('bio') || ''),
          timezone: String(f.get('timezone') || 'UTC'),
        },
      });
      await refresh();
      setMsg('Profile saved.');
    } catch (err) {
      setMsg((err as ApiError).message);
    }
  }

  async function toggleOptOut() {
    const next = !optOut;
    setOptOut(next);
    await apiFetch('/notifications/preferences', { method: 'PATCH', body: { emailOptOut: next } });
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-10">
      <h1 className="text-2xl font-bold">Settings</h1>

      {connected && (
        <p className="mt-3 rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-600">
          ✓ {connected.charAt(0).toUpperCase() + connected.slice(1)} connected successfully.
        </p>
      )}
      {oauthError && (
        <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600">
          Could not connect {oauthError}. Please try again.
        </p>
      )}

      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Profile</h2>
        <form onSubmit={saveProfile} className="mt-3 space-y-3">
          <LogoUpload value={avatarUrl} onChange={setAvatarUrl} size={72} />
          <div>
            <label className="label">Name</label>
            <input name="name" defaultValue={user.name ?? ''} placeholder="Name" className="input" />
          </div>
          <div>
            <label className="label">Bio</label>
            <textarea name="bio" rows={2} defaultValue={user.bio ?? ''} placeholder="Bio" className="input" />
          </div>
          <div>
            <label className="label">Timezone</label>
            <input
              name="timezone"
              defaultValue={user.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone}
              placeholder="Timezone"
              className="input"
            />
          </div>
          <button type="submit" className="btn-solid text-sm">
            Save profile
          </button>
        </form>
        <p className="mt-3 text-sm text-fg-subtle">{user.email}</p>
        <Link href={`/u/${user.id}`} className="mt-1 inline-block text-sm link">
          View public profile
        </Link>
      </section>

      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Notifications</h2>
        <label className="mt-3 flex items-center gap-2 text-sm text-fg-muted">
          <input type="checkbox" checked={optOut} onChange={toggleOptOut} />
          Unsubscribe from all emails
        </label>
      </section>

      <section className="card mt-6 p-4">
        <h2 className="text-lg font-semibold">Connected apps</h2>
        <p className="mt-2 text-sm text-fg-subtle">
          {integrations.length ? integrations.join(', ') : 'None connected. Connect from an event’s Manage page.'}
        </p>
      </section>

      <SecuritySettings />
      <Receipts />

      {msg && <p className="mt-4 text-sm font-medium text-fg">{msg}</p>}
    </main>
  );
}
