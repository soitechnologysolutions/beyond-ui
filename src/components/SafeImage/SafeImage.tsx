import React, { useState, useEffect, useMemo, useCallback, useRef, forwardRef } from 'react';
import { cn } from '../../utils/cn';
import { ImageIcon, RotateCw, Loader2 } from 'lucide-react';
import { safeMediaUrl, resolveMediaUrl as defaultResolveMediaUrl } from '../../utils/media';

/**
 * Global in-memory cache of successfully loaded image URLs across beyond-ui & host apps.
 */
const ssrFallbackImageCache = new Set<string>();

const getBeyondLoadedImageCache = (): Set<string> => {
  const root =
    typeof window !== 'undefined'
      ? window
      : typeof globalThis !== 'undefined'
      ? globalThis
      : null;

  if (!root) return ssrFallbackImageCache;

  if (!(root as any).__zenoraLoadedImageCache) {
    (root as any).__zenoraLoadedImageCache = new Set<string>();
  }
  return (root as any).__zenoraLoadedImageCache;
};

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
  /**
   * Browser fetch priority hint ('high' | 'low' | 'auto').
   */
  fetchPriority?: 'high' | 'low' | 'auto';
  /**
   * Whether to show an animated skeleton shimmer while downloading over the network.
   * Defaults to true when aspectRatio or wrapperClassName is present.
   */
  showShimmer?: boolean;
  /**
   * Whether to provide an inline interactive retry button if image loading fails.
   * Defaults to true.
   */
  enableRetry?: boolean;
  /**
   * Maximum automatic retry attempts before displaying the error state.
   * Defaults to 2.
   */
  maxRetries?: number;
}

/**
 * Reusable SafeImage component for Beyond UI.
 *
 * Implements modern SaaS best practices:
 * 1. Never passes an empty string ("") to <img src>, avoiding browser document re-fetching.
 * 2. Gracefully catches runtime image loading errors with automatic exponential backoff retry.
 * 3. Auto-recovers on window 'online' reconnection event.
 * 4. Provides an inline retry button so users don't need to reload the entire webpage.
 * 5. Automatically resolves relative media paths (/uploads/...) to full backend/CDN URLs.
 * 6. Integrates with Beyond UI semantic tokens and full dark mode support.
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
    fetchPriority = 'auto',
    showShimmer,
    enableRetry = true,
    maxRetries = 2,
    resolveMediaUrl: customResolveMediaUrl,
    apiBaseUrl,
    decoding = 'async',
    ...rest
  },
  ref
) {
  const resolveTarget = useCallback(
    (path?: string | null): string | null => {
      if (!path || typeof path !== 'string') return null;
      const trimmed = path.trim();
      if (!trimmed) return null;
      if (!resolveUrl) return trimmed;
      if (/^(?:https?:)?\/\//i.test(trimmed) || /^(?:data:|blob:)/i.test(trimmed)) {
        return trimmed;
      }
      if (customResolveMediaUrl) {
        const customRes = customResolveMediaUrl(trimmed);
        return customRes && customRes.trim().length > 0 ? customRes : null;
      }
      return safeMediaUrl(trimmed, null, apiBaseUrl);
    },
    [resolveUrl, customResolveMediaUrl, apiBaseUrl]
  );

  // Resolve primary target URL
  const primaryUrl = useMemo(() => resolveTarget(src), [resolveTarget, src]);

  // Resolve secondary fallback URL
  const resolvedFallbackSrc = useMemo(() => resolveTarget(fallbackSrc), [resolveTarget, fallbackSrc]);

  const isInitiallyCached = Boolean(primaryUrl && getBeyondLoadedImageCache().has(primaryUrl));

  const [currentSrc, setCurrentSrc] = useState<string | null>(primaryUrl);
  const [hasError, setHasError] = useState(false);
  const [triedFallbackSrc, setTriedFallbackSrc] = useState(false);
  const [isLoaded, setIsLoaded] = useState(isInitiallyCached);
  const [isLoading, setIsLoading] = useState(Boolean(primaryUrl && !isInitiallyCached));
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const internalImgRef = useRef<HTMLImageElement | null>(null);

  const setImgRefs = useCallback(
    (node: HTMLImageElement | null) => {
      internalImgRef.current = node;
      if (node && node.complete && node.naturalWidth > 0 && !isLoaded) {
        if (primaryUrl) {
          getBeyondLoadedImageCache().add(primaryUrl);
        }
        setIsLoaded(true);
        setIsLoading(false);
        setHasError(false);
      }
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLImageElement | null>).current = node;
      }
    },
    [ref, primaryUrl, isLoaded]
  );

  // 4-layer instant hydration & decode detection for preloaded/cached eager hero assets:
  // 1. Direct synchronous complete check on mount
  // 2. Native DOM event listeners attached directly to element
  // 3. W3C img.decode() promise resolution
  // 4. Micro-interval polling fallback
  useEffect(() => {
    const img = internalImgRef.current;
    if (!img || isLoaded) return;

    // Layer 1: Synchronous complete check
    if (img.complete && img.naturalWidth > 0) {
      if (primaryUrl) {
        getBeyondLoadedImageCache().add(primaryUrl);
      }
      setIsLoaded(true);
      setIsLoading(false);
      setHasError(false);
      return;
    }

    let isCleanedUp = false;

    // Layer 2: Native DOM event listeners
    const onNativeLoad = (e: Event) => {
      if (isCleanedUp) return;
      handleImageLoad(e as any);
    };

    const onNativeError = (e: Event) => {
      if (isCleanedUp) return;
      handleImageError(e as any);
    };

    img.addEventListener('load', onNativeLoad, { once: true });
    img.addEventListener('error', onNativeError, { once: true });

    // Layer 3: Native decode() resolution for preloaded/eager images
    if (typeof img.decode === 'function') {
      img
        .decode()
        .then(() => {
          if (!isCleanedUp && img.naturalWidth > 0) {
            if (primaryUrl) {
              getBeyondLoadedImageCache().add(primaryUrl);
            }
            setIsLoaded(true);
            setIsLoading(false);
            setHasError(false);
          }
        })
        .catch(() => {
          // Catch and ignore decode rejection
        });
    }

    // Layer 4: Micro-interval polling fallback
    const startTime = Date.now();
    const pollInterval = setInterval(() => {
      if (isCleanedUp) {
        clearInterval(pollInterval);
        return;
      }
      if (img.complete) {
        if (img.naturalWidth > 0) {
          clearInterval(pollInterval);
          if (primaryUrl) {
            getBeyondLoadedImageCache().add(primaryUrl);
          }
          setIsLoaded(true);
          setIsLoading(false);
          setHasError(false);
        } else if (Date.now() - startTime > 1500) {
          clearInterval(pollInterval);
        }
      }
    }, 50);

    return () => {
      isCleanedUp = true;
      clearInterval(pollInterval);
      img.removeEventListener('load', onNativeLoad);
      img.removeEventListener('error', onNativeError);
    };
  }, [currentSrc, primaryUrl, isLoaded]);

  // Layer 5: Failsafe hydration timer to prevent images staying permanently trapped in opacity-0
  // if the browser decoded an already-cached/preloaded resource without firing a synthetic load event
  useEffect(() => {
    if (!currentSrc || isLoaded || hasError) return;
    const failsafeTimer = setTimeout(() => {
      if (!isMountedRef.current) return;
      const img = internalImgRef.current;
      if (img && (img.complete || img.naturalWidth > 0)) {
        if (primaryUrl) {
          getBeyondLoadedImageCache().add(primaryUrl);
        }
        setIsLoaded(true);
        setIsLoading(false);
      }
    }, 500);

    return () => clearTimeout(failsafeTimer);
  }, [currentSrc, isLoaded, hasError, primaryUrl]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  // Synchronize state when input src changes
  useEffect(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
    }
    const cached = Boolean(primaryUrl && getBeyondLoadedImageCache().has(primaryUrl));
    setCurrentSrc(primaryUrl);
    setHasError(false);
    setTriedFallbackSrc(false);
    setIsLoaded(cached);
    setIsLoading(Boolean(primaryUrl && !cached));
    setIsRetrying(false);
    setRetryCount(0);
  }, [primaryUrl]);

  const buildRetryUrl = useCallback((baseUrl: string, attempt: number): string => {
    try {
      const url = new URL(baseUrl, typeof window !== 'undefined' ? window.location.href : 'http://localhost');
      url.searchParams.set('_rt', `${Date.now()}_${attempt}`);
      return url.toString();
    } catch {
      const separator = baseUrl.includes('?') ? '&' : '?';
      return `${baseUrl}${separator}_rt=${Date.now()}_${attempt}`;
    }
  }, []);

  const manualRetry = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
    }
    if (!primaryUrl) return;

    setHasError(false);
    setIsRetrying(true);
    setIsLoading(true);
    setIsLoaded(false);
    setRetryCount(0);
    setTriedFallbackSrc(false);
    setCurrentSrc(buildRetryUrl(primaryUrl, 0));
  }, [primaryUrl, buildRetryUrl]);

  // Window 'online' recovery
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      if (hasError && primaryUrl) {
        manualRetry();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [hasError, primaryUrl, manualRetry]);

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    if (!isMountedRef.current) return;

    // 1. Try secondary fallback URL if provided and untried
    if (resolvedFallbackSrc && !triedFallbackSrc && resolvedFallbackSrc !== currentSrc) {
      setTriedFallbackSrc(true);
      setCurrentSrc(resolvedFallbackSrc);
      return;
    }

    // 2. If fallbackSrc was tried and also failed, stop and display fallback
    if (triedFallbackSrc) {
      setHasError(true);
      setIsLoading(false);
      setIsRetrying(false);
      onError?.(e);
      return;
    }

    // 3. Automatic exponential backoff retry for primaryUrl
    if (primaryUrl && retryCount < maxRetries) {
      const nextAttempt = retryCount + 1;
      setRetryCount(nextAttempt);
      setIsRetrying(true);
      setIsLoading(true);

      const delay = Math.min(1200 * Math.pow(1.5, nextAttempt - 1), 5000);

      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }

      retryTimerRef.current = setTimeout(() => {
        if (!isMountedRef.current) return;
        setCurrentSrc(buildRetryUrl(primaryUrl, nextAttempt));
      }, delay);

      return;
    }

    // 4. All attempts failed
    setHasError(true);
    setIsLoading(false);
    setIsRetrying(false);
    onError?.(e);
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    if (!isMountedRef.current) return;
    if (primaryUrl) {
      getBeyondLoadedImageCache().add(primaryUrl);
    }
    setIsLoaded(true);
    setIsLoading(false);
    setIsRetrying(false);
    setHasError(false);
    onLoad?.(e);
  };

  const isEffectivelyLoaded =
    isLoaded ||
    isInitiallyCached ||
    Boolean(internalImgRef.current && internalImgRef.current.complete && internalImgRef.current.naturalWidth > 0);

  const shouldRenderShimmer =
    (showShimmer !== undefined ? showShimmer : Boolean(aspectRatio || wrapperClassName)) &&
    (!isEffectivelyLoaded || isRetrying);

  // If there's an error or no valid URL, render fallback
  if ((hasError && !isRetrying) || !currentSrc) {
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
        {hasError && enableRetry && primaryUrl && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              manualRetry();
            }}
            className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-primary-600 dark:text-primary-400 hover:bg-gray-50 dark:hover:bg-gray-800 shadow-2xs transition-colors cursor-pointer"
            title="Retry image loading"
          >
            <RotateCw className="w-3 h-3" />
            Retry
          </button>
        )}
      </div>
    );
  }

  const imageElement = (
    <img
      ref={setImgRefs}
      src={currentSrc}
      alt={alt}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      onLoad={handleImageLoad}
      onError={handleImageError}
      className={cn(
        'transition-opacity duration-300',
        !isEffectivelyLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100',
        className
      )}
      {...rest}
    />
  );

  if (aspectRatio || wrapperClassName || shouldRenderShimmer) {
    return (
      <div
        className={cn(
          'relative overflow-hidden bg-gray-100/60 dark:bg-gray-800/50',
          aspectRatio,
          className?.includes('w-full') && !wrapperClassName?.includes('w-') && 'w-full',
          className?.includes('h-full') && !wrapperClassName?.includes('h-') && 'h-full',
          wrapperClassName
        )}
      >
        {shouldRenderShimmer && (
          <div
            className={cn(
              'absolute inset-0 z-10 flex items-center justify-center select-none',
              'bg-gray-200/70 dark:bg-gray-800/80 animate-pulse',
              'before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite]',
              'before:bg-linear-to-r before:from-transparent before:via-white/20 dark:before:via-white/5 before:to-transparent'
            )}
            aria-hidden="true"
          >
            {isRetrying && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-black/40 text-white text-[10px] font-medium">
                <Loader2 className="w-3 h-3 animate-spin text-primary-300" />
                Retrying...
              </div>
            )}
          </div>
        )}
        {imageElement}
      </div>
    );
  }

  return imageElement;
});

SafeImage.displayName = 'SafeImage';
