'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

/** Uses the browser's geolocation to filter discovery by distance. */
export function NearbyButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  function useMyLocation() {
    if (!navigator.geolocation) return;
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        router.push(`/discover?lat=${latitude}&lng=${longitude}&radius=50`);
      },
      () => setBusy(false),
      { timeout: 8000 },
    );
  }

  return (
    <button type="button" onClick={useMyLocation} disabled={busy} className="btn-outline">
      {busy ? 'Locating…' : '📍 Nearby'}
    </button>
  );
}
