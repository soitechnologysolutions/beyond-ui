import React, { useState, useRef, useEffect, useCallback } from 'react';
import { MicroAppRpcMessage } from './types';

export interface MicroAppContainerProps {
  url: string;
  title?: string;
  sandbox?: string;
  allow?: string;
  showToolbar?: boolean;
  onLoad?: () => void;
  onError?: (error: any) => void;
  onRpcMessage?: (message: MicroAppRpcMessage, reply: (payload: any, error?: string) => void) => void;
  className?: string;
}

export const MicroAppContainer: React.FC<MicroAppContainerProps> = ({
  url,
  title = 'Micro Application',
  sandbox = 'allow-scripts allow-forms allow-same-origin allow-popups allow-downloads',
  allow = 'camera; microphone; clipboard-read; clipboard-write',
  showToolbar = true,
  onLoad,
  onError,
  onRpcMessage,
  className = '',
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleMessage = useCallback(
    (event: MessageEvent) => {
      if (iframeRef.current && event.source === iframeRef.current.contentWindow) {
        const data = event.data as MicroAppRpcMessage;
        if (!data || typeof data !== 'object') return;

        const reply = (payload: any, error?: string) => {
          if (iframeRef.current && iframeRef.current.contentWindow) {
            const responseMsg: MicroAppRpcMessage = {
              id: data.id || `rpc-${Date.now()}`,
              type: 'response',
              action: data.action,
              payload,
              error,
            };
            iframeRef.current.contentWindow.postMessage(responseMsg, '*');
          }
        };

        if (onRpcMessage) {
          onRpcMessage(data, reply);
        }
      }
    },
    [onRpcMessage]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [handleMessage]);

  const handleIframeLoad = () => {
    setIsLoading(false);
    if (onLoad) onLoad();
  };

  const handleIframeError = (e: any) => {
    setIsLoading(false);
    setHasError(true);
    if (onError) onError(e);
  };

  const handleReload = () => {
    setIsLoading(true);
    setHasError(false);
    if (iframeRef.current) {
      iframeRef.current.src = url;
    }
  };

  return (
    <div className={`relative h-full w-full flex flex-col bg-slate-900 overflow-hidden select-none ${className}`}>
      {showToolbar && (
        <div className="h-6 px-2.5 bg-slate-950/80 border-b border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
          <div className="flex items-center gap-1.5 truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="truncate font-mono">{url}</span>
          </div>
          <button
            type="button"
            onClick={handleReload}
            className="hover:text-slate-200 transition-colors p-0.5 rounded text-[11px]"
            title="Reload Application"
          >
            ↻
          </button>
        </div>
      )}

      {isLoading && (
        <div
          data-testid="microapp-loader"
          className="absolute inset-0 z-10 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm text-slate-400 text-xs"
        >
          Loading application...
        </div>
      )}

      {hasError && (
        <div
          data-testid="microapp-error"
          className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-slate-900 text-slate-300 text-xs text-center"
        >
          <p className="font-semibold mb-1">Failed to load {title}</p>
          <button
            type="button"
            onClick={handleReload}
            className="px-3 py-1 mt-2 rounded bg-primary-600 text-white hover:bg-primary-500"
          >
            Retry
          </button>
        </div>
      )}

      <iframe
        ref={iframeRef}
        src={url}
        title={title}
        onLoad={handleIframeLoad}
        onError={handleIframeError}
        sandbox={sandbox}
        allow={allow}
        className="w-full flex-1 border-0 bg-white dark:bg-slate-900"
      />
    </div>
  );
};

export default MicroAppContainer;
