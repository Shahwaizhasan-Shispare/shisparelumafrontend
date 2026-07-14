'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, type ApiError } from '@/lib/auth-client';
import { THEME_SWATCHES } from '@/lib/theme-swatches';
import { BrandingUpload } from '@/components/branding-upload';

export default function NewCalendarPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [accent, setAccent] = useState('');
  const [slug, setSlug] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      const cal = await apiFetch<{ slug: string }>('/calendars', {
        method: 'POST',
        body: {
          name: String(f.get('name')),
          description: String(f.get('description') || ''),
          logoUrl: logoUrl.trim() || undefined,
          bannerUrl: bannerUrl.trim() || undefined,
          theme: accent ? { accent } : undefined,
          slug: slug.trim() || undefined,
          submissionMode: f.get('submissionMode') === 'on',
        },
      });
      router.push(`/c/${cal.slug}`);
    } catch (err) {
      setError((err as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <h1 className="text-2xl font-bold">Create a calendar</h1>
      <p className="mt-1 text-sm text-fg-subtle">A branded hub that groups your events.</p>

      <form onSubmit={submit} className="mt-6 space-y-6">
        <BrandingUpload coverUrl={bannerUrl} onCoverChange={setBannerUrl} logoUrl={logoUrl} onLogoChange={setLogoUrl} />

        <div className="card space-y-4 p-4">
          <div>
            <label className="label">Calendar name</label>
            <input name="name" required placeholder="Karachi Tech Meetups" className="input" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea name="description" rows={2} placeholder="Add a short description" className="input" />
          </div>
        </div>

        <div className="card p-4">
          <h2 className="font-semibold">Customization</h2>

          <div className="mt-3">
            <label className="label">Tint color</label>
            <div className="flex flex-wrap gap-2">
              {THEME_SWATCHES.map((c) => (
                <button
                  key={c || 'none'}
                  type="button"
                  onClick={() => setAccent(c)}
                  title={c || 'Default'}
                  className={`h-8 w-8 rounded-full border-2 ${accent === c ? 'border-white' : 'border-transparent'}`}
                  style={{ background: c || 'linear-gradient(135deg,#8482e0,#c98fb0)' }}
                />
              ))}
            </div>
          </div>

          <div className="mt-4">
            <label className="label">Public URL</label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-fg-subtle">lu.ma/</span>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                placeholder="auto-generated from name"
                className="input flex-1"
              />
            </div>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-fg-muted">
          <input type="checkbox" name="submissionMode" />
          Require approval for submitted events
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn w-full py-3">
          {busy ? 'Creating…' : 'Create calendar'}
        </button>
      </form>
    </main>
  );
}
