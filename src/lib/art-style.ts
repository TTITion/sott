import {
  ART_STYLES,
  ART_STYLE_EVENT,
  ART_STYLE_STORAGE_KEY,
  type ArtStyle,
  DEFAULT_ART_STYLE,
} from '@/lib/scene-images';

export function isArtStyle(value: unknown): value is ArtStyle {
  return (
    typeof value === 'string' &&
    (ART_STYLES as ReadonlyArray<string>).includes(value)
  );
}

/** Reads the saved pattern style (defaults to manga). */
export function savedArtStyle(): ArtStyle {
  if (typeof window === 'undefined') return DEFAULT_ART_STYLE;

  try {
    const saved = window.localStorage.getItem(ART_STYLE_STORAGE_KEY);
    return isArtStyle(saved) ? saved : DEFAULT_ART_STYLE;
  } catch {
    return DEFAULT_ART_STYLE;
  }
}

/**
 * Applies the pattern style to <html data-art-style="…">; the hero artwork
 * layers pick their URL through CSS variables, so switching is instant.
 */
export function applyArtStyle(style: ArtStyle) {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  root.dataset.artStyle = style;
  window.dispatchEvent(new CustomEvent(ART_STYLE_EVENT, { detail: style }));
}

export function persistArtStyle(style: ArtStyle) {
  try {
    window.localStorage.setItem(ART_STYLE_STORAGE_KEY, style);
  } catch {
    // Storage can be unavailable (private mode); the in-memory state still works.
  }
}
