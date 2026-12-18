import React, { useState } from 'react';
import { ExternalLink, Play, Video, Youtube, AlertCircle } from 'lucide-react';

export interface BlogEmbedPlayerProps {
  input: string;
  title?: string;
  className?: string;
  aspectRatio?: '16/9' | '4/3' | '1/1' | 'auto';
  showControls?: boolean;
  resolveMediaUrl?: (url?: string | null) => string;
}

export const BlogEmbedPlayer: React.FC<BlogEmbedPlayerProps> = ({
  input,
  title,
  className = '',
  aspectRatio = '16/9',
  resolveMediaUrl,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const cleanInput = String(input || '').trim();

  if (!cleanInput) {
    return null;
  }

  // 1. Check for raw <iframe> code
  const iframeMatch = cleanInput.match(/<iframe\b([^>]*)>(?:<\/iframe>)?/i);
  if (iframeMatch) {
    const attrsString = iframeMatch[1];
    const srcMatch = attrsString.match(/src=["']([^"']+)["']/i);
    const titleMatch = attrsString.match(/title=["']([^"']+)["']/i);
    const rawSrc = srcMatch ? srcMatch[1].trim() : '';
    const resolvedTitle = title || (titleMatch ? titleMatch[1] : 'Embedded Media');

    if (rawSrc) {
      return (
        <RenderIframeContainer
          src={rawSrc}
          title={resolvedTitle}
          aspectRatio={aspectRatio}
          className={className}
          isLoading={isLoading}
          setIsLoading={setIsLoading}
          hasError={hasError}
          setHasError={setHasError}
        />
      );
    }
  }

  // 2. YouTube URLs or ID
  const ytId = extractYouTubeId(cleanInput);
  if (ytId) {
    const embedUrl = `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&playsinline=1`;
    return (
      <RenderIframeContainer
        src={embedUrl}
        title={title || 'YouTube Video'}
        provider="YouTube"
        providerIcon={<Youtube className="w-3.5 h-3.5 text-red-600" />}
        originalUrl={`https://www.youtube.com/watch?v=${ytId}`}
        aspectRatio={aspectRatio}
        className={className}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
        hasError={hasError}
        setHasError={setHasError}
      />
    );
  }

  // 3. Vimeo URLs or ID
  const vimeoId = extractVimeoId(cleanInput);
  if (vimeoId) {
    const embedUrl = `https://player.vimeo.com/video/${vimeoId}?dnt=1`;
    return (
      <RenderIframeContainer
        src={embedUrl}
        title={title || 'Vimeo Video'}
        provider="Vimeo"
        providerIcon={<Play className="w-3.5 h-3.5 text-blue-500" />}
        originalUrl={`https://vimeo.com/${vimeoId}`}
        aspectRatio={aspectRatio}
        className={className}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
        hasError={hasError}
        setHasError={setHasError}
      />
    );
  }

  // 4. Loom URLs or ID
  const loomId = extractLoomId(cleanInput);
  if (loomId) {
    const embedUrl = `https://www.loom.com/embed/${loomId}`;
    return (
      <RenderIframeContainer
        src={embedUrl}
        title={title || 'Loom Recording'}
        provider="Loom"
        providerIcon={<Video className="w-3.5 h-3.5 text-indigo-500" />}
        originalUrl={`https://www.loom.com/share/${loomId}`}
        aspectRatio={aspectRatio}
        className={className}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
        hasError={hasError}
        setHasError={setHasError}
      />
    );
  }

  // 5. Direct HTML5 Video
  const isDirectVideo =
    /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(cleanInput) ||
    cleanInput.includes('/uploads/blog/') ||
    cleanInput.includes('/uploads/video/');

  if (isDirectVideo) {
    const resolvedVideoSrc = resolveMediaUrl ? resolveMediaUrl(cleanInput) : cleanInput;
    return (
      <div className={`relative my-6 not-prose rounded-2xl overflow-hidden border border-border bg-card shadow-sm ${className}`}>
        <video
          controls
          playsInline
          preload="metadata"
          className="w-full aspect-video rounded-2xl object-cover bg-black"
          src={resolvedVideoSrc}
        >
          <p className="p-4 text-center text-sm text-muted-foreground">
            Your browser does not support HTML5 video.{' '}
            <a
              href={resolvedVideoSrc}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-600 dark:text-primary-400 underline font-medium"
            >
              Download video
            </a>
            .
          </p>
        </video>
        {title && (
          <div className="p-2.5 px-4 bg-muted/40 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium text-foreground truncate">{title}</span>
            <span className="text-[11px] uppercase tracking-wider font-semibold opacity-75">MP4 / WebM Video</span>
          </div>
        )}
      </div>
    );
  }

  // 6. Audio Files
  const isDirectAudio = /\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i.test(cleanInput) || cleanInput.includes('/uploads/audio/');
  if (isDirectAudio) {
    const resolvedAudioSrc = resolveMediaUrl ? resolveMediaUrl(cleanInput) : cleanInput;
    return (
      <div className={`my-4 not-prose p-4 rounded-xl border border-border bg-card/80 shadow-xs space-y-2 ${className}`}>
        {title && <p className="text-sm font-semibold text-foreground truncate">{title}</p>}
        <audio controls src={resolvedAudioSrc} className="w-full" />
      </div>
    );
  }

  // 7. Fallback Generic Iframe (if it's a URL)
  if (/^https?:\/\//i.test(cleanInput) || cleanInput.startsWith('/')) {
    const resolvedSrc = resolveMediaUrl && cleanInput.startsWith('/') ? resolveMediaUrl(cleanInput) : cleanInput;
    return (
      <RenderIframeContainer
        src={resolvedSrc}
        title={title || 'Embedded Content'}
        aspectRatio={aspectRatio}
        className={className}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
        hasError={hasError}
        setHasError={setHasError}
      />
    );
  }

  // Fallback text if unrecognized
  return (
    <div className="my-4 p-4 rounded-xl border border-destructive/20 bg-destructive/10 text-destructive text-sm flex items-center gap-2">
      <AlertCircle className="w-4 h-4 shrink-0" />
      <span>Unable to embed media snippet. Please provide a valid YouTube, Vimeo, Loom, or video file link.</span>
    </div>
  );
};

interface RenderIframeContainerProps {
  src: string;
  title: string;
  provider?: string;
  providerIcon?: React.ReactNode;
  originalUrl?: string;
  aspectRatio?: '16/9' | '4/3' | '1/1' | 'auto';
  className?: string;
  isLoading: boolean;
  setIsLoading: (val: boolean) => void;
  hasError: boolean;
  setHasError: (val: boolean) => void;
}

const RenderIframeContainer: React.FC<RenderIframeContainerProps> = ({
  src,
  title,
  provider,
  providerIcon,
  originalUrl,
  aspectRatio = '16/9',
  className = '',
  isLoading,
  setIsLoading,
  hasError,
  setHasError,
}) => {
  const aspectClass =
    aspectRatio === '16/9'
      ? 'aspect-video'
      : aspectRatio === '4/3'
      ? 'aspect-[4/3]'
      : aspectRatio === '1/1'
      ? 'aspect-square'
      : 'aspect-video min-h-[300px]';

  return (
    <div className={`relative my-6 not-prose rounded-2xl overflow-hidden border border-border bg-card shadow-sm ${className}`}>
      {/* Header Bar */}
      {(provider || title) && (
        <div className="flex items-center justify-between px-3.5 py-2 bg-muted/60 border-b border-border text-xs">
          <div className="flex items-center gap-2 truncate">
            {providerIcon}
            <span className="font-semibold text-foreground truncate">{title || `${provider} Embed`}</span>
          </div>
          {originalUrl && (
            <a
              href={originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary-600 dark:hover:text-primary-400 transition-colors shrink-0 ml-2 font-medium"
              title="Open video in new tab"
            >
              <span>Watch on {provider}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {/* Frame Container */}
      <div className={`relative w-full ${aspectClass} bg-black/90`}>
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/30 backdrop-blur-xs z-10 text-muted-foreground">
            <div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin mb-2" />
            <span className="text-xs font-medium">Loading player...</span>
          </div>
        )}

        {hasError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-card text-destructive p-4 text-center">
            <AlertCircle className="w-8 h-8 mb-2" />
            <p className="text-sm font-semibold">Failed to load embedded media</p>
            {originalUrl && (
              <a
                href={originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 text-xs text-primary-600 dark:text-primary-400 underline"
              >
                Click here to view original video
              </a>
            )}
          </div>
        ) : (
          <iframe
            src={src}
            title={title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setIsLoading(false);
              setHasError(true);
            }}
          />
        )}
      </div>
    </div>
  );
};

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
  );
  if (match) return match[1];
  if (/^[a-zA-Z0-9_-]{11}$/.test(url.trim())) return url.trim();
  return null;
}

function extractVimeoId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:vimeo\.com\/(?:video\/)?|player\.vimeo\.com\/video\/)(\d+)/i);
  if (match) return match[1];
  if (/^\d{6,12}$/.test(url.trim())) return url.trim();
  return null;
}

function extractLoomId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:loom\.com\/(?:share|embed)\/)([a-zA-Z0-9]{32})/i);
  if (match) return match[1];
  if (/^[a-zA-Z0-9]{32}$/.test(url.trim())) return url.trim();
  return null;
}
