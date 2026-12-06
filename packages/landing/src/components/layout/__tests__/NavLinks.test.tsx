import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import NavLinks from '../NavLinks';

describe('NavLinks', () => {
  it('renders page links by default', () => {
    render(<NavLinks />);
    expect(screen.getByRole('link', { name: /blog/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /docs/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /downloads/i })).toBeInTheDocument();
  });

  it('hides home section links by default', () => {
    render(<NavLinks />);
    expect(screen.queryByRole('link', { name: /^home$/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /why project mars/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /workflow/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /architecture/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /get started/i })).toBeNull();
  });

  it('renders home section links when showSections', () => {
    render(<NavLinks showSections />);
    expect(screen.getByRole('link', { name: /^home$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /why project mars/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /workflow/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /architecture/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /get started/i })).toBeInTheDocument();
  });
});
