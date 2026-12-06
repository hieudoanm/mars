import { describe, expect, it } from 'vitest';
import { isMarsUrl, isRawHost, rawContentUrl } from '../github';

describe('isMarsUrl', () => {
  it('matches .mars paths case-insensitively', () => {
    expect(isMarsUrl('https://github.com/o/r/blob/main/a/b.MARS')).toBe(true);
    expect(isMarsUrl('https://raw.githubusercontent.com/o/r/main/a.mars')).toBe(
      true
    );
    expect(isMarsUrl('https://github.com/o/r/blob/main/a.ipynb')).toBe(false);
    expect(isMarsUrl('not a url')).toBe(false);
  });
});

describe('rawContentUrl', () => {
  it('converts github blob URLs to raw.githubusercontent.com', () => {
    expect(
      rawContentUrl(
        'https://github.com/hieudoanm/mars/blob/master/packages/landing/mars/posts/x.mars'
      )
    ).toBe(
      'https://raw.githubusercontent.com/hieudoanm/mars/master/packages/landing/mars/posts/x.mars'
    );
  });

  it('converts github raw URLs and keeps query params out', () => {
    expect(
      rawContentUrl(
        'https://github.com/o/r/raw/refs/heads/main/dir/note.mars?plain=1'
      )
    ).toBe(
      'https://raw.githubusercontent.com/o/r/refs/heads/main/dir/note.mars'
    );
  });

  it('returns raw host URLs unchanged', () => {
    const url =
      'https://raw.githubusercontent.com/o/r/refs/heads/master/a.mars';
    expect(rawContentUrl(url)).toBe(url);
  });

  it('returns null for non-matching github pages', () => {
    expect(rawContentUrl('https://github.com/o/r')).toBeNull();
    expect(rawContentUrl('https://example.com/x.mars')).toBeNull();
    expect(rawContentUrl(':::')).toBeNull();
  });
});

describe('isRawHost', () => {
  it('detects raw.githubusercontent.com', () => {
    expect(isRawHost('https://raw.githubusercontent.com/o/r/main/a.mars')).toBe(
      true
    );
    expect(isRawHost('https://github.com/o/r/blob/main/a.mars')).toBe(false);
    expect(isRawHost('bad')).toBe(false);
  });
});
