'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch, type ApiError } from '@/lib/auth-client';

interface Session {
  id: string;
  device: string | null;
  createdAt: string;
}

export function SecuritySettings() {
  const [twoFA, setTwoFA] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [passkeys, setPasskeys] = useState<{ id: string }[]>([]);
  const [setup, setSetup] = useState<{ secret: string; otpauth: string } | null>(null);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const [me, sess, pk] = await Promise.all([
      apiFetch<{ twoFactorEnabled: boolean }>('/users/me'),
      apiFetch<Session[]>('/auth/sessions').catch(() => []),
      apiFetch<{ id: string }[]>('/auth/security/passkeys').catch(() => []),
    ]);
    setTwoFA(me.twoFactorEnabled);
    setSessions(sess);
    setPasskeys(pk);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function startSetup() {
    setMsg('');
    setSetup(await apiFetch('/auth/security/2fa/setup', { method: 'POST' }));
  }
  async function enable() {
    try {
      await apiFetch('/auth/security/2fa/enable', { method: 'POST', body: { code } });
      setSetup(null);
      setCode('');
      await load();
    } catch (e) {
      setMsg((e as ApiError).message);
    }
  }
  async function disable() {
    try {
      await apiFetch('/auth/security/2fa/disable', { method: 'POST', body: { code } });
      setCode('');
      await load();
    } catch (e) {
      setMsg((e as ApiError).message);
    }
  }
  async function addPasskey() {
    setMsg('');
    try {
      const { startRegistration } = await import('@simplewebauthn/browser');
      const options = await apiFetch('/auth/security/passkey/register/options', { method: 'POST' });
      const response = await startRegistration(options as never);
      await apiFetch('/auth/security/passkey/register/verify', { method: 'POST', body: { response } });
      await load();
      setMsg('Passkey added ✓');
    } catch (e) {
      setMsg((e as ApiError).message ?? 'Could not add passkey');
    }
  }
  async function revoke(id: string) {
    await apiFetch(`/auth/sessions/${id}`, { method: 'DELETE' });
    await load();
  }

  return (
    <section className="card mt-6 p-4">
      <h2 className="text-lg font-semibold">Security</h2>

      {/* 2FA */}
      <div className="mt-3 text-sm">
        <div className="flex items-center justify-between">
          <span>Two-factor authentication (TOTP)</span>
          <span className={twoFA ? 'text-green-600' : 'text-fg-subtle'}>{twoFA ? 'On' : 'Off'}</span>
        </div>
        {!twoFA && !setup && (
          <button onClick={startSetup} className="btn mt-2">
            Enable 2FA
          </button>
        )}
        {setup && (
          <div className="mt-2 space-y-2">
            <p className="text-fg-muted">
              Add this secret to your authenticator app: <b className="break-all">{setup.secret}</b>
            </p>
            <div className="flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="6-digit code" className="input" />
              <button onClick={enable} className="btn">
                Confirm
              </button>
            </div>
          </div>
        )}
        {twoFA && (
          <div className="mt-2 flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code to disable" className="input" />
            <button onClick={disable} className="btn-outline">
              Disable
            </button>
          </div>
        )}
      </div>

      {/* Passkeys */}
      <div className="mt-6 text-sm">
        <div className="flex items-center justify-between">
          <span>Passkeys ({passkeys.length})</span>
          <button onClick={addPasskey} className="btn">
            Add a passkey
          </button>
        </div>
      </div>

      {/* Active devices */}
      <div className="mt-6 text-sm">
        <div className="mb-1 font-medium">Active devices</div>
        <ul className="space-y-1">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between text-fg-muted">
              <span className="truncate">{s.device ?? 'Unknown device'}</span>
              <button onClick={() => revoke(s.id)} className="text-red-600">
                revoke
              </button>
            </li>
          ))}
          {sessions.length === 0 && <li className="text-fg-subtle">No active sessions.</li>}
        </ul>
      </div>

      {msg && <p className="mt-3 text-sm">{msg}</p>}
    </section>
  );
}
