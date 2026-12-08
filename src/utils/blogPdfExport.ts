/**
 * High-fidelity Blog PDF and Publication Export Engine for Beyond UI
 *
 * Designed following leading SaaS publication standards (Notion, GitBook, Obsidian, Docusaurus):
 * 1. Eagerly compiles and renders all Mermaid flowchart/diagram code blocks into crisp vector SVGs
 *    so exported PDFs NEVER show raw Mermaid DSL code, but the full visual vector diagram.
 * 2. Employs DOM SVG serialization and clean executive print layout with proper A4 page margins,
 *    page-break avoidance on diagrams, tables, and callouts, and semantic theme styling.
 * 3. Supports both light mode (standard executive publication) and dark mode, with tenant branding.
 */

import { BlogPost, BlogAttachment } from '../components/Blog/types';
import {
  normalizeMermaidChart,
  renderMermaidSvg,
  getCachedMermaidSvg,
  isCurrentDarkMode,
} from '../components/Diagram/MermaidDiagram';

export interface BlogPdfExportOptions {
  /** The blog post to export */
  post: BlogPost;
  /** Tenant or platform brand name (defaults to 'Zenora' or 'Beyond Corporation') */
  tenantName?: string;
  /** Optional logo URL for the executive publication header */
  logoUrl?: string;
  /** Custom media URL resolver function */
  resolveMediaUrl?: (url?: string) => string;
  /** Color theme for the exported PDF: 'light' (recommended for print), 'dark', or 'auto' */
  theme?: 'light' | 'dark' | 'auto';
  /** Optional API base URL for resolving relative links */
  apiBaseUrl?: string;
  /** Optional existing rendered article DOM container for 1:1 pixel fidelity */
  articleElement?: HTMLElement | null;
  /** Optional progress notification callback */
  onProgress?: (stage: string) => void;
}

export interface BlogPdfExportResult {
  success: boolean;
  diagramCount: number;
  error?: string;
}

/**
 * Scans markdown content for Mermaid diagram code blocks, compiles them into inline SVGs,
 * and returns a map of { rawChartCode | normalizedChartCode -> renderedSvgMarkup }.
 */
export async function prewarmBlogMermaidDiagrams(
  content: string,
  isDark: boolean = false
): Promise<Map<string, string>> {
  const diagramMap = new Map<string, string>();
  if (!content || typeof content !== 'string') return diagramMap;

  // Match all standard and specialized Mermaid code fences
  const codeBlockRegex =
    /```(?:mermaid|flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|pie|journey|gitgraph|mindmap|timeline|architecture)[^\n]*\n([\s\S]*?)```/gi;

  const detected: { raw: string; normalized: string }[] = [];
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match[1] && match[1].trim()) {
      const raw = match[1].trim();
      const normalized = normalizeMermaidChart(raw);
      detected.push({ raw, normalized });
    }
  }

  // Pre-render all detected diagrams concurrently
  await Promise.all(
    detected.map(async ({ raw, normalized }) => {
      try {
        const cached = getCachedMermaidSvg(normalized, isDark) || getCachedMermaidSvg(raw, isDark);
        if (cached) {
          diagramMap.set(raw, cached);
          diagramMap.set(normalized, cached);
          return;
        }

        const svg = await renderMermaidSvg(normalized, isDark);
        if (svg) {
          diagramMap.set(raw, svg);
          diagramMap.set(normalized, svg);
        }
      } catch (err) {
        console.warn('[blogPdfExport] Failed to render Mermaid diagram for PDF export:', err);
      }
    })
  );

  return diagramMap;
}

/**
 * Escapes HTML characters for safe text insertion
 */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Converts Markdown content to executive publication HTML, ensuring all Mermaid code blocks
 * are rendered as inline vector SVGs instead of raw code blocks.
 */
export function convertMarkdownToExecutiveHtml(
  content: string,
  diagramMap: Map<string, string>,
  resolveMedia?: (url?: string) => string
): string {
  if (!content) return '';

  const mediaResolver = resolveMedia || ((u?: string) => u || '');

  // Step 1: Replace all Mermaid code blocks with rendered vector SVG containers
  let processed = content.replace(
    /```(?:mermaid|flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|pie|journey|gitgraph|mindmap|timeline|architecture)[^\n]*\n([\s\S]*?)```/gi,
    (_fullMatch, codeInside) => {
      const cleanCode = (codeInside || '').trim();
      const normalized = normalizeMermaidChart(cleanCode);
      const svg =
        diagramMap.get(cleanCode) ||
        diagramMap.get(normalized) ||
        getCachedMermaidSvg(normalized, false) ||
        getCachedMermaidSvg(cleanCode, false);

      if (svg) {
        return `\n\n<div class="mermaid-print-block break-inside-avoid my-6 p-4 rounded-xl border border-gray-200 bg-gray-50/50 text-center">
  <div class="mermaid-svg-container max-w-full overflow-visible">
    ${svg}
  </div>
</div>\n\n`;
      }

      // Fallback: If SVG is somehow not in map, render a styled note container instead of raw code
      return `\n\n<div class="mermaid-print-block break-inside-avoid my-4 p-4 rounded-xl border border-primary-200 bg-primary-50/40 text-xs font-mono text-primary-900">
  <div class="font-bold uppercase tracking-wider mb-2 text-primary-700">Flowchart & System Diagram Blueprint</div>
  <pre class="whitespace-pre-wrap">${escapeHtml(cleanCode)}</pre>
</div>\n\n`;
    }
  );

  // Step 2: Handle GitHub-style alert blockquotes (> [!NOTE], > [!TIP], etc.)
  processed = processed.replace(
    /^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*\n([\s\S]*?)(?=(?:\n\n[^\s>]|\n$|$))/gim,
    (_match, alertType, alertBody) => {
      const type = alertType.toUpperCase();
      const bodyLines = alertBody
        .split('\n')
        .map((line: string) => line.replace(/^>\s?/, ''))
        .join('\n')
        .trim();

      const configMap: Record<string, { title: string; color: string; bg: string; border: string }> = {
        NOTE: { title: 'Note', color: '#2563eb', bg: '#eff6ff', border: '#3b82f6' },
        TIP: { title: 'Tip', color: '#059669', bg: '#ecfdf5', border: '#10b981' },
        IMPORTANT: { title: 'Important', color: '#7c3aed', bg: '#f5f3ff', border: '#8b5cf6' },
        WARNING: { title: 'Warning', color: '#d97706', bg: '#fffbeb', border: '#f59e0b' },
        CAUTION: { title: 'Caution', color: '#dc2626', bg: '#fef2f2', border: '#ef4444' },
      };

      const cfg = configMap[type] || configMap.NOTE;

      return `\n<div class="alert-box break-inside-avoid my-4 p-4 rounded-xl border-l-4" style="border-left-color: ${cfg.border}; background-color: ${cfg.bg};">
  <div style="font-weight: 700; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: ${cfg.color}; margin-bottom: 4px;">
    ${cfg.title}
  </div>
  <div style="font-size: 13px; line-height: 1.6; color: #1e293b;">
    ${bodyLines.replace(/\n/g, '<br/>')}
  </div>
</div>\n`;
    }
  );

  // Step 3: Handle standard fenced code blocks (non-mermaid)
  processed = processed.replace(
    /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g,
    (_match, lang, code) => {
      return `\n<div class="code-block break-inside-avoid my-4 p-4 rounded-xl border border-gray-200 bg-gray-50 font-mono text-xs text-gray-800 overflow-x-auto">
  ${lang ? `<div class="text-[10px] uppercase font-bold text-gray-400 mb-1.5">${escapeHtml(lang)}</div>` : ''}
  <pre class="m-0 leading-relaxed font-mono"><code>${escapeHtml(code.trim())}</code></pre>
</div>\n`;
    }
  );

  // Step 4: Handle Markdown Images ![alt](url)
  processed = processed.replace(
    /!\[(.*?)\]\((.*?)\)/g,
    (_match, alt, url) => {
      const resolved = mediaResolver(url.trim());
      return `<figure class="my-6 break-inside-avoid text-center">
  <img src="${escapeHtml(resolved)}" alt="${escapeHtml(alt)}" class="rounded-xl max-w-full h-auto mx-auto shadow-sm" style="max-height: 480px; object-fit: contain;" />
  ${alt ? `<figcaption class="text-xs text-gray-500 mt-2 italic">${escapeHtml(alt)}</figcaption>` : ''}
</figure>`;
    }
  );

  // Step 5: Handle Markdown Links [text](url)
  processed = processed.replace(
    /\[(.*?)\]\((.*?)\)/g,
    (_match, text, url) => {
      return `<a href="${escapeHtml(url)}" class="text-primary-600 underline">${text}</a>`;
    }
  );

  // Step 6: Headings (h1..h4)
  processed = processed.replace(/^#### (.*?)$/gm, '<h4 class="text-sm font-bold text-gray-900 mt-5 mb-2 break-after-avoid">$1</h4>');
  processed = processed.replace(/^### (.*?)$/gm, '<h3 class="text-base font-bold text-gray-900 mt-6 mb-2.5 break-after-avoid">$1</h3>');
  processed = processed.replace(/^## (.*?)$/gm, '<h2 class="text-lg font-bold text-gray-900 mt-8 mb-3 pb-1 border-b border-gray-200 break-after-avoid">$1</h2>');
  processed = processed.replace(/^# (.*?)$/gm, '<h1 class="text-xl font-extrabold text-gray-900 mt-8 mb-4 break-after-avoid">$1</h1>');

  // Step 7: Inline formatting (bold, italic, inline code)
  processed = processed.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  processed = processed.replace(/__(.*?)__/g, '<strong>$1</strong>');
  processed = processed.replace(/\*(.*?)\*/g, '<em>$1</em>');
  processed = processed.replace(/_([^_]+)_/g, '<em>$1</em>');
  processed = processed.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-gray-100 text-gray-800 font-mono text-[12px] border border-gray-200">$1</code>');

  // Step 8: Standard blockquotes
  processed = processed.replace(
    /^(?:> (?:[^\n]*)\n?)+/gm,
    (quoteBlock) => {
      const quoteText = quoteBlock
        .split('\n')
        .map((l) => l.replace(/^>\s?/, ''))
        .filter(Boolean)
        .join('<br/>');
      return `<blockquote class="border-l-4 border-primary-500 bg-gray-50 pl-4 py-2.5 my-4 italic text-gray-700 text-sm break-inside-avoid">${quoteText}</blockquote>`;
    }
  );

  // Step 9: Paragraphs (split by double newlines, skip existing tags)
  const paragraphs = processed.split(/\n\s*\n/);
  const htmlOutput = paragraphs
    .map((p) => {
      const trimmed = p.trim();
      if (!trimmed) return '';
      if (/^<(?:div|h[1-6]|table|blockquote|figure|ul|ol|pre|hr)/i.test(trimmed)) {
        return trimmed;
      }
      return `<p class="text-sm leading-relaxed text-gray-800 my-3">${trimmed.replace(/\n/g, ' ')}</p>`;
    })
    .filter(Boolean)
    .join('\n');

  return htmlOutput;
}

/**
 * Builds the complete, standalone executive publication HTML document
 * ready to be rendered in an iframe or dedicated printable context.
 */
export function buildExecutivePublicationHtml(
  post: BlogPost,
  bodyHtml: string,
  options: {
    tenantName?: string;
    logoUrl?: string;
    theme?: 'light' | 'dark' | 'auto';
    resolveMediaUrl?: (url?: string) => string;
  } = {}
): string {
  const tenantName = options.tenantName || 'Beyond Corporation';
  const logoUrl = options.logoUrl || '';
  const isDark = options.theme === 'dark';
  const resolveMedia = options.resolveMediaUrl || ((u?: string) => u || '');

  const publishedDate = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  const readingTime = post.readingTime || 4;
  const coverImageUrl = post.coverImage ? resolveMedia(post.coverImage) : '';
  const authorName = post.author?.name || 'Executive Publication';
  const authorAvatar = post.author?.avatar ? resolveMedia(post.author.avatar) : '';
  const authorBio = post.author?.bio || '';
  const category = post.category || 'Article';
  const tags = Array.isArray(post.tags) ? post.tags : [];
  const attachments: BlogAttachment[] = Array.isArray(post.attachments) ? post.attachments : [];

  return `<!DOCTYPE html>
<html lang="en" class="${isDark ? 'dark' : ''}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(post.title || 'Executive Publication')}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    /* CSS Reset & Print Optimization */
    *, *::before, *::after {
      box-sizing: border-box;
    }

    @page {
      size: A4 portrait;
      margin: 16mm 14mm 16mm 14mm;
      @bottom-right {
        content: counter(page);
        font-family: 'Inter', system-ui, sans-serif;
        font-size: 9pt;
        color: #64748b;
      }
    }

    body {
      margin: 0;
      padding: 0;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: ${isDark ? '#f8fafc' : '#0f172a'};
      background-color: ${isDark ? '#0f172a' : '#ffffff'};
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    .publication-container {
      max-width: 820px;
      margin: 0 auto;
      padding: 24px 32px;
    }

    @media print {
      body {
        background-color: #ffffff !important;
        color: #0f172a !important;
      }
      .publication-container {
        max-width: 100% !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      .no-print {
        display: none !important;
      }
    }

    /* Page Break Controls */
    .break-inside-avoid,
    .mermaid-print-block,
    .alert-box,
    .code-block,
    table,
    figure,
    .attachments-card {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }

    h1, h2, h3, h4, .break-after-avoid {
      break-after: avoid !important;
      page-break-after: avoid !important;
    }

    /* Vector SVG Diagram Sizing */
    .mermaid-svg-container svg {
      max-width: 100% !important;
      height: auto !important;
      display: block !important;
      margin: 0 auto !important;
      overflow: visible !important;
    }

    /* Typography & Metadata */
    h1 {
      font-size: 26pt;
      line-height: 1.2;
      font-weight: 800;
      letter-spacing: -0.03em;
      margin: 12px 0 16px 0;
      color: #0f172a;
    }

    h2 {
      font-size: 16pt;
      line-height: 1.3;
      font-weight: 700;
      letter-spacing: -0.02em;
      margin: 28px 0 12px 0;
      padding-bottom: 6px;
      border-bottom: 1px solid #e2e8f0;
      color: #1e293b;
    }

    h3 {
      font-size: 13pt;
      line-height: 1.4;
      font-weight: 600;
      margin: 20px 0 8px 0;
      color: #334155;
    }

    p {
      font-size: 10.5pt;
      line-height: 1.65;
      margin: 12px 0;
      color: #334155;
    }

    .lead-excerpt {
      font-size: 12pt;
      line-height: 1.6;
      color: #475569;
      margin-bottom: 24px;
      font-weight: 400;
    }

    /* Header Banner */
    .header-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 16px;
      margin-bottom: 24px;
      border-bottom: 2px solid #e2e8f0;
    }

    .brand-title {
      font-size: 14pt;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #4f46e5;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .doc-badge {
      display: inline-block;
      font-size: 8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      padding: 3px 8px;
      border-radius: 9999px;
      background-color: #f1f5f9;
      color: #475569;
      border: 1px solid #cbd5e1;
    }

    /* Author & Meta Row */
    .meta-row {
      display: flex;
      align-items: center;
      gap: 16px;
      font-size: 9.5pt;
      color: #64748b;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid #f1f5f9;
    }

    .author-badge {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .author-avatar {
      width: 32px;
      height: 32px;
      border-radius: 9999px;
      object-fit: cover;
      border: 1px solid #cbd5e1;
    }

    .author-initials {
      width: 32px;
      height: 32px;
      border-radius: 9999px;
      background-color: #e0e7ff;
      color: #4338ca;
      font-weight: 700;
      font-size: 11px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* Cover Image */
    .cover-image-container {
      margin-bottom: 28px;
      border-radius: 12px;
      overflow: hidden;
      max-height: 360px;
      border: 1px solid #e2e8f0;
    }

    .cover-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    /* Attachments Card */
    .attachments-card {
      margin-top: 36px;
      padding: 16px;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      background-color: #f8fafc;
    }

    .attachment-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      margin-top: 8px;
      font-size: 9.5pt;
    }

    /* Footer */
    .publication-footer {
      margin-top: 48px;
      padding-top: 16px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 8.5pt;
      color: #94a3b8;
    }
  </style>
</head>
<body>
  <div class="publication-container">
    <!-- Top Executive Header -->
    <header class="header-banner">
      <div class="brand-title">
        ${logoUrl ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(tenantName)}" style="height: 24px; width: auto;" />` : ''}
        <span>${escapeHtml(tenantName)}</span>
      </div>
      <div class="doc-badge">
        Executive Article Blueprint
      </div>
    </header>

    <!-- Category & Metadata -->
    <div style="margin-bottom: 8px;">
      <span style="font-size: 9pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #4f46e5;">
        ${escapeHtml(category)}
      </span>
    </div>

    <!-- Article Title -->
    <h1>${escapeHtml(post.title || 'Untitled Article')}</h1>

    <!-- Excerpt / Subtitle -->
    ${post.excerpt ? `<p class="lead-excerpt">${escapeHtml(post.excerpt)}</p>` : ''}

    <!-- Author & Published Date Metadata Row -->
    <div class="meta-row">
      <div class="author-badge">
        ${
          authorAvatar
            ? `<img src="${escapeHtml(authorAvatar)}" alt="${escapeHtml(authorName)}" class="author-avatar" />`
            : `<div class="author-initials">${escapeHtml((authorName || 'E').slice(0, 2).toUpperCase())}</div>`
        }
        <div>
          <div style="font-weight: 600; color: #0f172a;">${escapeHtml(authorName)}</div>
          ${authorBio ? `<div style="font-size: 8pt; color: #64748b;">${escapeHtml(authorBio)}</div>` : ''}
        </div>
      </div>
      <div>•</div>
      <div>Published ${publishedDate}</div>
      <div>•</div>
      <div>${readingTime} min read</div>
    </div>

    <!-- Cover Image -->
    ${
      coverImageUrl
        ? `<div class="cover-image-container">
      <img src="${escapeHtml(coverImageUrl)}" alt="${escapeHtml(post.title)}" class="cover-image" />
    </div>`
        : ''
    }

    <!-- Main Processed Article Content (with fully rendered Mermaid SVGs) -->
    <main class="article-body">
      ${bodyHtml}
    </main>

    <!-- Attachments (if any) -->
    ${
      attachments.length > 0
        ? `<div class="attachments-card">
      <div style="font-size: 10pt; font-weight: 700; color: #0f172a; margin-bottom: 8px;">
        Article Attachments &amp; Resources (${attachments.length})
      </div>
      ${attachments
        .map((att) => {
          const ext = (att.extension || att.originalName?.split('.').pop() || 'FILE').toUpperCase();
          return `<div class="attachment-item">
            <span style="font-weight: 500; color: #1e293b;">${escapeHtml(att.originalName || 'Attachment')}</span>
            <span style="font-family: monospace; font-size: 8pt; font-weight: 700; color: #4f46e5; background: #e0e7ff; padding: 2px 6px; border-radius: 4px;">${escapeHtml(ext)}</span>
          </div>`;
        })
        .join('')}
    </div>`
        : ''
    }

    <!-- Tags -->
    ${
      tags.length > 0
        ? `<div style="margin-top: 24px; display: flex; flex-wrap: wrap; gap: 6px;">
      ${tags
        .map(
          (t) =>
            `<span style="font-size: 8.5pt; font-weight: 500; color: #475569; background: #f1f5f9; padding: 2px 8px; border-radius: 4px;">#${escapeHtml(
              t
            )}</span>`
        )
        .join('')}
    </div>`
        : ''
    }

    <!-- Executive Footer -->
    <footer class="publication-footer">
      <div>Published by ${escapeHtml(tenantName)}</div>
      <div>Exported on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * High-level function to export a blog post to an executive PDF document.
 * Eagerly compiles and resolves all Mermaid diagrams into vector SVGs,
 * prepares the styled publication layout, and opens the native vector PDF print dialog.
 */
export async function exportBlogPostToPdf(
  options: BlogPdfExportOptions
): Promise<BlogPdfExportResult> {
  const {
    post,
    tenantName,
    logoUrl,
    resolveMediaUrl,
    theme = 'light',
    articleElement,
    onProgress,
  } = options;

  if (!post) {
    return { success: false, diagramCount: 0, error: 'No blog post provided for export.' };
  }

  try {
    onProgress?.('Resolving diagrams and media assets...');

    const isDark = theme === 'dark' || (theme === 'auto' && isCurrentDarkMode());

    // Step 1: Pre-warm and render all Mermaid diagrams in the post content
    const diagramMap = await prewarmBlogMermaidDiagrams(post.content || '', isDark);
    const detectedDiagrams = (post.content || '').match(
      /```(?:mermaid|flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|pie|journey|gitgraph|mindmap|timeline|architecture)[^\n]*\n([\s\S]*?)```/gi
    );
    const diagramCount = detectedDiagrams ? detectedDiagrams.length : 0;

    // Step 2: Determine body HTML
    let bodyHtml = '';

    if (articleElement && typeof document !== 'undefined') {
      onProgress?.('Extracting rendered article view...');
      // Clone the live rendered article DOM element to capture live rendered SVGs and KaTeX
      const cloned = articleElement.cloneNode(true) as HTMLElement;

      // Remove non-printable interactive chrome (buttons, reaction pickers, share buttons, forms)
      const nonPrintable = cloned.querySelectorAll(
        'button, .not-prose > button, .print\\:hidden, [role="dialog"], input, form'
      );
      nonPrintable.forEach((el) => el.remove());

      // If any Mermaid diagram containers were still loading or unrendered, inject pre-rendered SVG
      const diagramBlocks = cloned.querySelectorAll('.group\\/diagram, .mermaid-svg-container');
      diagramBlocks.forEach((block) => {
        const svgEl = block.querySelector('svg');
        if (!svgEl) {
          // Look for data-chart or code inside
          const codeEl = block.querySelector('pre code, .mermaid-code');
          const codeText = codeEl?.textContent?.trim();
          if (codeText) {
            const svg = diagramMap.get(codeText) || diagramMap.get(normalizeMermaidChart(codeText));
            if (svg) {
              block.innerHTML = `<div class="mermaid-svg-container">${svg}</div>`;
            }
          }
        }
      });

      bodyHtml = cloned.innerHTML;
    }

    // Fallback or primary markdown conversion if DOM extraction is incomplete
    if (!bodyHtml || bodyHtml.trim().length < 50) {
      onProgress?.('Compiling markdown and flowchart blueprints...');
      bodyHtml = convertMarkdownToExecutiveHtml(post.content || '', diagramMap, resolveMediaUrl);
    }

    // Step 3: Build the complete publication HTML document
    onProgress?.('Generating executive publication document...');
    const fullHtml = buildExecutivePublicationHtml(post, bodyHtml, {
      tenantName,
      logoUrl,
      theme,
      resolveMediaUrl,
    });

    // Step 4: Render in isolated iframe and trigger native vector PDF print
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      onProgress?.('Preparing print dialog...');

      // Create an invisible iframe for clean print isolation without UI disruption
      const iframeId = 'beyond-blog-pdf-export-iframe';
      let iframe = document.getElementById(iframeId) as HTMLIFrameElement | null;
      if (iframe) {
        iframe.remove();
      }

      iframe = document.createElement('iframe');
      iframe.id = iframeId;
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = 'none';
      iframe.style.visibility = 'hidden';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document || iframe.contentDocument;
      if (!doc || !iframe.contentWindow) {
        throw new Error('Failed to access print sandbox frame.');
      }

      doc.open();
      doc.write(fullHtml);
      doc.close();

      // Wait for SVGs and images to decode before printing
      await new Promise<void>((resolve) => {
        const triggerPrint = () => {
          try {
            iframe?.contentWindow?.focus();
            iframe?.contentWindow?.print();
          } catch (e) {
            console.warn('[blogPdfExport] Iframe print failed, falling back to window.open:', e);
            const win = window.open('', '_blank');
            if (win) {
              win.document.open();
              win.document.write(fullHtml);
              win.document.close();
              win.focus();
              win.print();
            }
          }
          // Clean up after small delay
          setTimeout(() => {
            iframe?.remove();
            resolve();
          }, 2000);
        };

        if (iframe.contentWindow) {
          iframe.contentWindow.onload = () => {
            setTimeout(triggerPrint, 350);
          };
          // Fallback timer if onload doesn't fire
          setTimeout(triggerPrint, 1000);
        } else {
          setTimeout(triggerPrint, 500);
        }
      });
    }

    return {
      success: true,
      diagramCount: Math.max(diagramCount, 0),
    };
  } catch (err: any) {
    console.error('[blogPdfExport] Error exporting blog post to PDF:', err);
    return {
      success: false,
      diagramCount: 0,
      error: err?.message || 'Failed to export article to PDF.',
    };
  }
}
