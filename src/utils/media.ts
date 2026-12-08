import { useMemo } from 'react';

/**
 * Global configuration options for media URL resolution across Beyond UI components.
 */
declare global {
  interface Window {
    __BEYOND_MEDIA_BASE_URL__?: string;
    __API_BASE_URL__?: string;
  }
}

/**
 * Resolves a media path to an absolute URL if it is a relative /uploads/ or /media/ path.
 * Guarantees that images, attachments, and audio/video files are loaded from the backend or CDN
 * host instead of failing on the frontend SPA origin.
 *
 * @param path - Relative or absolute media path
 * @param customBaseUrl - Optional explicit backend API/CDN base URL
 * @returns Fully qualified media URL or empty string
 */
export function resolveMediaUrl(path?: string | null, customBaseUrl?: string): string {
  if (!path || typeof path !== 'string') return '';
  const trimmed = path.trim();
  if (!trimmed) return '';

  // If path is already fully qualified or an inline data/blob source, return as-is
  if (
    /^(?:https?:)?\/\//i.test(trimmed) ||
    /^(?:data:|blob:)/i.test(trimmed)
  ) {
    return trimmed;
  }

  // Determine effective media host base URL
  let effectiveBase = (customBaseUrl || '').trim();
  if (!effectiveBase && typeof window !== 'undefined') {
    effectiveBase = (
      window.__BEYOND_MEDIA_BASE_URL__ ||
      window.__API_BASE_URL__ ||
      ''
    ).trim();
  }

  // Clean trailing /api and trailing slashes from base URL
  const cleanBase = effectiveBase.replace(/\/api\/?$/i, '').replace(/\/+$/, '');

  // Ensure path starts with a single slash
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;

  if (cleanBase) {
    return `${cleanBase}${cleanPath}`;
  }

  return trimmed;
}

/**
 * Resolves a media path to a full URL, or returns null (or an optional fallback) if invalid or empty.
 * In React, passing null to the src attribute ensures React omits the src attribute completely,
 * preventing browser document re-fetching and React 18/19 console warnings.
 */
export function safeMediaUrl(
  path?: string | null,
  fallback: string | null = null,
  customBaseUrl?: string
): string | null {
  if (!path || typeof path !== 'string') return fallback;
  const resolved = resolveMediaUrl(path, customBaseUrl);
  if (!resolved || resolved.trim().length === 0) {
    return fallback;
  }
  return resolved;
}

/**
 * Custom React hook that resolves and memoizes a media URL safely.
 * Returns null if the source is invalid or empty.
 */
export function useSafeMediaUrl(
  path?: string | null,
  fallback: string | null = null,
  customBaseUrl?: string
): string | null {
  return useMemo(
    () => safeMediaUrl(path, fallback, customBaseUrl),
    [path, fallback, customBaseUrl]
  );
}
