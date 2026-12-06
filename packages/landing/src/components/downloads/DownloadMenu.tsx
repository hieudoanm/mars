'use client';

import { useEffect, useRef, useState } from 'react';
import type { FC } from 'react';
import { PiCaretDown } from 'react-icons/pi';
import type { DownloadLink } from '@/lib/downloads';

export const DownloadMenu: FC<{ links: DownloadLink[] }> = ({ links }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className='relative'>
      <button
        type='button'
        aria-expanded={open}
        aria-haspopup='menu'
        onClick={() => setOpen((value) => !value)}
        className='border-orange bg-orange text-sm-plus font-bold-plus text-ink-4 shadow-btn-orange inline-flex w-full items-center justify-center gap-2 rounded-lg border px-4.5 py-3.5 transition-transform duration-200 hover:-translate-y-0.5'>
        Download
        <PiCaretDown
          aria-hidden='true'
          className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        role='menu'
        className={
          open
            ? 'border-line-2 bg-panel-3 absolute top-full right-0 left-0 z-20 mt-2 overflow-hidden rounded-lg border shadow-lg'
            : 'hidden'
        }>
        {links.map((link) => (
          <a
            key={link.label}
            role='menuitem'
            href={link.href}
            onClick={() => setOpen(false)}
            className='text-sm-plus text-ink-2 hover:bg-feature-card flex items-center justify-between gap-3 px-4 py-3 transition-colors first:rounded-t-lg last:rounded-b-lg'>
            {link.label}
            <span aria-hidden='true'>↗</span>
          </a>
        ))}
      </div>
    </div>
  );
};
