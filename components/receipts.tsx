'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/auth-client';

interface Receipt {
  id: string;
  eventTitle: string;
  amountCents: number;
  currency: string;
  status: string;
  createdAt: string;
}

export function Receipts() {
  const [rows, setRows] = useState<Receipt[]>([]);

  useEffect(() => {
    apiFetch<Receipt[]>('/payments/mine')
      .then(setRows)
      .catch(() => setRows([]));
  }, []);

  return (
    <section className="card mt-6 p-4">
      <h2 className="text-lg font-semibold">Receipts</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-fg-subtle">No purchases yet.</p>
      ) : (
        <ul className="mt-2 space-y-1 text-sm">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between text-fg-muted">
              <span>
                {r.eventTitle} · {new Date(r.createdAt).toLocaleDateString()}
              </span>
              <span>
                ${(r.amountCents / 100).toFixed(2)} {r.currency} · {r.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
