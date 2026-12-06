import marsLogo from '@/assets/svg/mars-logo.svg';
import Image from 'next/image';
import Link from 'next/link';
import type { FC, ReactNode } from 'react';
import { PiX } from 'react-icons/pi';

type MobileDrawerProps = Readonly<{
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}>;

const MobileDrawer: FC<MobileDrawerProps> = ({ open, onClose, children }) => (
  <>
    <div
      className={`md-nav:hidden fixed inset-0 z-30 bg-black/40 transition-opacity duration-300 ${
        open ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden='true'
      onClick={onClose}
    />
    <aside
      id='mobile-navigation'
      className={`md-nav:hidden fixed inset-y-0 left-0 z-40 h-screen w-72 max-w-[80vw] overflow-y-auto bg-white p-6 shadow-xl transition-transform duration-300 dark:bg-zinc-900 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
      aria-label='Mobile navigation'
      aria-hidden={!open}>
      <div className='mb-4 flex items-center justify-between'>
        <Link
          href='/'
          onClick={onClose}
          className='text-ink tracking-brand inline-flex items-center gap-2.5 text-lg font-bold'>
          <Image
            className='h-7.5 w-7.5 rounded-lg'
            src={marsLogo.src}
            alt=''
            width={30}
            height={30}
          />
          <span>Project Mars</span>
        </Link>
        <button
          type='button'
          onClick={onClose}
          aria-label='Close navigation menu'
          className='text-muted hover:text-ink flex h-9 w-9 items-center justify-center rounded-lg text-xl leading-none'>
          <PiX aria-hidden='true' />
        </button>
      </div>
      <nav className='text-sm-plus flex flex-col gap-4'>{children}</nav>
    </aside>
  </>
);

export default MobileDrawer;
