const GITHUB_BLOB =
  /^https?:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\/([^/]+)\/(.+)$/;
const RAW_HOST = /^https?:\/\/raw\.githubusercontent\.com\//;

export const isMarsUrl = (url: string): boolean => {
  try {
    const { pathname } = new URL(url);
    return pathname.toLowerCase().endsWith('.mars');
  } catch {
    return false;
  }
};

/**
 * Resolve the URL that serves the raw `.mars` bytes for a GitHub page.
 * Handles `github.com/.../blob|raw/...` and `raw.githubusercontent.com/...`.
 */
export const rawContentUrl = (url: string): string | null => {
  try {
    const parsed = new URL(url);
    const target = `${parsed.origin}${parsed.pathname}`;
    if (RAW_HOST.test(target)) {
      return target;
    }
    const match = target.match(GITHUB_BLOB);
    if (!match) return null;
    const [, repo, ref, path] = match;
    return `https://raw.githubusercontent.com/${repo}/${ref}/${path}`;
  } catch {
    return null;
  }
};

export const isRawHost = (url: string): boolean => {
  try {
    return new URL(url).hostname === 'raw.githubusercontent.com';
  } catch {
    return false;
  }
};
