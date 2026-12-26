import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DownloadMenu } from '../DownloadMenu';

const LINKS = [
  { label: 'macOS ARM', href: '/x-arm' },
  { label: 'macOS Intel', href: '/x-intel' },
] as never[];

describe('DownloadMenu', () => {
  it('opens and closes via the toggle button', () => {
    render(<DownloadMenu links={LINKS} />);
    const button = screen.getByRole('button', { name: /download/i });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toBeTruthy();
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when a menu link is clicked', () => {
    render(<DownloadMenu links={LINKS} />);
    fireEvent.click(screen.getByRole('button', { name: /download/i }));
    fireEvent.click(screen.getByText('macOS ARM'));
    expect(screen.getByRole('menu', { hidden: true }).className).toBe('hidden');
  });

  it('closes on Escape', () => {
    render(<DownloadMenu links={LINKS} />);
    fireEvent.click(screen.getByRole('button', { name: /download/i }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByRole('menu', { hidden: true }).className).toBe('hidden');
  });

  it('closes on outside pointer down and stays open for inside clicks', () => {
    render(<DownloadMenu links={LINKS} />);
    const button = screen.getByRole('button', { name: /download/i });
    fireEvent.click(button);
    fireEvent.mouseDown(button);
    expect(screen.getByRole('menu')).toBeTruthy();
    fireEvent.mouseDown(document.body);
    expect(screen.getByRole('menu', { hidden: true }).className).toBe('hidden');
  });
});
