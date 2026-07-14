'use client';

import { useState } from 'react';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';

const PUBLISHABLE = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
let stripePromise: Promise<Stripe | null> | null = null;
function getStripe() {
  if (!stripePromise && PUBLISHABLE) stripePromise = loadStripe(PUBLISHABLE);
  return stripePromise;
}

function PayForm({ onDone }: { onDone: (ok: boolean) => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function pay() {
    if (!stripe || !elements) return;
    setBusy(true);
    const { error } = await stripe.confirmPayment({ elements, redirect: 'if_required' });
    if (error) {
      setErr(error.message ?? 'Payment failed');
      setBusy(false);
    } else {
      onDone(true); // webhook finalizes server-side
    }
  }

  return (
    <div className="mt-4 space-y-3">
      <PaymentElement />
      <button
        type="button"
        onClick={pay}
        disabled={busy}
        className="w-full rounded-xl bg-brand px-6 py-3 font-semibold text-brand-fg disabled:opacity-50"
      >
        {busy ? 'Processing…' : 'Pay'}
      </button>
      {err && <p className="text-sm text-red-500">{err}</p>}
    </div>
  );
}

/** Renders Stripe Elements when a publishable key + clientSecret exist. */
export function StripeCheckout({ clientSecret, onDone }: { clientSecret: string; onDone: (ok: boolean) => void }) {
  const promise = getStripe();
  if (!promise) {
    return <p className="mt-3 text-sm text-fg-subtle">Set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY to enable card payments.</p>;
  }
  return (
    <Elements stripe={promise} options={{ clientSecret }}>
      <PayForm onDone={onDone} />
    </Elements>
  );
}
