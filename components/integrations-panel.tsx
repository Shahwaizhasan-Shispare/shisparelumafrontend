'use client';

import { useEffect, useState } from 'react';
import { apiFetch, type ApiError } from '@/lib/auth-client';

interface Contact {
  name: string;
  email: string;
}

export function IntegrationsPanel({ eventId }: { eventId: string }) {
  const [connected, setConnected] = useState<string[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [msg, setMsg] = useState('');

  async function loadStatus() {
    try {
      const rows = await apiFetch<{ provider: string }[]>('/integrations');
      setConnected(rows.map((r) => r.provider));
      return rows.map((r) => r.provider);
    } catch {
      return [];
    }
  }

  const importGoogle = async (silent = false) => {
    if (!silent) setMsg('');
    try {
      const list = await apiFetch<Contact[]>('/integrations/google/contacts');
      setContacts(list);
      if (list.length === 0) {
        setMsg(
          connected.includes('google')
            ? 'Google connected, but no saved contacts found in your account.'
            : 'Connect Google first.',
        );
      }
    } catch (e) {
      setMsg((e as ApiError).message);
    }
  };

  useEffect(() => {
    void loadStatus().then((provs) => {
      // If we just returned from a Google connect, auto-import contacts here.
      const params = new URLSearchParams(window.location.search);
      if (params.get('connected') === 'google' && provs.includes('google')) {
        void importGoogle(true);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function connect(provider: string) {
    if (provider === 'google') {
      // Real Google OAuth: return to THIS page after consent, then auto-import.
      const next = window.location.pathname;
      const { url } = await apiFetch<{ url: string }>(
        `/integrations/google/connect/start?next=${encodeURIComponent(next)}`,
      );
      window.location.href = url;
      return;
    }
    await apiFetch(`/integrations/${provider}/connect`, { method: 'POST' });
    await loadStatus();
  }

  async function inviteAll() {
    try {
      const res = await apiFetch<{ invited: number }>(
        `/events/${eventId}/registrations/invite/bulk`,
        { method: 'POST', body: { emails: contacts.map((c) => c.email) } },
      );
      setMsg(`Invited ${res.invited} contact(s).`);
      setContacts([]);
    } catch (e) {
      setMsg((e as ApiError).message);
    }
  }

  const has = (p: string) => connected.includes(p);

  return (
    <section className="card mt-6 p-4">
      <h2 className="text-lg font-semibold">Integrations</h2>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <button onClick={() => connect('zoom')} className="btn-outline text-sm">
          {has('zoom') ? 'Zoom connected ✓' : 'Connect Zoom'}
        </button>
        <button onClick={() => connect('google')} className="btn-outline text-sm">
          {has('google') ? 'Google connected ✓' : 'Connect Google'}
        </button>
        <button onClick={() => importGoogle()} className="btn-solid text-sm">
          Import Google contacts
        </button>
      </div>

      {contacts.length > 0 && (
        <div className="mt-4 text-sm">
          <p className="text-fg-subtle">{contacts.length} contacts found:</p>
          <ul className="mt-1 text-fg-muted">
            {contacts.map((c) => (
              <li key={c.email}>
                {c.name} · {c.email}
              </li>
            ))}
          </ul>
          <button onClick={inviteAll} className="btn-solid mt-2 text-sm">
            Invite all
          </button>
        </div>
      )}
      {msg && <p className="mt-3 text-sm font-medium text-fg">{msg}</p>}
    </section>
  );
}
