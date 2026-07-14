'use client';

import { useEffect } from 'react';

/**
 * Registers the service worker (PWA installability + offline read cache).
 * Production only: in dev, Next.js serves unhashed chunk filenames, so the SW's cache-first
 * static-asset strategy would keep serving old JS after every rebuild — every code change would
 * silently fail to appear until the SW cache was manually cleared.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      // Also clean up a SW a developer may have picked up before this fix.
      navigator.serviceWorker?.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      return;
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);
  return null;
}
