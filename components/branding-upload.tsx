'use client';

import { useRef, useState } from 'react';
import { resizeImageFile } from '@/lib/image-resize';

interface Props {
  coverUrl: string;
  onCoverChange: (url: string) => void;
  logoUrl: string;
  onLogoChange: (url: string) => void;
  coverHeightClass?: string;
  logoSize?: number;
}

/**
 * Cover banner with a circular logo hanging half off its bottom-left corner (Luma-style).
 * The logo is absolutely positioned against the cover itself, not the document flow — composing
 * two separately-margined components here previously made the logo collide with whatever
 * followed the cover (see git history); this keeps both upload targets inside one relative box.
 */
export function BrandingUpload({
  coverUrl,
  onCoverChange,
  logoUrl,
  onLogoChange,
  coverHeightClass = 'h-40',
  logoSize = 64,
}: Props) {
  const coverInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [urlField, setUrlField] = useState<'cover' | 'logo' | null>(null);
  const [urlValue, setUrlValue] = useState('');
  const [busyCover, setBusyCover] = useState(false);
  const [busyLogo, setBusyLogo] = useState(false);

  async function handleCoverFile(file: File | undefined) {
    if (!file) return;
    setBusyCover(true);
    try {
      onCoverChange(await resizeImageFile(file, 1600, 500, 0.85));
    } finally {
      setBusyCover(false);
    }
  }

  async function handleLogoFile(file: File | undefined) {
    if (!file) return;
    setBusyLogo(true);
    try {
      onLogoChange(await resizeImageFile(file, 400, 400, 0.85));
    } finally {
      setBusyLogo(false);
    }
  }

  function submitUrl() {
    const v = urlValue.trim();
    if (v) {
      if (urlField === 'cover') onCoverChange(v);
      else if (urlField === 'logo') onLogoChange(v);
    }
    setUrlValue('');
    setUrlField(null);
  }

  return (
    <div>
      <div className={`relative w-full overflow-hidden rounded-2xl bg-surface ${coverHeightClass}`}>
        {coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} alt="" className="h-full w-full object-cover" />
        )}
        <button
          type="button"
          onClick={() => coverInputRef.current?.click()}
          disabled={busyCover}
          className="absolute right-3 top-3 rounded-lg bg-black/50 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition hover:bg-black/70 disabled:opacity-50"
        >
          {busyCover ? 'Uploading…' : 'Change cover'}
        </button>
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleCoverFile(e.target.files?.[0])}
        />

        {/* Logo sits half-on, half-off the cover's bottom-left corner. */}
        <div className="absolute bottom-0 left-4 translate-y-1/2" style={{ width: logoSize, height: logoSize }}>
          <div className="h-full w-full overflow-hidden rounded-full border-4 border-canvas bg-surface-2">
            {logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            disabled={busyLogo}
            title="Upload logo"
            className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-brand text-white shadow-glow disabled:opacity-50"
          >
            ↑
          </button>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleLogoFile(e.target.files?.[0])}
          />
        </div>
      </div>

      {/* Spacer clears the overhanging logo before the paste-URL fallbacks. */}
      <div className="mt-10 flex gap-4 text-xs">
        <button type="button" onClick={() => setUrlField('cover')} className="link">
          paste cover URL
        </button>
        <button type="button" onClick={() => setUrlField('logo')} className="link">
          paste logo URL
        </button>
      </div>
      {urlField && (
        <div className="mt-2 flex gap-2">
          <input
            value={urlValue}
            onChange={(e) => setUrlValue(e.target.value)}
            placeholder="https://..."
            className="input flex-1"
          />
          <button type="button" onClick={submitUrl} className="btn-outline text-xs">
            Set
          </button>
        </div>
      )}
    </div>
  );
}
