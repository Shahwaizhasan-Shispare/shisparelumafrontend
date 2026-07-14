'use client';

/**
 * Live map preview for an address. Uses the Google Maps embed (no API key needed).
 * Shown on the create/edit forms as you type, and on the public event page.
 */
export function LocationMap({ address, className = '' }: { address: string; className?: string }) {
  const q = address.trim();
  if (!q) return null;
  const src = `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
  return (
    <div className={`overflow-hidden rounded-xl border border-line ${className}`}>
      <iframe
        title="Location map"
        src={src}
        className="h-48 w-full"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}
