export const SITE_NAME = 'RainZen';
export const APP_VERSION = '0.3.2';
export const UPSTREAM_URL = 'https://github.com/remvze/moodist';
export const PROJECT_URL = 'https://github.com/TTITion/RainZen';

export function getSiteUrl(): string {
  const configured =
    (typeof process !== 'undefined' ? process.env.SITE_URL : undefined) ||
    'http://localhost:4321';
  return configured.replace(/\/+$/, '');
}

export const REPO_URL = import.meta.env.PUBLIC_REPO_URL || PROJECT_URL;

export function absoluteUrl(siteUrl: string, path: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}`;
}
