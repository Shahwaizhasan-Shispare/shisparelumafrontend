'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch, type ApiError } from '@/lib/auth-client';
import { useAuth } from './auth-provider';
import { StripeCheckout } from './stripe-checkout';

interface TicketType {
  id: string;
  name: string;
  kind: 'free' | 'paid' | 'donation';
  priceCents: number;
  currency: string;
}

export function RegisterButton({ eventId, tokenGated }: { eventId: string; tokenGated?: boolean }) {
  const { user, loading } = useAuth();
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [discount, setDiscount] = useState('');
  const [wallet, setWallet] = useState('');
  const [guestCount, setGuestCount] = useState(1);
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<TicketType[]>(`/events/${eventId}/ticket-types`, { auth: false })
      .then(setTickets)
      .catch(() => setTickets([]));
  }, [eventId]);

  const paid = tickets.filter((t) => t.kind === 'paid');

  function referrer(): string | undefined {
    if (typeof window === 'undefined') return undefined;
    return new URLSearchParams(window.location.search).get('ref') ?? undefined;
  }

  async function freeRsvp() {
    setBusy(true);
    setMsg('');
    try {
      const r = await apiFetch<{ status: string }>(`/events/${eventId}/registrations`, {
        method: 'POST',
        body: { walletAddress: wallet || undefined, referredBy: referrer(), guestCount },
      });
      setMsg(r.status === 'going' ? "🎉 You're going!" : r.status === 'waitlist' ? 'Added to waitlist.' : `Status: ${r.status}`);
    } catch (e) {
      setMsg((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  async function buy(ticketTypeId: string) {
    setBusy(true);
    setMsg('');
    try {
      const co = await apiFetch<{ paymentId: string; amountCents: number; mock: boolean; clientSecret?: string }>(
        `/events/${eventId}/checkout`,
        { method: 'POST', body: { ticketTypeId, quantity: 1, discountCode: discount || undefined } },
      );
      if (co.mock) {
        await apiFetch(`/payments/${co.paymentId}/confirm`, { method: 'POST' });
        setMsg(`🎟️ Purchased! (mock, $${(co.amountCents / 100).toFixed(2)})`);
      } else if (co.clientSecret) {
        setClientSecret(co.clientSecret); // show Stripe Elements
      }
    } catch (e) {
      setMsg((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return null;
  if (!user) {
    return (
      <Link href="/login" className="mt-10 block w-full rounded-xl bg-brand px-6 py-3 text-center font-semibold text-brand-fg">
        Log in to register
      </Link>
    );
  }

  if (clientSecret) {
    return <StripeCheckout clientSecret={clientSecret} onDone={(ok) => setMsg(ok ? '🎟️ Payment submitted!' : 'Payment failed')} />;
  }

  return (
    <div className="mt-10 space-y-3">
      {tokenGated && (
        <input
          value={wallet}
          onChange={(e) => setWallet(e.target.value)}
          placeholder="Wallet address (token-gated event)"
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        />
      )}
      {paid.length > 0 ? (
        <>
          <input
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            placeholder="Discount code (optional)"
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {paid.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={busy}
              onClick={() => buy(t.id)}
              className="flex w-full items-center justify-between rounded-xl bg-brand px-6 py-3 font-semibold text-brand-fg disabled:opacity-50"
            >
              <span>Buy · {t.name}</span>
              <span>${(t.priceCents / 100).toFixed(2)}</span>
            </button>
          ))}
        </>
      ) : (
        <>
          <label className="flex items-center justify-between text-sm text-fg-muted">
            Number of guests (incl. you)
            <input
              type="number"
              min={1}
              max={20}
              value={guestCount}
              onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value)))}
              className="ml-3 w-20 rounded-lg border border-line bg-surface px-2 py-1 text-center"
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={freeRsvp}
            className="btn w-full py-3"
          >
            {busy ? 'Registering…' : `Register${guestCount > 1 ? ` ${guestCount} guests` : ''}`}
          </button>
        </>
      )}
      {msg && <p className="text-center text-sm font-medium">{msg}</p>}
    </div>
  );
}
