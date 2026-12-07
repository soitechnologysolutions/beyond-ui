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
  Maximize2,
  Minimize2,
  Download,
  X,
  Move,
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
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fullscreenZoom, setFullscreenZoom] = useState<number>(100);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const fullscreenCanvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    isDragging: boolean;
    startX: number;
    startY: number;
    initialPanX: number;
    initialPanY: number;
  }>({
    isDragging: false,
    startX: 0,
    startY: 0,
    initialPanX: 0,
    initialPanY: 0,
  });
  const touchRef = useRef<{
    startX: number;
    startY: number;
    initialPanX: number;
    initialPanY: number;
  }>({
    startX: 0,
    startY: 0,
    initialPanX: 0,
    initialPanY: 0,
  });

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

  // Lock body scroll and register keyboard navigation when in fullscreen mode
  useEffect(() => {
    if (!isFullscreen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      } else if (e.key === '+' || e.key === '=') {
        setFullscreenZoom((prev) => Math.min(prev + 20, 300));
      } else if (e.key === '-') {
        setFullscreenZoom((prev) => Math.max(prev - 20, 30));
      } else if (e.key === '0') {
        setFullscreenZoom(100);
        setPan({ x: 0, y: 0 });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(cleanChart);
      setCopied(true);
      showToast.success('Mermaid diagram code copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadSvg = () => {
    if (!svgContent || typeof document === 'undefined') return;
    try {
      const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const filename = `${(title || diagramType).toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'diagram'}.svg`;
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast.success(`Diagram exported as ${filename}`);
    } catch (err: any) {
      showToast.error('Failed to export diagram SVG.');
    }
  };

  const handleOpenFullscreen = () => {
    setIsFullscreen(true);
    setFullscreenZoom(100);
    setPan({ x: 0, y: 0 });
  };

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 15, 175));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 15, 60));
  const handleZoomReset = () => setZoom(100);

  const handleFullscreenZoomIn = () => setFullscreenZoom((prev) => Math.min(prev + 20, 300));
  const handleFullscreenZoomOut = () => setFullscreenZoom((prev) => Math.max(prev - 20, 30));
  const handleResetFullscreen = () => {
    setFullscreenZoom(100);
    setPan({ x: 0, y: 0 });
  };

  // Drag handlers for fullscreen canvas
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setIsDragging(true);
    dragRef.current = {
      isDragging: true,
      startX: e.clientX,
      startY: e.clientY,
      initialPanX: pan.x,
      initialPanY: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current.isDragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: dragRef.current.initialPanX + dx,
      y: dragRef.current.initialPanY + dy,
    });
  };

  const handleMouseUp = () => {
    dragRef.current.isDragging = false;
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      setIsDragging(true);
      touchRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        initialPanX: pan.x,
        initialPanY: pan.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const dx = touch.clientX - touchRef.current.startX;
      const dy = touch.clientY - touchRef.current.startY;
      setPan({
        x: touchRef.current.initialPanX + dx,
        y: touchRef.current.initialPanY + dy,
      });
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomDelta = e.deltaY < 0 ? 10 : -10;
    setFullscreenZoom((prev) => Math.min(Math.max(prev + zoomDelta, 30), 300));
  };

  return (
    <>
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

            {/* Fullscreen Button */}
            {viewMode === 'diagram' && !error && !loading && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleOpenFullscreen}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5"
                title="Expand Fullscreen View"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Fullscreen</span>
              </Button>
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

      {/* Fullscreen View Modal Overlay */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-background/98 dark:bg-background/98 backdrop-blur-md text-foreground select-none"
          role="dialog"
          aria-modal="true"
          aria-label={title || `${diagramType} Fullscreen View`}
        >
          {/* Fullscreen Top Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-border bg-card/80 dark:bg-card/80 shadow-xs">
            {/* Diagram Title & Badges */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-1.5 rounded-lg bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 border border-primary-200/50 dark:border-primary-800/50">
                <Workflow className="w-4 h-4 shrink-0" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-semibold text-foreground truncate">
                    {title || diagramType}
                  </h3>
                  <Badge variant="outline" className="text-[10px] uppercase font-bold py-0 px-1.5 border-border shrink-0">
                    Fullscreen
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground hidden sm:block">
                  Scroll wheel or click &amp; drag to navigate canvas • Press Esc to exit
                </p>
              </div>
            </div>

            {/* Fullscreen Controls Toolbar */}
            <div className="flex items-center gap-1 sm:gap-2 ml-auto">
              {/* Zoom Controls */}
              <div className="flex items-center gap-0.5 sm:gap-1 bg-muted/60 dark:bg-muted/40 rounded-lg p-0.5 border border-border">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleFullscreenZoomOut}
                  disabled={fullscreenZoom <= 30}
                  className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                  title="Zoom Out (-)"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </Button>
                <button
                  type="button"
                  onClick={handleResetFullscreen}
                  className="px-2 py-0.5 text-xs font-mono font-medium text-foreground hover:bg-background/80 rounded transition-colors"
                  title="Reset Zoom & Position (0)"
                >
                  {fullscreenZoom}%
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleFullscreenZoomIn}
                  disabled={fullscreenZoom >= 300}
                  className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                  title="Zoom In (+)"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFullscreen}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 border-l border-border ml-0.5"
                  title="Fit to screen & reset pan (0)"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden md:inline">Reset</span>
                </Button>
              </div>

              {/* Download / Export SVG Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadSvg}
                className="h-8 px-2.5 text-xs flex items-center gap-1.5 border-border shadow-xs"
                title="Download SVG vector diagram"
              >
                <Download className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                <span className="hidden sm:inline">Export SVG</span>
              </Button>

              {/* Copy Code */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5"
                title="Copy Mermaid source DSL"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="hidden sm:inline text-emerald-600 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Copy DSL</span>
                  </>
                )}
              </Button>

              {/* Close / Exit Fullscreen Button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsFullscreen(false)}
                className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground rounded-lg ml-1 hover:bg-destructive/10 hover:text-destructive transition-colors"
                title="Close Fullscreen (Esc)"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Interactive Pan & Zoom Canvas */}
          <div
            ref={fullscreenCanvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onWheel={handleWheel}
            className={`flex-1 relative overflow-hidden flex items-center justify-center p-4 sm:p-8 select-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            } bg-radial from-muted/20 to-background`}
            style={{ touchAction: 'none' }}
          >
            {/* Grid background dots for visual scale */}
            <div
              className="absolute inset-0 pointer-events-none opacity-20 dark:opacity-10"
              style={{
                backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />

            {/* Diagram Content wrapper with transform */}
            <div
              className="relative transition-transform duration-75 origin-center inline-block"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${fullscreenZoom / 100})`,
                transformOrigin: 'center center',
              }}
            >
              <div
                className="mermaid-fullscreen-svg [&>svg]:max-w-none [&>svg]:h-auto [&>svg]:drop-shadow-sm"
                dangerouslySetInnerHTML={{ __html: svgContent }}
              />
            </div>

            {/* Bottom floating hint */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-card/90 dark:bg-card/90 border border-border shadow-md text-[11px] text-muted-foreground pointer-events-none flex items-center gap-2">
              <Move className="w-3 h-3 text-primary-500" />
              <span>Drag to pan canvas • Pinch or scroll to zoom</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

MermaidDiagram.displayName = 'MermaidDiagram';
