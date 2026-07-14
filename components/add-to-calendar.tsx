'use client';

import { useEffect, useRef, useState } from 'react';
import { API_BASE } from '@/lib/api';

interface Props {
  slug: string;
  title: string;
  description?: string | null;
  startAt: string;
  endAt: string;
  location?: string;
  /** Small inline trigger for use inside event cards (vs. the full-width button on the event page). */
  compact?: boolean;
}

/** Format a date as YYYYMMDDTHHMMSSZ (UTC) for calendar deep-links. */
function toCalUtc(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** "Add to Calendar" with Google / Outlook / Apple(.ics) — like Luma's calendar button. */
export function AddToCalendar({ slug, title, description, startAt, endAt, location, compact }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  const dates = `${toCalUtc(startAt)}/${toCalUtc(endAt)}`;
  const details = description ?? '';

  const googleUrl =
    'https://calendar.google.com/calendar/render?action=TEMPLATE' +
    `&text=${encodeURIComponent(title)}` +
    `&dates=${dates}` +
    `&details=${encodeURIComponent(details)}` +
    (location ? `&location=${encodeURIComponent(location)}` : '');

  const outlookUrl =
    'https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent' +
    `&subject=${encodeURIComponent(title)}` +
    `&startdt=${encodeURIComponent(new Date(startAt).toISOString())}` +
    `&enddt=${encodeURIComponent(new Date(endAt).toISOString())}` +
    `&body=${encodeURIComponent(details)}` +
    (location ? `&location=${encodeURIComponent(location)}` : '');

  const icsUrl = `${API_BASE}/events/${slug}/ics`;

  const item = 'block w-full px-4 py-2.5 text-left text-sm text-fg hover:bg-surface';

  // Open in a new tab BEFORE closing the menu. Relying on an <a> that unmounts in the same
  // click (setOpen(false) removes it) cancels the navigation in most browsers — so open here.
  function openExternal(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer');
    setOpen(false);
  }
  // The .ics endpoint sends Content-Disposition: attachment, so this downloads without leaving.
  function downloadIcs() {
    window.location.href = icsUrl;
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={compact ? 'btn-outline inline-flex text-xs' : 'btn-outline w-full'}
      >
        Add to Calendar ▾
      </button>
      {open && (
        <div
          className={`absolute z-30 mt-2 overflow-hidden rounded-xl border border-line bg-surface py-1.5 shadow-card ${
            compact ? 'left-0 w-52' : 'left-0 right-0'
          }`}
        >
          <button type="button" onClick={() => openExternal(googleUrl)} className={item}>
            Google Calendar
          </button>
          <button type="button" onClick={() => openExternal(outlookUrl)} className={item}>
            Outlook
          </button>
          <button type="button" onClick={downloadIcs} className={item}>
            Apple / iCal (.ics)
          </button>
        </div>
      )}
    </div>
  );
}
