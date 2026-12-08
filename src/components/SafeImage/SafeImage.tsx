import React, { useState, useEffect, useMemo, forwardRef } from 'react';
import { cn } from '../../utils/cn';
import { ImageIcon } from 'lucide-react';
import { safeMediaUrl, resolveMediaUrl as defaultResolveMediaUrl } from '../../utils/media';

export interface SafeImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  /**
   * The image URL, media path, or relative uploads path.
   * If empty string, null, or invalid, the element will not render an empty src.
   */
  src?: string | null;
  /**
   * Accessible alternative text.
   */
  alt?: string;
  /**
   * Optional custom React fallback node rendered when src is missing, empty, or fails to load.
   */
  fallback?: React.ReactNode;
  /**
   * Optional secondary image source URL to try if the primary src fails to load.
   */
  fallbackSrc?: string | null;
  /**
   * Whether to automatically resolve relative /uploads/ or media paths through resolveMediaUrl.
   * Defaults to true.
   */
  resolveUrl?: boolean;
  /**
   * Optional container className if wrapped in a placeholder container.
   */
  wrapperClassName?: string;
  /**
   * Optional aspect ratio class (e.g. 'aspect-square', 'aspect-[4/3]', 'aspect-video', 'aspect-[16/10]').
   */
  aspectRatio?: string;
  /**
   * Custom media URL resolution callback.
   */
  resolveMediaUrl?: (url?: string) => string;
  /**
   * Optional backend API or CDN base URL for resolving relative media paths.
   */
  apiBaseUrl?: string;
}

/**
 * Reusable SafeImage component for Beyond UI.
 *
 * Implements modern SaaS best practices:
 * 1. Never passes an empty string ("") to <img src>, avoiding browser document re-fetching.
 * 2. Gracefully catches runtime image loading errors without infinite error loops.
 * 3. Automatically resolves relative media paths (/uploads/...) to full backend/CDN URLs.
 * 4. Integrates with Beyond UI semantic tokens and full dark mode support.
 */
export const SafeImage = forwardRef<HTMLImageElement, SafeImageProps>(function SafeImage(
  {
    src,
    alt = '',
    fallback,
    fallbackSrc,
    resolveUrl = true,
    wrapperClassName,
    aspectRatio,
    className,
    onError,
    onLoad,
    loading = 'lazy',
    resolveMediaUrl: customResolveMediaUrl,
    apiBaseUrl,
    ...rest
  },
  ref
) {
  const resolveTarget = (path?: string | null): string | null => {
    if (!path || typeof path !== 'string') return null;
    const trimmed = path.trim();
    if (!trimmed) return null;
    if (!resolveUrl) return trimmed;
    if (customResolveMediaUrl) {
      const customRes = customResolveMediaUrl(trimmed);
      return customRes && customRes.trim().length > 0 ? customRes : null;
    }
    return safeMediaUrl(trimmed, null, apiBaseUrl);
  };

  // Resolve primary target URL
  const primaryUrl = useMemo(() => resolveTarget(src), [src, resolveUrl, customResolveMediaUrl, apiBaseUrl]);

  // Resolve secondary fallback URL
  const resolvedFallbackSrc = useMemo(() => resolveTarget(fallbackSrc), [fallbackSrc, resolveUrl, customResolveMediaUrl, apiBaseUrl]);

  const [currentSrc, setCurrentSrc] = useState<string | null>(primaryUrl);
  const [hasError, setHasError] = useState(false);
  const [triedFallbackSrc, setTriedFallbackSrc] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Synchronize state when input src changes
  useEffect(() => {
    setCurrentSrc(primaryUrl);
    setHasError(false);
    setTriedFallbackSrc(false);
    setIsLoaded(false);
  }, [primaryUrl]);

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    if (resolvedFallbackSrc && !triedFallbackSrc && resolvedFallbackSrc !== currentSrc) {
      setTriedFallbackSrc(true);
      setCurrentSrc(resolvedFallbackSrc);
    } else {
      setHasError(true);
    }
    onError?.(e);
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setIsLoaded(true);
    setHasError(false);
    onLoad?.(e);
  };

  // If there's an error or no valid URL, render fallback
  if (hasError || !currentSrc) {
    if (fallback !== undefined) {
      return <>{fallback}</>;
    }

    // Default semantic styled placeholder with platform theme tokens and dark mode support
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-800/80 text-gray-400 dark:text-gray-500 rounded-xl overflow-hidden select-none border border-gray-200/80 dark:border-gray-800 p-4 transition-colors',
          aspectRatio,
          wrapperClassName,
          className
        )}
        role="img"
        aria-label={alt || 'Image placeholder'}
      >
        <ImageIcon className="h-6 w-6 sm:h-8 sm:w-8 mb-1.5 opacity-60 text-gray-400 dark:text-gray-500" />
        {alt ? (
          <span className="text-[11px] sm:text-xs text-center line-clamp-2 px-2 font-medium opacity-80 text-gray-500 dark:text-gray-400">
            {alt}
          </span>
        ) : (
          <span className="text-[10px] sm:text-xs text-center font-medium opacity-60">
            Image unavailable
          </span>
        )}
      </div>
    );
  }

  const imageElement = (
    <img
      ref={ref}
      src={currentSrc}
      alt={alt}
      loading={loading}
      onLoad={handleImageLoad}
      onError={handleImageError}
      className={cn(
        'transition-opacity duration-300',
        !isLoaded && 'opacity-0',
        isLoaded && 'opacity-100',
        className
      )}
      {...rest}
    />
  );

  if (aspectRatio || wrapperClassName) {
    return (
      <div
        className={cn(
          'relative overflow-hidden bg-gray-100/60 dark:bg-gray-800/50',
          aspectRatio,
          wrapperClassName
        )}
      >
        {imageElement}
      </div>
    );
  }

  return imageElement;
});

SafeImage.displayName = 'SafeImage';
