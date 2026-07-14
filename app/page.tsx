import Link from 'next/link';

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-5xl px-6">
      <section className="flex min-h-[78vh] flex-col items-center justify-center text-center">
        <span className="pill mb-6">✨ Delightful events, start to finish</span>
        <h1 className="max-w-3xl text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
          Host events people{' '}
          <span className="bg-brand-grad bg-clip-text text-transparent">actually</span> show up to
        </h1>
        <p className="mt-6 max-w-xl text-lg text-fg-muted">
          Create a beautiful event page, invite guests, sell tickets, and check people in — all in
          one place.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href="/login" className="btn px-7 py-3 text-base">
            Get started
          </Link>
          <Link href="/discover" className="btn-outline px-7 py-3 text-base">
            Explore events
          </Link>
        </div>

        <div className="mt-20 grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { t: 'Beautiful pages', d: 'A polished event page in seconds — cover, schedule, and RSVP.' },
            { t: 'Tickets & payments', d: 'Free or paid tiers, discount codes, cards and crypto.' },
            { t: 'Check-in & insights', d: 'QR check-in, live counts, reminders, and guest tools.' },
          ].map((f) => (
            <div key={f.t} className="card p-6 text-left">
              <div className="mb-3 grid h-9 w-9 place-items-center rounded-lg bg-brand-grad text-white shadow-glow">
                ◆
              </div>
              <h3 className="font-semibold">{f.t}</h3>
              <p className="mt-1 text-sm text-fg-muted">{f.d}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
