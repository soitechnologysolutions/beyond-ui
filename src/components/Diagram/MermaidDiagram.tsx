import React, { useState, useEffect, useRef, useId, useCallback, useMemo } from 'react';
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
  Maximize2,
  Download,
  Image as ImageIcon,
  X,
  Move,
  Maximize,
  Sparkles,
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

// Global in-memory cache for rendered Mermaid SVGs: key = `${isDark ? 'dark' : 'light'}::${normalizedChart}`
const mermaidSvgCache = new Map<string, string>();
const inFlightRenders = new Map<string, Promise<string>>();
const MAX_CACHE_SIZE = 250;

/** Checks if the document currently has dark mode enabled */
export function isCurrentDarkMode(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')
  );
}

/** Computes cache key for a chart and theme mode */
export function getMermaidCacheKey(normalizedChart: string, isDark: boolean): string {
  return `${isDark ? 'dark' : 'light'}::${normalizedChart}`;
}

/** Retrieves a cached Mermaid SVG if present */
export function getCachedMermaidSvg(chart: string, isDark: boolean): string | undefined {
  const normalized = normalizeMermaidChart(chart);
  return mermaidSvgCache.get(getMermaidCacheKey(normalized, isDark));
}

/** Stores a rendered Mermaid SVG in memory cache */
export function setCachedMermaidSvg(chart: string, isDark: boolean, svg: string): void {
  const normalized = normalizeMermaidChart(chart);
  const key = getMermaidCacheKey(normalized, isDark);
  if (mermaidSvgCache.size >= MAX_CACHE_SIZE) {
    const firstKey = mermaidSvgCache.keys().next().value;
    if (firstKey) mermaidSvgCache.delete(firstKey);
  }
  mermaidSvgCache.set(key, svg);
}

/** Clears the in-memory SVG cache and in-flight render queue (useful in testing) */
export function clearMermaidCache(): void {
  mermaidSvgCache.clear();
  inFlightRenders.clear();
}

// Serialized queue for Mermaid rendering to prevent concurrent DOM collision during SVG calculation
let renderQueueTail = Promise.resolve();

function enqueueMermaidRender<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    renderQueueTail = renderQueueTail
      .then(async () => {
        try {
          const result = await fn();
          resolve(result);
        } catch (err) {
          reject(err);
        }
      })
      .catch((err) => {
        console.error('[MermaidDiagram] Queue processing error:', err);
      });
  });
}

/**
 * Pre-renders an array of Mermaid diagrams into the in-memory SVG cache in the background.
 * Uses requestIdleCallback (or setTimeout fallback) so initial page interaction is never blocked.
 */
export function preloadMermaidDiagrams(charts: string[], isDark?: boolean): void {
  if (typeof window === 'undefined' || !Array.isArray(charts) || charts.length === 0) return;
  const dark = isDark !== undefined ? isDark : isCurrentDarkMode();

  const runWarmup = () => {
    charts.forEach((raw) => {
      if (!raw || !raw.trim()) return;
      const normalized = normalizeMermaidChart(raw.trim());
      const cacheKey = getMermaidCacheKey(normalized, dark);
      if (!mermaidSvgCache.has(cacheKey) && !inFlightRenders.has(cacheKey)) {
        renderMermaidSvg(normalized, dark).catch(() => {});
      }
    });
  };

  if (typeof (window as any).requestIdleCallback === 'function') {
    (window as any).requestIdleCallback(runWarmup, { timeout: 1200 });
  } else {
    setTimeout(runWarmup, 80);
  }
}

/**
 * Renders a normalized Mermaid chart definition to an SVG string.
 * Checks and updates the global in-memory cache, and deduplicates in-flight calls.
 */
export async function renderMermaidSvg(normalizedChart: string, isDark: boolean): Promise<string> {
  if (!normalizedChart || !normalizedChart.trim()) return '';

  const cacheKey = getMermaidCacheKey(normalizedChart, isDark);
  const existing = mermaidSvgCache.get(cacheKey);
  if (existing) return existing;

  const inFlight = inFlightRenders.get(cacheKey);
  if (inFlight) return inFlight;

  const renderPromise = enqueueMermaidRender(async () => {
    // Re-check cache after queue turn
    const cachedAfterQueue = mermaidSvgCache.get(cacheKey);
    if (cachedAfterQueue) return cachedAfterQueue;

    const mermaid = await getMermaidInstance();
    if (!mermaid) {
      throw new Error('Mermaid renderer is not available in this environment');
    }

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

    const uniqueRenderId = `mermaid-svg-${Math.random().toString(36).substring(2, 9)}`;
    const result = await mermaid.render(uniqueRenderId, normalizedChart);
    const rawSvg = typeof result === 'string' ? result : result.svg;

    // Clean up temporary DOM artifacts if mermaid created any
    if (typeof document !== 'undefined') {
      const strayEl = document.getElementById(`d${uniqueRenderId}`);
      if (strayEl) strayEl.remove();
    }

    setCachedMermaidSvg(normalizedChart, isDark, rawSvg);
    return rawSvg;
  }).finally(() => {
    inFlightRenders.delete(cacheKey);
  });

  inFlightRenders.set(cacheKey, renderPromise);
  return renderPromise;
}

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

/** Extracts user-defined title from Mermaid comments or frontmatter */
function extractDiagramTitle(code: string): string | null {
  // 1. Frontmatter title: ---\ntitle: "My Diagram"\n---
  const frontmatterMatch = code.match(/^---\s*\n[\s\S]*?title:\s*["']?([^"'\n\r]+)["']?[\s\S]*?\n---/i);
  if (frontmatterMatch && frontmatterMatch[1]) {
    return frontmatterMatch[1].trim();
  }
  // 2. Mermaid accTitle: accTitle: "My Diagram"
  const accTitleMatch = code.match(/accTitle:\s*["']?([^"'\n\r]+)["']?/i);
  if (accTitleMatch && accTitleMatch[1]) {
    return accTitleMatch[1].trim();
  }
  // 3. Comment directive: %% title: My Diagram or %% [My Diagram]
  const commentMatch = code.match(/^%%\s*(?:title:|\s*\[)([^\]\n\r]+)\]?/im);
  if (commentMatch && commentMatch[1]) {
    return commentMatch[1].trim();
  }
  return null;
}

/** Detects diagram type for user-friendly badge display */
function detectDiagramType(code: string): string {
  const trimmed = code.trim().toLowerCase();
  // Strip comments or frontmatter before keyword inspection
  const stripped = trimmed.replace(/^---[\s\S]*?---\s*/, '').replace(/^%%.*$/gm, '').trim();
  if (stripped.startsWith('flowchart') || stripped.startsWith('graph')) return 'Flowchart';
  if (stripped.startsWith('sequencediagram')) return 'Sequence Diagram';
  if (stripped.startsWith('classdiagram')) return 'Class Diagram';
  if (stripped.startsWith('statediagram')) return 'State Diagram';
  if (stripped.startsWith('erdiagram')) return 'ER Diagram';
  if (stripped.startsWith('gantt')) return 'Gantt Chart';
  if (stripped.startsWith('pie')) return 'Pie Chart';
  if (stripped.startsWith('journey')) return 'User Journey';
  if (stripped.startsWith('gitgraph')) return 'Git Graph';
  if (stripped.startsWith('mindmap')) return 'Mindmap';
  if (stripped.startsWith('timeline')) return 'Timeline';
  if (stripped.startsWith('architecture')) return 'Architecture';
  if (stripped.startsWith('quadrantchart')) return 'Quadrant Chart';
  if (stripped.startsWith('sankey')) return 'Sankey Diagram';
  if (stripped.startsWith('xychart')) return 'XY Chart';
  if (stripped.startsWith('block')) return 'Block Diagram';
  return 'Flowchart';
}

/**
 * Normalizes Mermaid diagram code to guarantee a valid diagram type declaration header.
 * If the raw code was passed without an explicit header (e.g. from ```flowchart TD fence or direct node definitions),
 * this detects the diagram structure and prepends the proper header so Mermaid.js never throws UnknownDiagramError.
 */
export function normalizeMermaidChart(code: string, fallbackOrientation = 'TD'): string {
  if (!code || !code.trim()) return '';
  const cleanChart = code.trim();

  // Strip YAML frontmatter if present
  const frontmatterMatch = cleanChart.match(/^---[\s\S]*?---\s*/);
  const withoutFrontmatter = frontmatterMatch ? cleanChart.slice(frontmatterMatch[0].length) : cleanChart;

  // Strip comments to inspect the first real token
  const stripped = withoutFrontmatter.replace(/^%%[^\r\n]*$/gm, '').trim();

  // Recognized Mermaid diagram starter keywords
  const hasTypeHeader = /^(?:flowchart|graph|sequenceDiagram|classDiagram(?:-v2)?|stateDiagram(?:-v2)?|erDiagram|journey|gantt|pie|quadrantChart|requirementDiagram|gitGraph|c4(?:Context|Container|Component|Dynamic|Deployment)|sankey-beta|xychart-beta|block-beta|packet-beta|kanban|architecture(?:-beta)?|mindmap|timeline|zenuml)\b/i.test(stripped);

  if (hasTypeHeader) {
    return cleanChart;
  }

  // Detect orientation from comments, title directive, or text hints
  const isHorizontal = /\b(?:LR|horizontal)\b/i.test(cleanChart) || fallbackOrientation.toUpperCase() === 'LR';
  const orientation = isHorizontal ? 'LR' : 'TD';

  // Check if diagram is a sequence diagram
  if (/->>|-->>|activate\b|deactivate\b|autonumber\b/i.test(stripped) && !/-->|subgraph\b/.test(stripped)) {
    const prefix = 'sequenceDiagram\n';
    if (frontmatterMatch) {
      return `${frontmatterMatch[0]}\n${prefix}${withoutFrontmatter}`;
    }
    return `${prefix}${cleanChart}`;
  }

  // Check if diagram is class or ER diagram
  if (/(\bclass\s+\w+\s*\{|<\|--)/i.test(stripped)) {
    const prefix = 'classDiagram\n';
    if (frontmatterMatch) {
      return `${frontmatterMatch[0]}\n${prefix}${withoutFrontmatter}`;
    }
    return `${prefix}${cleanChart}`;
  }

  // Default to flowchart with detected orientation (TD or LR)
  const prefix = `flowchart ${orientation}\n`;
  if (frontmatterMatch) {
    return `${frontmatterMatch[0]}\n${prefix}${withoutFrontmatter}`;
  }
  return `${prefix}${cleanChart}`;
}

export const MermaidDiagram: React.FC<MermaidDiagramProps> = ({
  chart,
  title,
  className = '',
  defaultView = 'diagram',
}) => {
  const cleanChart = chart.trim();
  const normalizedChart = useMemo(() => normalizeMermaidChart(cleanChart), [cleanChart]);
  const isDarkInitial = isCurrentDarkMode();
  const initialCacheKey = getMermaidCacheKey(normalizedChart, isDarkInitial);
  const initialSvg = mermaidSvgCache.get(initialCacheKey) || '';

  const [svgContent, setSvgContent] = useState<string>(initialSvg);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(!initialSvg);
  const [viewMode, setViewMode] = useState<'diagram' | 'code'>(defaultView);
  const [copied, setCopied] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fullscreenZoom, setFullscreenZoom] = useState<number>(100);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fullscreenCanvasRef = useRef<HTMLDivElement>(null);
  const isRenderedRef = useRef<boolean>(!!initialSvg);

  // Viewport lookahead with generous 1000px margin and freezeOnceVisible: true
  // Prevents diagrams from loading only at the exact scroll boundary, and guarantees
  // diagrams NEVER unload or re-spin when leaving and re-entering the viewport.
  const [isVisible, setIsVisible] = useState<boolean>(() => !!initialSvg);

  useEffect(() => {
    if (isVisible) return;

    const node = wrapperRef.current;
    if (!node || typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        rootMargin: '1000px 0px 1000px 0px',
        threshold: 0,
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible]);

  // Eagerly force visibility, render diagrams, and guarantee visual diagram view mode whenever browser print or PDF export is triggered
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforePrint = () => {
      setIsVisible(true);
      setViewMode('diagram');
    };

    window.addEventListener('beforeprint', handleBeforePrint);

    let mql: MediaQueryList | null = null;
    let mqlHandler: ((e: MediaQueryListEvent) => void) | null = null;

    if (window.matchMedia) {
      mql = window.matchMedia('print');
      mqlHandler = (e: MediaQueryListEvent) => {
        if (e.matches) handleBeforePrint();
      };
      mql.addEventListener?.('change', mqlHandler);
    }

    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      if (mql && mqlHandler) {
        mql.removeEventListener?.('change', mqlHandler);
      }
    };
  }, []);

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
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    initialPanX: number;
    initialPanY: number;
    initialDistance: number;
    initialZoom: number;
    startMidX: number;
    startMidY: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    initialPanX: 0,
    initialPanY: 0,
    initialDistance: 0,
    initialZoom: 100,
    startMidX: 0,
    startMidY: 0,
  });

  const extractedTitle = extractDiagramTitle(normalizedChart);
  const diagramType = detectDiagramType(normalizedChart);
  const effectiveTitle = title || extractedTitle || diagramType;

  useEffect(() => {
    if (!normalizedChart) return;

    const currentDark = isCurrentDarkMode();
    const cacheKey = getMermaidCacheKey(normalizedChart, currentDark);
    const cached = mermaidSvgCache.get(cacheKey);

    if (cached) {
      setSvgContent(cached);
      setLoading(false);
      setError(null);
      isRenderedRef.current = true;
    } else if (!isVisible) {
      // Defer rendering until viewport lookahead triggers or background warmup runs
      return;
    }

    let isCancelled = false;

    const doRender = async (silent = false) => {
      const dark = isCurrentDarkMode();
      const key = getMermaidCacheKey(normalizedChart, dark);
      const readySvg = mermaidSvgCache.get(key);
      if (readySvg) {
        setSvgContent(readySvg);
        setLoading(false);
        setError(null);
        isRenderedRef.current = true;
        return;
      }

      if (!silent) {
        setLoading(true);
      }
      setError(null);

      try {
        const svg = await renderMermaidSvg(normalizedChart, dark);
        if (!isCancelled) {
          setSvgContent(svg);
          setLoading(false);
          isRenderedRef.current = true;
        }
      } catch (err: any) {
        if (!isCancelled) {
          console.warn('[MermaidDiagram] Rendering warning/error:', err);
          setError(err?.message || 'Unable to render Mermaid diagram.');
          setViewMode('code');
          setLoading(false);
        }
      }
    };

    doRender(isRenderedRef.current);

    // Re-render smoothly when dark mode toggles on documentElement without blanking
    if (typeof document !== 'undefined') {
      const mutationObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.type === 'attributes' && m.attributeName === 'class') {
            doRender(true);
          }
        }
      });
      mutationObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });
      return () => {
        isCancelled = true;
        mutationObserver.disconnect();
      };
    }

    return () => {
      isCancelled = true;
    };
  }, [normalizedChart, isVisible]);

  // Fit diagram to fullscreen viewport
  const handleFitToScreen = useCallback(() => {
    setPan({ x: 0, y: 0 });
    if (!fullscreenCanvasRef.current) {
      setFullscreenZoom(100);
      return;
    }
    const svgEl = fullscreenCanvasRef.current.querySelector('svg');
    if (!svgEl) {
      setFullscreenZoom(100);
      return;
    }

    try {
      const canvasRect = fullscreenCanvasRef.current.getBoundingClientRect();
      const viewBox = svgEl.getAttribute('viewBox');
      let svgW = 0;
      let svgH = 0;

      if (viewBox) {
        const parts = viewBox.split(/[\s,]+/).map(parseFloat);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          svgW = parts[2];
          svgH = parts[3];
        }
      }

      if (!svgW || !svgH) {
        const rect = svgEl.getBoundingClientRect();
        svgW = rect.width;
        svgH = rect.height;
      }

      if (svgW > 0 && svgH > 0 && canvasRect.width > 0 && canvasRect.height > 0) {
        const padding = 64;
        const scaleX = (canvasRect.width - padding) / svgW;
        const scaleY = (canvasRect.height - padding) / svgH;
        const optimalScale = Math.min(scaleX, scaleY);
        // Clamp scale nicely between 30% and 200%
        const fitPercent = Math.round(Math.min(Math.max(optimalScale * 100, 30), 200));
        setFullscreenZoom(fitPercent);
      } else {
        setFullscreenZoom(100);
      }
    } catch {
      setFullscreenZoom(100);
    }
  }, []);

  // Lock body scroll and register keyboard navigation when in fullscreen mode
  useEffect(() => {
    if (!isFullscreen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Auto-fit diagram on opening fullscreen
    const timer = setTimeout(() => {
      handleFitToScreen();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      } else if (e.key === '+' || e.key === '=') {
        setFullscreenZoom((prev) => Math.min(prev + 20, 300));
      } else if (e.key === '-') {
        setFullscreenZoom((prev) => Math.max(prev - 20, 30));
      } else if (e.key === '0' || e.key === 'f' || e.key === 'F') {
        handleFitToScreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen, handleFitToScreen]);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(normalizedChart);
      setCopied(true);
      showToast.success('Mermaid diagram code copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadSvg = () => {
    if (!svgContent || typeof document === 'undefined') return;
    try {
      let exportableSvg = svgContent;
      if (!exportableSvg.includes('xmlns="http://www.w3.org/2000/svg"')) {
        exportableSvg = exportableSvg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
      }
      const blob = new Blob([exportableSvg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const filename = `${effectiveTitle.toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'diagram'}.svg`;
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

  const handleDownloadPng = async () => {
    if (!svgContent || typeof document === 'undefined') return;
    setIsExportingPng(true);
    try {
      const isDark = document.documentElement.classList.contains('dark');
      let exportableSvg = svgContent;
      if (!exportableSvg.includes('xmlns="http://www.w3.org/2000/svg"')) {
        exportableSvg = exportableSvg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
      }

      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(exportableSvg, 'image/svg+xml');
      const svgEl = svgDoc.querySelector('svg');
      if (!svgEl) throw new Error('SVG element not found in rendered content');

      let width = parseFloat(svgEl.getAttribute('width') || '0');
      let height = parseFloat(svgEl.getAttribute('height') || '0');
      const viewBox = svgEl.getAttribute('viewBox');

      if ((!width || !height) && viewBox) {
        const parts = viewBox.split(/[\s,]+/).map(parseFloat);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          width = parts[2];
          height = parts[3];
        }
      }

      if (!width || !height) {
        width = 1200;
        height = 800;
      }

      // 2x scale for Retina sharpness
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');

      // Fill background to prevent transparent text loss in dark/light mode
      ctx.fillStyle = isDark ? '#090d16' : '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const svgBlob = new Blob([exportableSvg], { type: 'image/svg+xml;charset=utf-8' });
      const URLObj = window.URL || window.webkitURL || window;
      const blobUrl = URLObj.createObjectURL(svgBlob);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          URLObj.revokeObjectURL(blobUrl);

          canvas.toBlob((blob) => {
            if (!blob) {
              showToast.error('Failed to generate PNG image.');
              setIsExportingPng(false);
              return;
            }
            const pngUrl = URLObj.createObjectURL(blob);
            const link = document.createElement('a');
            const filename = `${effectiveTitle.toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'diagram'}.png`;
            link.download = filename;
            link.href = pngUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URLObj.revokeObjectURL(pngUrl);
            showToast.success(`Diagram exported as ${filename}`);
            setIsExportingPng(false);
          }, 'image/png');
        } catch (canvasErr) {
          URLObj.revokeObjectURL(blobUrl);
          setIsExportingPng(false);
          showToast.error('Failed to rasterize diagram.');
        }
      };
      img.onerror = () => {
        URLObj.revokeObjectURL(blobUrl);
        setIsExportingPng(false);
        showToast.error('Failed to render SVG onto canvas.');
      };
      img.src = blobUrl;
    } catch (err: any) {
      console.error('[MermaidDiagram] PNG Export Error:', err);
      setIsExportingPng(false);
      showToast.error('Failed to export PNG.');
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

  const getTouchDistance = (t1: React.Touch, t2: React.Touch): number => {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const getTouchMidpoint = (t1: React.Touch, t2: React.Touch): { x: number; y: number } => {
    return {
      x: (t1.clientX + t2.clientX) / 2,
      y: (t1.clientY + t2.clientY) / 2,
    };
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // 2-finger pinch zoom + pan
      const d = getTouchDistance(e.touches[0], e.touches[1]);
      const mid = getTouchMidpoint(e.touches[0], e.touches[1]);
      setIsDragging(true);
      touchRef.current = {
        mode: 'pinch',
        startX: 0,
        startY: 0,
        initialPanX: pan.x,
        initialPanY: pan.y,
        initialDistance: d > 0 ? d : 1,
        initialZoom: fullscreenZoom,
        startMidX: mid.x,
        startMidY: mid.y,
      };
    } else if (e.touches.length === 1) {
      // 1-finger pan
      const touch = e.touches[0];
      setIsDragging(true);
      touchRef.current = {
        mode: 'pan',
        startX: touch.clientX,
        startY: touch.clientY,
        initialPanX: pan.x,
        initialPanY: pan.y,
        initialDistance: 0,
        initialZoom: fullscreenZoom,
        startMidX: 0,
        startMidY: 0,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      if (touchRef.current.mode !== 'pinch') {
        const d = getTouchDistance(e.touches[0], e.touches[1]);
        const mid = getTouchMidpoint(e.touches[0], e.touches[1]);
        touchRef.current = {
          mode: 'pinch',
          startX: 0,
          startY: 0,
          initialPanX: pan.x,
          initialPanY: pan.y,
          initialDistance: d > 0 ? d : 1,
          initialZoom: fullscreenZoom,
          startMidX: mid.x,
          startMidY: mid.y,
        };
        return;
      }

      if (e.cancelable) e.preventDefault();
      const currentDistance = getTouchDistance(e.touches[0], e.touches[1]);
      const scale = currentDistance / (touchRef.current.initialDistance || 1);
      const nextZoom = Math.min(
        Math.max(Math.round(touchRef.current.initialZoom * scale), 30),
        400
      );
      setFullscreenZoom(nextZoom);

      const mid = getTouchMidpoint(e.touches[0], e.touches[1]);
      const dx = mid.x - touchRef.current.startMidX;
      const dy = mid.y - touchRef.current.startMidY;
      setPan({
        x: touchRef.current.initialPanX + dx,
        y: touchRef.current.initialPanY + dy,
      });
    } else if (e.touches.length === 1) {
      const touch = e.touches[0];
      if (touchRef.current.mode !== 'pan') {
        // Seamlessly switch from pinch to 1-finger pan without jump cut
        touchRef.current = {
          mode: 'pan',
          startX: touch.clientX,
          startY: touch.clientY,
          initialPanX: pan.x,
          initialPanY: pan.y,
          initialDistance: 0,
          initialZoom: fullscreenZoom,
          startMidX: 0,
          startMidY: 0,
        };
        return;
      }

      if (e.cancelable) e.preventDefault();
      const dx = touch.clientX - touchRef.current.startX;
      const dy = touch.clientY - touchRef.current.startY;
      setPan({
        x: touchRef.current.initialPanX + dx,
        y: touchRef.current.initialPanY + dy,
      });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      // 1 finger still on screen: seamlessly continue panning
      const touch = e.touches[0];
      touchRef.current = {
        mode: 'pan',
        startX: touch.clientX,
        startY: touch.clientY,
        initialPanX: pan.x,
        initialPanY: pan.y,
        initialDistance: 0,
        initialZoom: fullscreenZoom,
        startMidX: 0,
        startMidY: 0,
      };
    } else if (e.touches.length === 0) {
      touchRef.current.mode = 'none';
      setIsDragging(false);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomDelta = e.deltaY < 0 ? 10 : -10;
    setFullscreenZoom((prev) => Math.min(Math.max(prev + zoomDelta, 30), 300));
  };

  return (
    <>
      <div
        ref={wrapperRef}
        className={`group/diagram relative my-6 not-prose rounded-xl border border-border bg-card/60 dark:bg-card/40 backdrop-blur-xs shadow-xs overflow-hidden transition-all print:border-none print:shadow-none print:bg-transparent print:my-4 print:p-0 print:overflow-visible break-inside-avoid page-break-inside-avoid ${className}`}
      >
        {/* Top Header / Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-muted/40 border-b border-border text-xs sm:text-sm print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <Workflow className="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0" />
            <span className="font-semibold text-foreground tracking-tight truncate max-w-[200px] sm:max-w-md">
              {effectiveTitle}
            </span>
            <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider py-0 px-1.5 border-border shrink-0">
              {diagramType}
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
                variant="outline"
                size="sm"
                onClick={handleOpenFullscreen}
                className="h-7 px-2 text-xs font-medium text-foreground bg-background/80 hover:bg-background border-border shadow-2xs flex items-center gap-1.5 transition-colors"
                title="Expand Fullscreen View (or double-click diagram)"
              >
                <Maximize2 className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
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

        {/* Minimal Print Header Caption (visible only in print media) */}
        <div className="hidden print:flex items-center gap-2 px-4 py-2 border-b border-border/40 text-xs font-semibold text-foreground/90">
          <Workflow className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400 shrink-0" />
          <span className="font-semibold text-foreground tracking-tight">{effectiveTitle}</span>
          <span className="text-[10px] text-muted-foreground uppercase font-mono">({diagramType})</span>
        </div>

        {/* Main Container Area */}
        <div className="relative p-4 sm:p-6 print:p-2 print:overflow-visible">
          {error && (
            <div className="mb-4 flex items-center gap-2 p-3 text-xs rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200 print:hidden">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="flex-1">
                <strong>Diagram Rendering Warning:</strong> {error}
              </div>
            </div>
          )}

          {viewMode === 'diagram' && !error ? (
            loading && !svgContent ? (
              <div className="flex flex-col items-center justify-center min-h-[160px] p-6 text-xs text-muted-foreground bg-muted/20 rounded-lg border border-dashed border-border/60 animate-pulse print:hidden">
                <div className="flex items-center gap-2.5">
                  <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                  <span className="font-medium text-foreground/80">Rendering {diagramType}...</span>
                </div>
              </div>
            ) : (
              <div
                ref={containerRef}
                onClick={handleOpenFullscreen}
                onDoubleClick={handleOpenFullscreen}
                className="w-full overflow-x-auto overflow-y-hidden flex items-center justify-center py-2 transition-transform duration-150 cursor-pointer print:cursor-default print:overflow-visible print:w-full print:block touch-manipulation"
                style={{
                  transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
                  transformOrigin: 'top center',
                }}
                title="Tap or double-click to inspect flowchart in fullscreen"
              >
                <div
                  className="mermaid-svg-container max-w-full [&>svg]:max-w-full [&>svg]:h-auto [&>svg]:mx-auto print:w-full [&>svg]:print:max-w-full [&>svg]:print:h-auto [&>svg]:print:mx-auto [&>svg]:print:block"
                  dangerouslySetInnerHTML={{ __html: svgContent }}
                />
              </div>
            )
          ) : (
            <div className="relative">
              <CodeHighlight code={normalizedChart} language="markdown" />
            </div>
          )}

          {/* Floating Fullscreen Action Button - Visible on touch screens and on hover for desktop */}
          {viewMode === 'diagram' && !error && !loading && (
            <div className="absolute bottom-3 right-3 opacity-100 sm:opacity-0 sm:group-hover/diagram:opacity-100 focus-within:opacity-100 transition-opacity duration-200 pointer-events-auto print:hidden">
              <button
                type="button"
                onClick={handleOpenFullscreen}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-background/95 hover:bg-background text-foreground shadow-md border border-border backdrop-blur-xs transition-transform hover:scale-105 active:scale-95 cursor-pointer touch-manipulation"
                title="Expand flowchart to full screen"
              >
                <Maximize2 className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                <span>Fullscreen</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen View Modal Overlay */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-[9999] flex flex-col bg-background/98 dark:bg-background/98 backdrop-blur-md text-foreground select-none animate-in fade-in duration-150 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`${effectiveTitle} Fullscreen View`}
        >
          {/* Fullscreen Top Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-border bg-card/80 dark:bg-card/80 shadow-xs">
            {/* Diagram Title & Badges */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-1.5 rounded-lg bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 border border-primary-200/50 dark:border-primary-800/50 shrink-0">
                <Workflow className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-semibold text-foreground truncate">
                    {effectiveTitle}
                  </h3>
                  <Badge variant="outline" className="text-[10px] uppercase font-bold py-0 px-1.5 border-border shrink-0">
                    {diagramType}
                  </Badge>
                  <Badge variant="secondary" className="text-[10px] uppercase font-bold py-0 px-1.5 shrink-0 hidden sm:inline-flex">
                    Fullscreen
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground hidden sm:block truncate">
                  Drag canvas to pan • Pinch or wheel to zoom • Press 0 or F to fit • Esc to exit
                </p>
              </div>
            </div>

            {/* Fullscreen Controls Toolbar */}
            <div className="flex items-center gap-1 sm:gap-2 ml-auto">
              {/* Zoom Controls & Presets */}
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
                  onClick={handleFitToScreen}
                  className="px-2 py-0.5 text-xs font-mono font-medium text-foreground hover:bg-background/80 rounded transition-colors"
                  title="Fit to Screen (0 or F)"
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

                {/* Preset Zoom Levels */}
                <div className="hidden lg:flex items-center border-l border-border pl-1 ml-0.5 gap-0.5">
                  <button
                    type="button"
                    onClick={() => { setFullscreenZoom(50); setPan({ x: 0, y: 0 }); }}
                    className={`px-1.5 py-0.5 text-[11px] font-mono rounded ${
                      fullscreenZoom === 50 ? 'bg-primary-500/15 text-primary-600 dark:text-primary-400 font-bold' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFullscreenZoom(100); setPan({ x: 0, y: 0 }); }}
                    className={`px-1.5 py-0.5 text-[11px] font-mono rounded ${
                      fullscreenZoom === 100 ? 'bg-primary-500/15 text-primary-600 dark:text-primary-400 font-bold' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    100%
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFullscreenZoom(150); setPan({ x: 0, y: 0 }); }}
                    className={`px-1.5 py-0.5 text-[11px] font-mono rounded ${
                      fullscreenZoom === 150 ? 'bg-primary-500/15 text-primary-600 dark:text-primary-400 font-bold' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    150%
                  </button>
                </div>

                {/* Auto Fit button */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleFitToScreen}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 border-l border-border ml-0.5"
                  title="Fit flowchart to screen dimensions (0 or F)"
                >
                  <Maximize className="w-3 h-3 text-primary-600 dark:text-primary-400" />
                  <span className="hidden md:inline">Fit</span>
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
                <span className="hidden sm:inline">SVG</span>
              </Button>

              {/* Download / Export High-DPI PNG Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadPng}
                disabled={isExportingPng}
                className="h-8 px-2.5 text-xs flex items-center gap-1.5 border-border shadow-xs"
                title="Download high-resolution PNG image"
              >
                <ImageIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline">{isExportingPng ? 'Exporting...' : 'PNG'}</span>
              </Button>

              {/* Copy Code */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 hidden md:flex"
                title="Copy Mermaid source DSL"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy DSL</span>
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

            {/* Diagram Content wrapper with transform - Instant 1:1 hardware accelerated drag */}
            <div
              className={`relative origin-center inline-block ${
                isDragging
                  ? 'transition-none select-none pointer-events-none'
                  : 'transition-transform duration-100 ease-out select-none'
              }`}
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${fullscreenZoom / 100})`,
                transformOrigin: 'center center',
                willChange: isDragging ? 'transform' : 'auto',
              }}
            >
              <div
                className={`mermaid-fullscreen-svg [&>svg]:max-w-none [&>svg]:h-auto [&>svg]:drop-shadow-sm select-none ${
                  isDragging ? 'pointer-events-none' : ''
                }`}
                style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
                dangerouslySetInnerHTML={{ __html: svgContent }}
              />
            </div>

            {/* Bottom floating hint */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-card/90 dark:bg-card/90 border border-border shadow-md text-[11px] text-muted-foreground pointer-events-none flex items-center gap-2 select-none">
              <Move className="w-3 h-3 text-primary-500 shrink-0" />
              <span>Drag to pan • Pinch or scroll to zoom • Esc to exit</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

MermaidDiagram.displayName = 'MermaidDiagram';

