import type { FC } from 'react';
import Link from 'next/link';

type NavLinksProps = Readonly<{
  showSections?: boolean;
  onNavigate?: () => void;
}>;

const navLinkClassName = 'text-muted hover:text-ink';

const NavLinks: FC<NavLinksProps> = ({ showSections = false, onNavigate }) => (
  <>
    {showSections ? (
      <>
        <Link className={navLinkClassName} href='/' onClick={onNavigate}>
          Home
        </Link>
        <Link className={navLinkClassName} href='/#why-mars' onClick={onNavigate}>
          Why Project Mars
        </Link>
        <Link className={navLinkClassName} href='/#workflow' onClick={onNavigate}>
          Workflow
        </Link>
        <Link className={navLinkClassName} href='/#built-different' onClick={onNavigate}>
          Architecture
        </Link>
        <Link className={navLinkClassName} href='/#get-started' onClick={onNavigate}>
          Get started
        </Link>
        <span className='text-line-5 max-md-nav:hidden select-none' aria-hidden='true'>
          |
        </span>
      </>
    ) : null}
    <span className='md-nav:flex-row md-nav:items-center md-nav:gap-5 flex flex-col gap-3'>
      <Link className={navLinkClassName} href='/blog' onClick={onNavigate}>
        Blog
      </Link>
      <Link className={navLinkClassName} href='/docs' onClick={onNavigate}>
        Docs
      </Link>
      <Link className={navLinkClassName} href='/downloads' onClick={onNavigate}>
        Downloads
      </Link>
    </span>
  </>
);

export default NavLinks;
