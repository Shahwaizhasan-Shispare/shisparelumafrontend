'use client';

import { useEffect, useRef, useState } from 'react';
import { apiFetch, type ApiError } from '@/lib/auth-client';

interface Stats {
  going: number;
  checkedIn: number;
  total: number;
}

export function CheckinPanel({ eventId }: { eventId: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [scanning, setScanning] = useState(false);
  const [msg, setMsg] = useState('');
  const [manualToken, setManualToken] = useState('');
  const scannerRef = useRef<{ stop: () => Promise<void> } | null>(null);

  async function loadStats() {
    try {
      setStats(await apiFetch<Stats>(`/events/${eventId}/checkin/stats`));
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    void loadStats();
    const t = setInterval(loadStats, 5000); // live counter
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  async function submitToken(token: string) {
    if (!token) return;
    try {
      const r = await apiFetch<{ guest?: { name: string | null; email: string } }>(
        `/events/${eventId}/checkin`,
        { method: 'POST', body: { qrToken: token } },
      );
      setMsg(`✓ Checked in ${r.guest?.name ?? r.guest?.email ?? ''}`);
      void loadStats();
    } catch (e) {
      setMsg(`✗ ${(e as ApiError).message}`);
    }
  }

  async function toggleScan() {
    if (scanning) {
      await scannerRef.current?.stop().catch(() => undefined);
      scannerRef.current = null;
      setScanning(false);
      return;
    }
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;
      setScanning(true);
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: 220 },
        (decoded: string) => void submitToken(decoded),
        () => undefined,
      );
    } catch (e) {
      setMsg(`Camera error: ${(e as Error).message}`);
      setScanning(false);
    }
  }

  return (
    <section className="card mt-6 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Check-in</h2>
        {stats && (
          <div className="text-sm text-fg-subtle">
            <b className="text-brand-400">{stats.checkedIn}</b> / {stats.total} checked in
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={toggleScan} className="btn-solid text-sm">
          {scanning ? 'Stop scanner' : 'Scan QR'}
        </button>
        <input
          value={manualToken}
          onChange={(e) => setManualToken(e.target.value)}
          placeholder="or paste ticket token"
          className="input flex-1"
        />
        <button onClick={() => submitToken(manualToken)} className="btn-outline text-sm">
          Check in
        </button>
      </div>
      <div id="qr-reader" className={scanning ? 'mt-4' : 'hidden'} />
      {msg && <p className="mt-3 text-sm font-medium text-fg">{msg}</p>}
    </section>
  );
}
