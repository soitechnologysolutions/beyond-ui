import React, { useState, useRef, useCallback } from 'react';

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  isLoading?: boolean;
}

export interface BrowserBookmark {
  title: string;
  url: string;
  icon?: string;
}

export interface BrowserFrameProps {
  initialUrl?: string;
  initialTabs?: BrowserTab[];
  bookmarks?: BrowserBookmark[];
  appMode?: boolean;
  onNavigate?: (url: string) => void;
  onOpenExternal?: (url: string) => void;
  className?: string;
}

export const BrowserFrame: React.FC<BrowserFrameProps> = ({
  initialUrl = 'https://www.zenora.ai',
  initialTabs,
  bookmarks = [
    { title: 'Zenora Portal', url: 'https://www.zenora.ai' },
    { title: 'Documentation', url: 'https://docs.zenora.ai' },
    { title: 'Analytics', url: 'https://analytics.zenora.ai' },
  ],
  appMode = false,
  onNavigate,
  onOpenExternal,
  className = '',
}) => {
  const [tabs, setTabs] = useState<BrowserTab[]>(() => {
    if (initialTabs && initialTabs.length > 0) return initialTabs;
    return [
      {
        id: 'tab-1',
        title: 'New Tab',
        url: initialUrl,
        isLoading: false,
      },
    ];
  });

  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0]?.id || 'tab-1');
  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const [inputUrl, setInputUrl] = useState<string>(activeTab?.url || initialUrl);
  const [historyStack, setHistoryStack] = useState<string[]>([activeTab?.url || initialUrl]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const [starredUrls, setStarredUrls] = useState<Set<string>>(new Set(bookmarks.map((b) => b.url)));
  const [iframeKey, setIframeKey] = useState<number>(1);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const navigateTo = useCallback(
    (targetUrl: string) => {
      let finalUrl = targetUrl.trim();
      if (!finalUrl) return;
      if (!/^https?:\/\//i.test(finalUrl)) {
        finalUrl = 'https://' + finalUrl;
      }

      setInputUrl(finalUrl);
      setTabs((prev) =>
        prev.map((tab) =>
          tab.id === activeTabId
            ? {
                ...tab,
                url: finalUrl,
                title: finalUrl.replace(/^https?:\/\//i, '').split('/')[0] || 'Web Page',
                isLoading: true,
              }
            : tab
        )
      );

      setHistoryStack((prev) => [...prev.slice(0, historyIndex + 1), finalUrl]);
      setHistoryIndex((prev) => prev + 1);

      if (onNavigate) {
        onNavigate(finalUrl);
      }
    },
    [activeTabId, historyIndex, onNavigate]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      navigateTo(inputUrl);
    }
  };

  const handleBack = () => {
    if (historyIndex > 0) {
      const prevUrl = historyStack[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setInputUrl(prevUrl);
      setTabs((prev) =>
        prev.map((tab) => (tab.id === activeTabId ? { ...tab, url: prevUrl } : tab))
      );
    }
  };

  const handleForward = () => {
    if (historyIndex < historyStack.length - 1) {
      const nextUrl = historyStack[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setInputUrl(nextUrl);
      setTabs((prev) =>
        prev.map((tab) => (tab.id === activeTabId ? { ...tab, url: nextUrl } : tab))
      );
    }
  };

  const handleReload = () => {
    setIframeKey((prev) => prev + 1);
  };

  const handleToggleBookmark = () => {
    setStarredUrls((prev) => {
      const next = new Set(prev);
      if (next.has(activeTab.url)) {
        next.delete(activeTab.url);
      } else {
        next.add(activeTab.url);
      }
      return next;
    });
  };

  const handleAddTab = () => {
    const newId = `tab-${Date.now()}`;
    const newTab: BrowserTab = {
      id: newId,
      title: 'New Tab',
      url: 'https://www.zenora.ai',
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newId);
    setInputUrl('https://www.zenora.ai');
  };

  const handleCloseTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabs.length <= 1) return;
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      const fallback = remaining[0];
      setActiveTabId(fallback.id);
      setInputUrl(fallback.url);
    }
  };

  const handleOpenExternal = () => {
    if (onOpenExternal) {
      onOpenExternal(activeTab.url);
    } else if (typeof window !== 'undefined') {
      window.open(activeTab.url, '_blank', 'noopener,noreferrer');
    }
  };

  const isHttps = activeTab.url.startsWith('https://');

  if (appMode) {
    return (
      <div className={`w-full h-full flex flex-col bg-white dark:bg-slate-900 overflow-hidden ${className}`}>
        <iframe
          key={iframeKey}
          ref={iframeRef}
          src={activeTab.url}
          title={activeTab.title}
          sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-downloads"
          className="w-full h-full border-none flex-1"
        />
      </div>
    );
  }

  return (
    <div
      data-testid="beyond-browser-frame"
      className={`w-full h-full flex flex-col bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden shadow-sm ${className}`}
    >
      {/* Tabs Header */}
      <div className="flex items-center px-2 pt-2 bg-slate-200 dark:bg-slate-950 border-b border-slate-300 dark:border-slate-800 gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              onClick={() => {
                setActiveTabId(tab.id);
                setInputUrl(tab.url);
              }}
              className={`group flex items-center max-w-[200px] min-w-[120px] px-3 py-1.5 text-xs font-medium rounded-t-md cursor-pointer select-none transition-colors border-t border-x ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-800 shadow-sm'
                  : 'bg-slate-300/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 border-transparent hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <span className="truncate flex-1">{tab.title || 'Untitled'}</span>
              {tabs.length > 1 && (
                <button
                  type="button"
                  aria-label="Close tab"
                  onClick={(e) => handleCloseTab(tab.id, e)}
                  className="ml-2 opacity-0 group-hover:opacity-100 hover:text-red-500 rounded p-0.5 transition-opacity"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          aria-label="New tab"
          onClick={handleAddTab}
          className="p-1.5 rounded-md hover:bg-slate-300 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors ml-1"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      {/* Navigation & Address Bar */}
      <div className="flex items-center px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 gap-2">
        {/* Back Button */}
        <button
          type="button"
          aria-label="Back"
          onClick={handleBack}
          disabled={historyIndex <= 0}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Forward Button */}
        <button
          type="button"
          aria-label="Forward"
          onClick={handleForward}
          disabled={historyIndex >= historyStack.length - 1}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>

        {/* Reload Button */}
        <button
          type="button"
          aria-label="Reload"
          onClick={handleReload}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </button>

        {/* Address Input Container */}
        <div className="flex-1 flex items-center bg-slate-100 dark:bg-slate-800 rounded-full px-3 py-1 border border-slate-200 dark:border-slate-700 focus-within:border-primary-500 transition-all">
          {/* Security Badge */}
          <span
            data-testid="browser-security-badge"
            title={isHttps ? 'Secure Connection (HTTPS)' : 'Insecure Connection'}
            className="mr-2 flex items-center text-xs"
          >
            {isHttps ? (
              <svg className="w-3.5 h-3.5 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                  clipRule="evenodd"
                />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 1.944A11.954 11.954 0 012.166 5C2.056 5.649 2 6.319 2 7c0 5.225 3.34 9.67 8 11.317C14.66 16.67 18 12.225 18 7c0-.682-.057-1.35-.166-2.001A11.954 11.954 0 0110 1.944zM11 14a1 1 0 11-2 0 1 1 0 012 0zm0-7a1 1 0 10-2 0v4a1 1 0 102 0V7z"
                  clipRule="evenodd"
                />
              </svg>
            )}
          </span>

          <input
            type="text"
            data-testid="browser-address-input"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search or enter web address"
            className="flex-1 bg-transparent text-xs text-slate-800 dark:text-slate-200 outline-none"
          />

          {/* Bookmark Button */}
          <button
            type="button"
            aria-label="Bookmark this page"
            onClick={handleToggleBookmark}
            className="p-1 hover:text-amber-500 text-slate-400 dark:text-slate-500"
          >
            <svg
              className={`w-3.5 h-3.5 ${starredUrls.has(activeTab.url) ? 'text-amber-400 fill-current' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
              />
            </svg>
          </button>
        </div>

        {/* Pop-out / External Window Button */}
        <button
          type="button"
          aria-label="Open in external browser"
          onClick={handleOpenExternal}
          title="Open in default browser"
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
        </button>
      </div>

      {/* Bookmarks Bar */}
      {bookmarks.length > 0 && (
        <div className="flex items-center px-3 py-1 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800/80 gap-2 overflow-x-auto text-[11px]">
          {bookmarks.map((b) => (
            <button
              key={b.url}
              type="button"
              onClick={() => navigateTo(b.url)}
              className="px-2 py-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-1.5 truncate"
            >
              <svg className="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                />
              </svg>
              <span>{b.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Embedded Web View Canvas */}
      <div className="relative flex-1 w-full h-full bg-white dark:bg-slate-900">
        <iframe
          key={iframeKey}
          ref={iframeRef}
          src={activeTab.url}
          title={activeTab.title}
          sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-downloads"
          className="w-full h-full border-none"
        />
      </div>
    </div>
  );
};
