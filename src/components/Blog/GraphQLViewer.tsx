import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Play,
  Copy,
  Check,
  Terminal,
  Code2,
  Braces,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Clock,
  Shield,
  WrapText,
  Columns,
  Layers,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { Button } from '../Button';
import { Badge } from '../Badge';
import { CodeHighlight } from '../CodeHighlight/CodeHighlight';
import { showToast } from '../Toast';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import {
  useGraphQLViewer,
  type GraphQLOperationType,
} from './hooks/useGraphQLViewer';

export interface GraphQLViewerProps {
  /** Raw GraphQL query, mutation, subscription, or SDL schema */
  code: string;
  /** Optional custom title or operation name */
  title?: string;
  /** Custom endpoint URL (e.g. `${apiBaseUrl}/graphql` or `/graphql`) */
  endpoint?: string;
  /** Default active tab */
  defaultTab?: 'query' | 'variables' | 'headers' | 'response' | 'curl';
  /** Whether to allow executing the query live against the endpoint */
  allowExecute?: boolean;
  /** Optional custom headers to send with the request */
  headers?: Record<string, string>;
  /** Optional custom variables JSON string or object */
  initialVariables?: string | Record<string, any>;
  /** Optional custom mock response for offline/documentation previews */
  mockResponse?: Record<string, any>;
  /** Optional CSS class name */
  className?: string;
  /** Optional media resolution helper */
  resolveMediaUrl?: (url?: string) => string;
}

export type GraphQLTabType = 'query' | 'variables' | 'headers' | 'response' | 'curl';

export const GraphQLViewer: React.FC<GraphQLViewerProps> = ({
  code,
  title,
  endpoint = '/graphql',
  defaultTab = 'query',
  allowExecute = true,
  headers: customHeaders,
  initialVariables,
  mockResponse,
  className = '',
}) => {
  const { isBelow, isAbove } = useBreakpoint();
  const isMobile = isBelow('md');

  const {
    metadata,
    variablesText,
    setVariablesText,
    variablesError,
    headers,
    isRunning,
    response,
    responseStatus,
    responseLatency,
    responseSource,
    runQuery,
    copiedTab,
    copyToClipboard,
    curlCommand,
  } = useGraphQLViewer({
    code,
    title,
    endpoint,
    initialVariables,
    headers: customHeaders,
    mockResponse,
  });

  const [activeTab, setActiveTab] = useState<GraphQLTabType>(defaultTab);
  const [wrapLines, setWrapLines] = useState<boolean>(true);
  const [showLineNumbers, setShowLineNumbers] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [desktopLayout, setDesktopLayout] = useState<'tabbed' | 'split'>('tabbed');

  // Badge styling according to GraphQL operation type
  const operationBadgeConfig = useMemo(() => {
    switch (metadata.operationType) {
      case 'MUTATION':
        return {
          label: 'MUTATION',
          className:
            'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
        };
      case 'SUBSCRIPTION':
        return {
          label: 'SUBSCRIPTION',
          className:
            'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30',
        };
      case 'SCHEMA':
        return {
          label: 'SCHEMA',
          className:
            'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
        };
      case 'QUERY':
      default:
        return {
          label: 'QUERY',
          className:
            'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30',
        };
    }
  }, [metadata.operationType]);

  // Response text formatted as indented JSON string
  const formattedResponseText = useMemo(() => {
    if (!response) return '';
    try {
      return JSON.stringify(response, null, 2);
    } catch {
      return String(response);
    }
  }, [response]);

  // Headers text formatted as indented JSON string
  const formattedHeadersText = useMemo(() => {
    try {
      return JSON.stringify(headers, null, 2);
    } catch {
      return String(headers);
    }
  }, [headers]);

  // Handle Run and auto-navigate to response tab on mobile/tabbed mode
  const handleExecute = useCallback(async () => {
    await runQuery();
    if (desktopLayout === 'tabbed' || isMobile) {
      setActiveTab('response');
    }
    showToast.success('GraphQL operation executed');
  }, [runQuery, desktopLayout, isMobile]);

  // Keyboard shortcut: Ctrl+Enter or Cmd+Enter to execute query
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        if (allowExecute && !isRunning) {
          e.preventDefault();
          handleExecute();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [allowExecute, isRunning, handleExecute]);

  // Copy active tab content
  const handleCopyCurrent = useCallback(() => {
    let contentToCopy = metadata.cleanCode;
    let label = 'Query';

    if (activeTab === 'variables') {
      contentToCopy = variablesText;
      label = 'Variables';
    } else if (activeTab === 'headers') {
      contentToCopy = formattedHeadersText;
      label = 'Headers';
    } else if (activeTab === 'response') {
      contentToCopy = formattedResponseText || 'No response data';
      label = 'Response';
    } else if (activeTab === 'curl') {
      contentToCopy = curlCommand;
      label = 'cURL command';
    }

    copyToClipboard(contentToCopy, activeTab);
    showToast.success(`${label} copied to clipboard!`);
  }, [
    activeTab,
    metadata.cleanCode,
    variablesText,
    formattedHeadersText,
    formattedResponseText,
    curlCommand,
    copyToClipboard,
  ]);

  // Tab definitions
  const tabs = useMemo(() => {
    const list: Array<{
      id: GraphQLTabType;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: string | number;
    }> = [
      { id: 'query', label: 'Operation', icon: Code2 },
      {
        id: 'variables',
        label: 'Variables',
        icon: Braces,
        badge: metadata.hasVariables ? 'Active' : undefined,
      },
      { id: 'headers', label: 'Headers', icon: Shield },
      {
        id: 'response',
        label: 'Response',
        icon: Play,
        badge: responseStatus ? `${responseStatus} OK` : undefined,
      },
      { id: 'curl', label: 'cURL', icon: Terminal },
    ];
    return list;
  }, [metadata.hasVariables, responseStatus]);

  // Viewer Body Content
  const renderTabContent = (tab: GraphQLTabType) => {
    switch (tab) {
      case 'query':
        return (
          <div className="relative">
            <CodeHighlight
              code={metadata.cleanCode}
              language="graphql"
              wrapLongLines={wrapLines}
              showLineNumbers={showLineNumbers}
              className="text-xs sm:text-sm font-mono leading-relaxed"
            />
          </div>
        );

      case 'variables':
        return (
          <div className="p-3 sm:p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Query Variables (JSON)</span>
              {variablesError && (
                <span className="text-destructive flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {variablesError}
                </span>
              )}
            </div>
            <textarea
              value={variablesText}
              onChange={(e) => setVariablesText(e.target.value)}
              placeholder='{\n  "slug": "article-slug"\n}'
              rows={8}
              className="w-full rounded-lg bg-muted/40 border border-border p-3 font-mono text-xs sm:text-sm text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary-500/40 resize-y"
              aria-label="GraphQL Variables JSON"
            />
          </div>
        );

      case 'headers':
        return (
          <div className="relative">
            <CodeHighlight
              code={formattedHeadersText}
              language="json"
              wrapLongLines={wrapLines}
              showLineNumbers={showLineNumbers}
              className="text-xs sm:text-sm font-mono leading-relaxed"
            />
          </div>
        );

      case 'response':
        if (!response && !isRunning) {
          return (
            <div className="p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center">
                <Play className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <p className="text-sm font-medium text-foreground">
                No response yet
              </p>
              <p className="text-xs text-muted-foreground max-w-sm">
                Tap <strong>Run Operation</strong> above to execute this query
                against the Zenora GraphQL API and inspect the live JSON payload.
              </p>
              {allowExecute && (
                <Button
                  size="sm"
                  onClick={handleExecute}
                  disabled={isRunning}
                  className="mt-2 text-xs font-semibold"
                >
                  <Play className="w-3.5 h-3.5 mr-1.5" />
                  Execute Query Now
                </Button>
              )}
            </div>
          );
        }

        if (isRunning) {
          return (
            <div className="p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs sm:text-sm font-medium text-foreground">
                Executing GraphQL operation...
              </p>
            </div>
          );
        }

        return (
          <div className="relative space-y-2">
            {/* Response Meta Header */}
            <div className="px-3 py-1.5 bg-muted/60 border-b border-border/50 flex flex-wrap items-center justify-between text-[11px] text-muted-foreground gap-2">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Status: {responseStatus || 200} OK
                </span>
                {responseLatency && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {responseLatency}ms
                  </span>
                )}
              </div>
              <span className="text-[10px] uppercase font-mono tracking-wider px-1.5 py-0.5 rounded bg-background/80 border border-border">
                {responseSource === 'network' ? 'Live API' : 'Simulated Response'}
              </span>
            </div>
            <CodeHighlight
              code={formattedResponseText}
              language="json"
              wrapLongLines={wrapLines}
              showLineNumbers={showLineNumbers}
              className="text-xs sm:text-sm font-mono leading-relaxed"
            />
          </div>
        );

      case 'curl':
        return (
          <div className="relative">
            <CodeHighlight
              code={curlCommand}
              language="bash"
              wrapLongLines={wrapLines}
              showLineNumbers={false}
              className="text-xs sm:text-sm font-mono leading-relaxed"
            />
          </div>
        );
    }
  };

  return (
    <>
      <div
        className={`group/graphql relative my-6 not-prose rounded-2xl border border-border bg-card dark:bg-gray-900 shadow-sm overflow-hidden transition-all ${className}`.trim()}
      >
        {/* Header Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-muted/40 dark:bg-gray-800/40 border-b border-border text-xs sm:text-sm">
          {/* Title & Operation Badge */}
          <div className="flex items-center gap-2 min-w-0">
            <Badge
              variant="outline"
              className={`text-[10px] font-bold tracking-wider py-0.5 px-2 rounded-md ${operationBadgeConfig.className}`}
            >
              {operationBadgeConfig.label}
            </Badge>
            <span className="font-semibold text-foreground tracking-tight truncate max-w-[150px] sm:max-w-xs md:max-w-sm">
              {metadata.operationName}
            </span>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-1 sm:gap-1.5 ml-auto">
            {/* Run Button (touch-friendly primary action) */}
            {allowExecute && metadata.operationType !== 'SCHEMA' && (
              <Button
                size="sm"
                onClick={handleExecute}
                disabled={isRunning}
                className="h-8 min-h-[34px] sm:h-7 px-2.5 sm:px-3 text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white flex items-center gap-1.5 shadow-xs transition-colors"
                title="Execute Query (Ctrl/Cmd + Enter)"
              >
                {isRunning ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>Run</span>
              </Button>
            )}

            {/* Quick Copy Button (always visible on mobile, NOT hidden behind hover) */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyCurrent}
              className="h-8 min-h-[34px] sm:h-7 px-2.5 text-xs text-foreground bg-background/80 hover:bg-background border-border flex items-center gap-1.5 shadow-2xs transition-colors"
              title={`Copy active ${activeTab} to clipboard`}
              aria-label={`Copy active ${activeTab}`}
            >
              {copiedTab === activeTab ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-600 dark:text-emerald-400 hidden sm:inline">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </Button>

            {/* Word Wrap Toggle (essential for mobile viewports) */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setWrapLines((prev) => !prev)}
              className={`h-8 w-8 sm:h-7 sm:w-7 p-0 ${
                wrapLines
                  ? 'text-primary-600 dark:text-primary-400 bg-primary-500/10'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              title={wrapLines ? 'Word wrap enabled' : 'Word wrap disabled (scroll horizontally)'}
              aria-label="Toggle word wrap"
            >
              <WrapText className="w-3.5 h-3.5" />
            </Button>

            {/* Desktop Split / Tabbed View Toggle (only shown on md and above) */}
            {isAbove('md') && metadata.operationType !== 'SCHEMA' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setDesktopLayout((prev) => (prev === 'tabbed' ? 'split' : 'tabbed'))
                }
                className={`h-7 px-2 text-xs flex items-center gap-1 ${
                  desktopLayout === 'split'
                    ? 'text-primary-600 dark:text-primary-400 bg-primary-500/10'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title={desktopLayout === 'split' ? 'Switch to tabbed view' : 'Switch to split side-by-side view'}
              >
                {desktopLayout === 'split' ? (
                  <>
                    <Layers className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">Tabs</span>
                  </>
                ) : (
                  <>
                    <Columns className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">Split</span>
                  </>
                )}
              </Button>
            )}

            {/* Fullscreen Expand Modal */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsFullscreen(true)}
              className="h-8 w-8 sm:h-7 sm:w-7 p-0 text-muted-foreground hover:text-foreground"
              title="Expand Fullscreen Explorer"
              aria-label="Expand Fullscreen Explorer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Tab Selection Bar (Responsive Touch-Scrollable Segmented Control on Mobile) */}
        {desktopLayout === 'tabbed' || isMobile ? (
          <div className="flex items-center gap-1 px-3 sm:px-4 py-2 bg-muted/20 dark:bg-gray-800/20 border-b border-border overflow-x-auto no-scrollbar scroll-smooth">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-all ${
                    isActive
                      ? 'bg-background dark:bg-gray-800 text-foreground shadow-2xs border border-border/80'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                  }`}
                  aria-selected={isActive}
                  role="tab"
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-primary-600 dark:text-primary-400' : ''}`} />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                        isActive
                          ? 'bg-primary-500/15 text-primary-600 dark:text-primary-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Viewer Content Body */}
        {desktopLayout === 'split' && !isMobile && metadata.operationType !== 'SCHEMA' ? (
          /* Desktop Split View: Operation + Variables on Left, Response on Right */
          <div className="grid grid-cols-2 divide-x divide-border bg-card dark:bg-gray-900 min-h-[300px]">
            {/* Left Pane: Query / Variables */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between px-3 py-1.5 bg-muted/30 border-b border-border text-xs font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Code2 className="w-3.5 h-3.5 text-primary-600" />
                  <span>Query Definition</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(metadata.cleanCode, 'split-query')}
                  className="p-1 hover:text-foreground rounded"
                  title="Copy Query"
                >
                  {copiedTab === 'split-query' ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
              <div className="flex-1 overflow-auto max-h-[460px]">
                <CodeHighlight
                  code={metadata.cleanCode}
                  language="graphql"
                  wrapLongLines={wrapLines}
                  showLineNumbers={showLineNumbers}
                  className="text-xs font-mono"
                />
              </div>
              {metadata.hasVariables && (
                <div className="border-t border-border p-3 bg-muted/10">
                  <span className="text-[11px] font-semibold text-muted-foreground block mb-1">
                    Variables
                  </span>
                  <CodeHighlight
                    code={variablesText}
                    language="json"
                    wrapLongLines={true}
                    className="text-xs font-mono max-h-[140px]"
                  />
                </div>
              )}
            </div>

            {/* Right Pane: Live Response */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between px-3 py-1.5 bg-muted/30 border-b border-border text-xs font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Play className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Response</span>
                  {responseStatus && (
                    <Badge variant="outline" className="text-[10px] py-0 px-1 text-emerald-600 border-emerald-500/30">
                      {responseStatus} OK
                    </Badge>
                  )}
                </div>
                {response && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(formattedResponseText, 'split-res')}
                    className="p-1 hover:text-foreground rounded"
                    title="Copy Response"
                  >
                    {copiedTab === 'split-res' ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>
              <div className="flex-1 overflow-auto max-h-[460px]">
                {renderTabContent('response')}
              </div>
            </div>
          </div>
        ) : (
          /* Tabbed View (Mobile-First & Compact) */
          <div className="bg-card dark:bg-gray-900 overflow-x-auto min-h-[200px]">
            {renderTabContent(activeTab)}
          </div>
        )}

        {/* Mobile Footer Status Bar (Shows endpoint or keyboard hint) */}
        <div className="flex items-center justify-between px-3 sm:px-4 py-1.5 bg-muted/30 border-t border-border text-[11px] text-muted-foreground">
          <div className="flex items-center gap-1.5 truncate max-w-[240px] sm:max-w-md">
            <Sparkles className="w-3 h-3 text-primary-500 shrink-0" />
            <span className="truncate font-mono">{endpoint}</span>
          </div>
          <div className="hidden sm:flex items-center gap-2 shrink-0 text-[10px]">
            <span>Run: <kbd className="px-1 py-0.5 rounded bg-muted border border-border font-mono">⌘+Enter</kbd></span>
          </div>
        </div>
      </div>

      {/* Interactive Fullscreen Responsive Modal */}
      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="GraphQL Explorer Fullscreen View"
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setIsFullscreen(false)}
        >
          <div
            className="relative w-full max-w-5xl h-[92vh] max-h-[850px] bg-card dark:bg-gray-900 border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Topbar */}
            <div className="flex items-center justify-between px-4 py-3 bg-muted/40 border-b border-border shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <Badge
                  variant="outline"
                  className={`text-[10px] font-bold tracking-wider py-0.5 px-2 rounded-md ${operationBadgeConfig.className}`}
                >
                  {operationBadgeConfig.label}
                </Badge>
                <h3 className="font-bold text-foreground text-sm sm:text-base truncate">
                  {metadata.operationName}
                </h3>
              </div>

              <div className="flex items-center gap-1.5">
                {allowExecute && metadata.operationType !== 'SCHEMA' && (
                  <Button
                    size="sm"
                    onClick={handleExecute}
                    disabled={isRunning}
                    className="h-8 px-3 text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white flex items-center gap-1.5 shadow-xs"
                  >
                    {isRunning ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                    <span>Run Query</span>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsFullscreen(false)}
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                  title="Close Fullscreen View"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Modal Tab Bar */}
            <div className="flex items-center gap-1 px-4 py-2 bg-muted/20 border-b border-border overflow-x-auto no-scrollbar shrink-0">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-all ${
                      isActive
                        ? 'bg-background dark:bg-gray-800 text-foreground shadow-2xs border border-border/80'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-primary-600' : ''}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Modal Body Scroll Area */}
            <div className="flex-1 overflow-auto p-2 sm:p-4 bg-background/50">
              {renderTabContent(activeTab)}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-4 py-2 bg-muted/30 border-t border-border text-xs text-muted-foreground shrink-0">
              <span className="font-mono text-[11px] truncate">{endpoint}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyCurrent}
                className="h-7 text-xs flex items-center gap-1.5"
              >
                <Copy className="w-3 h-3" />
                <span>Copy {activeTab}</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

GraphQLViewer.displayName = 'GraphQLViewer';
