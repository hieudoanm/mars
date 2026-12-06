'use client';

import type { FC } from 'react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { repositoryUrl } from '../../lib/site';
import marsLogo from '@/assets/svg/mars-logo.svg';
import HamburgerButton from './HamburgerButton';
import NavLinks from './NavLinks';
import MobileDrawer from './MobileDrawer';
import Image from 'next/image';

const headerShell =
  'sticky top-0 z-20 bg-bg/90 mx-auto flex w-full flex-wrap items-center justify-between gap-y-3 px-6 py-7 backdrop-blur-md max-sm-nav:px-4 max-sm-nav:py-5';

type NavbarProps = Readonly<{
  className?: string;
  showSections?: boolean;
}>;

const Navbar: FC<NavbarProps> = ({ className = headerShell, showSections = false }) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header
      className={`${className} max-md-nav:grid max-md-nav:grid-cols-3 max-md-nav:items-center`}>
      <HamburgerButton open={open} onClick={() => setOpen((v) => !v)} />
      <Link
        className='text-lg-plus font-bold-plus tracking-brand md-nav:justify-self-start inline-flex items-center gap-2.5 justify-self-center'
        href='/'
        aria-label='Project Mars home'>
        <Image
          className='h-7.5 w-7.5 rounded-lg'
          src={marsLogo.src}
          alt=''
          width={30}
          height={30}
        />
        <span>Project Mars</span>
      </Link>
      <span className='md-nav:order-3 flex items-center gap-4 justify-self-end'>
        <a
          className='text-orange-2 hover:text-ink text-sm-plus max-sm-nav:text-xs-plus font-semibold'
          href={repositoryUrl}>
          GitHub <span aria-hidden='true'>↗</span>
        </a>
      </span>
      <nav
        className='text-sm-plus md-nav:order-2 md-nav:w-auto md-nav:gap-7.5 md-nav:flex hidden w-full flex-wrap items-center justify-center gap-x-5 gap-y-2'
        aria-label='Primary navigation'>
        <NavLinks showSections={showSections} onNavigate={close} />
      </nav>
      <MobileDrawer open={open} onClose={close}>
        <NavLinks showSections={showSections} onNavigate={close} />
      </MobileDrawer>
    </header>
  );
};

export default Navbar;
