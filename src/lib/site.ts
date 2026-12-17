export const SITE_NAME = 'Stillgrove';
export const UPSTREAM_URL = 'https://github.com/remvze/moodist';

export function getSiteUrl(): string {
  const configured =
    (typeof process !== 'undefined' ? process.env.SITE_URL : undefined) ||
    'http://localhost:4321';
  return configured.replace(/\/+$/, '');
}

export const REPO_URL = import.meta.env.PUBLIC_REPO_URL || UPSTREAM_URL;

export function absoluteUrl(siteUrl: string, path: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}`;
}
