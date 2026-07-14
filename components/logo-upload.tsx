'use client';

import { useRef, useState } from 'react';
import { resizeImageFile } from '@/lib/image-resize';

interface Props {
  value: string;
  onChange: (url: string) => void;
  size?: number;
}

/** Circular logo/avatar picker that overlaps a CoverUpload — small upload badge, no border chrome. */
export function LogoUpload({ value, onChange, size = 64 }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await resizeImageFile(file, 400, 400, 0.85);
      onChange(dataUrl);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div className="h-full w-full overflow-hidden rounded-full border-4 border-canvas bg-surface-2">
        {value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        title="Upload logo"
        className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-brand text-white shadow-glow disabled:opacity-50"
      >
        ↑
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
