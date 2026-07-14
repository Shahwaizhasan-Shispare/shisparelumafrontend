'use client';

import { useRef, useState } from 'react';
import { resizeImageFile } from '@/lib/image-resize';

interface Props {
  value: string;
  onChange: (url: string) => void;
  heightClass?: string;
}

/** Rectangular cover-image picker: click "Change cover" to upload, or paste an existing URL. */
export function CoverUpload({ value, onChange, heightClass = 'h-40' }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [showUrlField, setShowUrlField] = useState(false);
  const [urlValue, setUrlValue] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await resizeImageFile(file, 1600, 500, 0.85);
      onChange(dataUrl);
    } finally {
      setBusy(false);
    }
  }

  function submitUrl() {
    if (urlValue.trim()) onChange(urlValue.trim());
    setUrlValue('');
    setShowUrlField(false);
  }

  return (
    <div>
      <div className={`relative w-full overflow-hidden rounded-2xl bg-surface ${heightClass}`}>
        {value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        )}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="absolute right-3 top-3 rounded-lg bg-black/50 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition hover:bg-black/70 disabled:opacity-50"
        >
          {busy ? 'Uploading…' : 'Change cover'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
      {showUrlField ? (
        <div className="mt-2 flex gap-2">
          <input
            value={urlValue}
            onChange={(e) => setUrlValue(e.target.value)}
            placeholder="https://... image URL"
            className="input flex-1"
          />
          <button type="button" onClick={submitUrl} className="btn-outline text-xs">
            Set
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setShowUrlField(true)} className="mt-1 text-xs link">
          or paste an image URL
        </button>
      )}
    </div>
  );
}
