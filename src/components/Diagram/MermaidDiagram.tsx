import React, { useState, useEffect, useRef, useId } from 'react';
import { Button } from '../Button';
import { Badge } from '../Badge';
import { CodeHighlight } from '../CodeHighlight/CodeHighlight';
import { showToast } from '../Toast';
import {
  Workflow,
  Code,
  Eye,
  Copy,
  Check,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  AlertTriangle,
  Layers,
} from 'lucide-react';

export interface MermaidDiagramProps {
  /** Raw Mermaid chart definition code */
  chart: string;
  /** Optional custom title or caption */
  title?: string;
  /** Optional class name */
  className?: string;
  /** Default view mode: 'diagram' or 'code' */
  defaultView?: 'diagram' | 'code';
}

// Global cached promise for loading Mermaid
let mermaidPromise: Promise<any> | null = null;

async function getMermaidInstance(): Promise<any> {
  if (typeof window === 'undefined') return null;
  if ((window as any).mermaid) return (window as any).mermaid;

  if (!mermaidPromise) {
    mermaidPromise = (async () => {
      try {
        // First try local dynamic import
        const m = await import('mermaid');
        return m.default || m;
      } catch (err) {
        // Fallback to CDN script if local resolution fails
        if (typeof document !== 'undefined') {
          return new Promise((resolve, reject) => {
            const existing = document.getElementById('mermaid-cdn-script');
            if (existing) {
              if ((window as any).mermaid) {
                resolve((window as any).mermaid);
              } else {
                existing.addEventListener('load', () => resolve((window as any).mermaid));
                existing.addEventListener('error', () => reject(new Error('Failed to load Mermaid from CDN')));
              }
              return;
            }
            const script = document.createElement('script');
            script.id = 'mermaid-cdn-script';
            script.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
            script.async = true;
            script.onload = () => resolve((window as any).mermaid);
            script.onerror = () => reject(new Error('Failed to load Mermaid from CDN'));
            document.head.appendChild(script);
          });
        }
        throw err;
      }
    })();
  }

  return mermaidPromise;
}

/** Detects diagram type for user-friendly badge display */
function detectDiagramType(code: string): string {
  const trimmed = code.trim().toLowerCase();
  if (trimmed.startsWith('flowchart') || trimmed.startsWith('graph')) return 'Flowchart';
  if (trimmed.startsWith('sequencediagram')) return 'Sequence Diagram';
  if (trimmed.startsWith('classdiagram')) return 'Class Diagram';
  if (trimmed.startsWith('statediagram')) return 'State Diagram';
  if (trimmed.startsWith('erdiagram')) return 'ER Diagram';
  if (trimmed.startsWith('gantt')) return 'Gantt Chart';
  if (trimmed.startsWith('pie')) return 'Pie Chart';
  if (trimmed.startsWith('journey')) return 'User Journey';
  if (trimmed.startsWith('gitgraph')) return 'Git Graph';
  if (trimmed.startsWith('mindmap')) return 'Mindmap';
  if (trimmed.startsWith('timeline')) return 'Timeline';
  return 'Architecture Diagram';
}

export const MermaidDiagram: React.FC<MermaidDiagramProps> = ({
  chart,
  title,
  className = '',
  defaultView = 'diagram',
}) => {
  const rawId = useId();
  const cleanId = rawId.replace(/[^a-zA-Z0-9_-]/g, 'm');
  const [svgContent, setSvgContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'diagram' | 'code'>(defaultView);
  const [copied, setCopied] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(100);
  const containerRef = useRef<HTMLDivElement>(null);

  const cleanChart = chart.trim();
  const diagramType = detectDiagramType(cleanChart);

  const renderDiagram = async () => {
    if (!cleanChart) return;
    setLoading(true);
    setError(null);

    try {
      const mermaid = await getMermaidInstance();
      if (!mermaid) {
        throw new Error('Mermaid renderer is not available in this environment');
      }

      const isDark =
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('dark');

      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'loose',
        fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        theme: isDark ? 'dark' : 'default',
        themeVariables: isDark
          ? {
              darkMode: true,
              background: 'transparent',
              primaryColor: '#6366f1',
              primaryTextColor: '#f8fafc',
              primaryBorderColor: '#818cf8',
              lineColor: '#94a3b8',
              secondaryColor: '#1e293b',
              tertiaryColor: '#0f172a',
              mainBkg: '#1e293b',
              nodeBorder: '#6366f1',
              nodeTextColor: '#f8fafc',
              titleColor: '#f1f5f9',
              edgeLabelBackground: '#0f172a',
              actorBkg: '#1e293b',
              actorBorder: '#6366f1',
              actorTextColor: '#f8fafc',
              signalColor: '#cbd5e1',
              signalTextColor: '#f8fafc',
              labelBoxBkgColor: '#1e293b',
              labelBoxBorderColor: '#475569',
              labelTextColor: '#f8fafc',
              loopTextColor: '#f8fafc',
              noteBkgColor: '#1e293b',
              noteBorderColor: '#6366f1',
              noteTextColor: '#f8fafc',
            }
          : {
              darkMode: false,
              background: 'transparent',
              primaryColor: '#4f46e5',
              primaryTextColor: '#0f172a',
              primaryBorderColor: '#6366f1',
              lineColor: '#64748b',
              secondaryColor: '#f8fafc',
              tertiaryColor: '#ffffff',
              mainBkg: '#ffffff',
              nodeBorder: '#4f46e5',
              nodeTextColor: '#0f172a',
              titleColor: '#0f172a',
              edgeLabelBackground: '#ffffff',
              actorBkg: '#f8fafc',
              actorBorder: '#4f46e5',
              actorTextColor: '#0f172a',
              signalColor: '#475569',
              signalTextColor: '#0f172a',
              labelBoxBkgColor: '#ffffff',
              labelBoxBorderColor: '#cbd5e1',
              labelTextColor: '#0f172a',
              loopTextColor: '#0f172a',
              noteBkgColor: '#f8fafc',
              noteBorderColor: '#4f46e5',
              noteTextColor: '#0f172a',
            },
      });

      const uniqueRenderId = `mermaid-svg-${cleanId}-${Math.random().toString(36).substring(2, 8)}`;
      const result = await mermaid.render(uniqueRenderId, cleanChart);
      const rawSvg = typeof result === 'string' ? result : result.svg;

      // Clean up temporary DOM artifacts if mermaid created any
      if (typeof document !== 'undefined') {
        const strayEl = document.getElementById(`d${uniqueRenderId}`);
        if (strayEl) strayEl.remove();
      }

      setSvgContent(rawSvg);
    } catch (err: any) {
      console.warn('[MermaidDiagram] Rendering warning/error:', err);
      setError(err?.message || 'Unable to render Mermaid diagram.');
      // Auto-fallback to code view if rendering fails so users see content
      setViewMode('code');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    renderDiagram();

    // Re-render when dark mode toggles on documentElement
    if (typeof document !== 'undefined') {
      const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.type === 'attributes' && m.attributeName === 'class') {
            renderDiagram();
          }
        }
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });
      return () => observer.disconnect();
    }
  }, [cleanChart]);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(cleanChart);
      setCopied(true);
      showToast.success('Mermaid diagram code copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 15, 175));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 15, 60));
  const handleZoomReset = () => setZoom(100);

  return (
    <div
      className={`relative my-6 not-prose rounded-xl border border-border bg-card/60 dark:bg-card/40 backdrop-blur-xs shadow-xs overflow-hidden transition-all ${className}`}
    >
      {/* Top Header / Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-muted/40 border-b border-border text-xs sm:text-sm">
        <div className="flex items-center gap-2">
          <Workflow className="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0" />
          <span className="font-semibold text-foreground tracking-tight">
            {title || diagramType}
          </span>
          <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider py-0 px-1.5 border-border">
            Interactive
          </Badge>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 ml-auto">
          {/* Zoom Controls (only shown in diagram view) */}
          {viewMode === 'diagram' && !error && (
            <div className="flex items-center gap-0.5 border-r border-border pr-1 sm:pr-2 mr-0.5 sm:mr-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomOut}
                disabled={zoom <= 60}
                className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </Button>
              <button
                type="button"
                onClick={handleZoomReset}
                className="px-1.5 py-0.5 text-[11px] font-mono text-muted-foreground hover:text-foreground hover:bg-muted rounded"
                title="Reset Zoom"
              >
                {zoom}%
              </button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomIn}
                disabled={zoom >= 175}
                className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </Button>
              {zoom !== 100 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleZoomReset}
                  className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                  title="Reset to 100%"
                >
                  <RotateCcw className="w-3 h-3" />
                </Button>
              )}
            </div>
          )}

          {/* Toggle View Mode */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode(viewMode === 'diagram' ? 'code' : 'diagram')}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5"
            title={viewMode === 'diagram' ? 'View Mermaid Source DSL' : 'View Visual Diagram'}
          >
            {viewMode === 'diagram' ? (
              <>
                <Code className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Source</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Diagram</span>
              </>
            )}
          </Button>

          {/* Copy Code */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5"
            title="Copy Diagram DSL"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="hidden sm:inline text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main Container Area */}
      <div className="p-4 sm:p-6">
        {error && (
          <div className="mb-4 flex items-center gap-2 p-3 text-xs rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <strong>Diagram Rendering Warning:</strong> {error}
            </div>
          </div>
        )}

        {viewMode === 'diagram' && !error ? (
          loading ? (
            <div className="flex items-center justify-center min-h-[140px] text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                <span>Rendering {diagramType}...</span>
              </div>
            </div>
          ) : (
            <div
              ref={containerRef}
              className="w-full overflow-x-auto overflow-y-hidden flex items-center justify-center py-2 transition-transform duration-150"
              style={{
                transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
                transformOrigin: 'top center',
              }}
            >
              <div
                className="mermaid-svg-container max-w-full [&>svg]:max-w-full [&>svg]:h-auto [&>svg]:mx-auto"
                dangerouslySetInnerHTML={{ __html: svgContent }}
              />
            </div>
          )
        ) : (
          <div className="relative">
            <CodeHighlight code={cleanChart} language="markdown" />
          </div>
        )}
      </div>
    </div>
  );
};

MermaidDiagram.displayName = 'MermaidDiagram';
