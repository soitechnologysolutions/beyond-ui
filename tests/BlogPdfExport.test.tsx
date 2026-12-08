jest.mock('mermaid', () => ({
  __esModule: true,
  default: {
    initialize: jest.fn(),
    render: jest.fn().mockImplementation((id: string, code: string) =>
      Promise.resolve({
        svg: `<svg id="${id}" class="mermaid-vector-diagram" viewBox="0 0 800 600"><g><text>${code.trim()}</text></g></svg>`,
      })
    ),
  },
}));

jest.mock('../src/components/CodeHighlight/CodeHighlight', () => ({
  CodeHighlight: ({ code }: any) => <pre data-testid="code-view">{code}</pre>,
}));

jest.mock('react-markdown', () => ({
  __esModule: true,
  default: ({ children }: any) => <div data-testid="markdown-content">{children}</div>,
}));

jest.mock('remark-gfm', () => ({
  __esModule: true,
  default: () => {},
}));

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import {
  prewarmBlogMermaidDiagrams,
  convertMarkdownToExecutiveHtml,
  buildExecutivePublicationHtml,
  exportBlogPostToPdf,
} from '../src/utils/blogPdfExport';
import { SingleBlogView } from '../src/components/Blog/SingleBlogView';
import type { BlogPost } from '../src/components/Blog/types';

const mockPost: BlogPost = {
  id: 'post-pdf-1',
  title: 'Executive Strategic Architecture Guide',
  slug: 'executive-strategic-architecture-guide',
  excerpt: 'A complete blueprint for modern platform architecture with diagrams.',
  content: `# Executive Overview

This publication contains operational blueprints and flowcharts.

> [!NOTE]
> All systems must be verified against executive architectural standards.

Here is the operational workflow:

\`\`\`mermaid
flowchart TD
  Client[Client Request] --> Gateway[API Gateway]
  Gateway --> Service[Core Service]
  Service --> Database[(PostgreSQL DB)]
\`\`\`

And code snippet:

\`\`\`typescript
const status = "operational";
\`\`\`
`,
  category: 'Architecture',
  tags: ['Architecture', 'Mermaid', 'PDF'],
  publishedAt: '2026-12-08T12:00:00.000Z',
  readingTime: 6,
  author: {
    name: 'Chief Systems Architect',
    avatar: '/media/architect.jpg',
    bio: 'Oversees enterprise platform engineering and scalability.',
  },
  stats: {
    views: 1250,
    likes: 85,
    comments: 12,
    shares: 40,
  },
};

describe('Blog PDF Publication & Mermaid Vector Export Engine', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('prewarmBlogMermaidDiagrams', () => {
    it('returns an empty map for empty content', async () => {
      const map = await prewarmBlogMermaidDiagrams('');
      expect(map.size).toBe(0);
    });

    it('detects and pre-renders mermaid code blocks into inline vector SVGs', async () => {
      const map = await prewarmBlogMermaidDiagrams(mockPost.content);
      expect(map.size).toBeGreaterThan(0);

      // Verify that rendered SVGs exist in map and contain SVG elements
      const entries = Array.from(map.values());
      expect(entries.some((svg) => svg.includes('<svg') && svg.includes('mermaid-vector-diagram'))).toBe(true);
    });
  });

  describe('convertMarkdownToExecutiveHtml', () => {
    it('replaces mermaid code blocks with rendered vector SVG and NOT raw code', async () => {
      const diagramMap = await prewarmBlogMermaidDiagrams(mockPost.content);
      const html = convertMarkdownToExecutiveHtml(mockPost.content, diagramMap);

      // Must contain rendered SVG vector container
      expect(html).toContain('mermaid-svg-container');
      expect(html).toContain('<svg');
      expect(html).toContain('mermaid-vector-diagram');

      // Must NOT contain raw unrendered mermaid fence
      expect(html).not.toContain('```mermaid');

      // Must render GitHub-style alert callouts
      expect(html).toContain('alert-box');
      expect(html).toContain('Note');
      expect(html).toContain('All systems must be verified against executive architectural standards.');

      // Must render standard code blocks
      expect(html).toContain('code-block');
      expect(html).toContain('const status = &quot;operational&quot;;');
    });

    it('falls back to styled diagram blueprint if diagram fails to render', () => {
      const emptyMap = new Map<string, string>();
      const rawContent = `\`\`\`mermaid
flowchart TD
  A --> B
\`\`\``;
      const html = convertMarkdownToExecutiveHtml(rawContent, emptyMap);
      expect(html).toContain('Flowchart & System Diagram Blueprint');
      expect(html).not.toContain('```mermaid');
    });
  });

  describe('buildExecutivePublicationHtml', () => {
    it('generates a full standalone HTML document with branding and print layout styles', () => {
      const html = buildExecutivePublicationHtml(mockPost, '<p>Sample Body</p>', {
        tenantName: 'Zenora Sanctuary',
        theme: 'light',
      });

      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('Executive Strategic Architecture Guide');
      expect(html).toContain('Zenora Sanctuary');
      expect(html).toContain('Chief Systems Architect');
      expect(html).toContain('Sample Body');
      expect(html).toContain('@page {');
      expect(html).toContain('size: A4 portrait');
    });
  });

  describe('exportBlogPostToPdf', () => {
    it('executes without throwing error and handles print sandbox', async () => {
      // Mock window.print and iframe
      const originalPrint = window.print;
      window.print = jest.fn();

      const result = await exportBlogPostToPdf({
        post: mockPost,
        tenantName: 'Zenora Sanctuary',
        theme: 'light',
      });

      expect(result.success).toBe(true);
      expect(result.diagramCount).toBeGreaterThanOrEqual(1);

      window.print = originalPrint;
    });
  });

  describe('SingleBlogView PDF Export UI Integration', () => {
    it('renders the Export PDF button by default in both top toolbar and bottom engagement bar', () => {
      render(
        <SingleBlogView
          post={mockPost}
          tenantName="Zenora Sanctuary"
          showExportPdf={true}
        />
      );

      const exportButtons = screen.getAllByTitle('Export Article as PDF (with rendered diagrams)');
      expect(exportButtons.length).toBeGreaterThanOrEqual(1);
    });

    it('hides the Export PDF buttons when showExportPdf is false', () => {
      render(
        <SingleBlogView
          post={mockPost}
          tenantName="Zenora Sanctuary"
          showExportPdf={false}
        />
      );

      expect(screen.queryByTitle('Export Article as PDF (with rendered diagrams)')).not.toBeInTheDocument();
    });

    it('calls custom onExportPdf when provided and user clicks Export PDF', async () => {
      const mockOnExport = jest.fn();
      render(
        <SingleBlogView
          post={mockPost}
          tenantName="Zenora Sanctuary"
          onExportPdf={mockOnExport}
        />
      );

      const exportButtons = screen.getAllByTitle('Export Article as PDF (with rendered diagrams)');
      fireEvent.click(exportButtons[0]);

      await waitFor(() => {
        expect(mockOnExport).toHaveBeenCalledWith(mockPost);
      });
    });
  });
});
