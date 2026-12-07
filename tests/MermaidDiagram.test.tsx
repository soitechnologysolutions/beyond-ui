jest.mock('mermaid', () => ({
  __esModule: true,
  default: {
    initialize: jest.fn(),
    render: jest.fn().mockImplementation((id: string, code: string) =>
      Promise.resolve({ svg: `<svg id="${id}" data-code="${code.trim()}"><g></g></svg>` })
    ),
  },
}));

jest.mock('../src/components/CodeHighlight/CodeHighlight', () => ({
  CodeHighlight: ({ code }: any) => <pre data-testid="code-view">{code}</pre>,
}));

import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import mermaid from 'mermaid';
import {
  MermaidDiagram,
  normalizeMermaidChart,
  renderMermaidSvg,
  preloadMermaidDiagrams,
  getCachedMermaidSvg,
  setCachedMermaidSvg,
  clearMermaidCache,
  getMermaidCacheKey,
} from '../src/components/Diagram/MermaidDiagram';

describe('normalizeMermaidChart', () => {
  it('returns empty string for empty input', () => {
    expect(normalizeMermaidChart('')).toBe('');
    expect(normalizeMermaidChart('   ')).toBe('');
  });

  it('prepends flowchart TD when diagram lacks any header', () => {
    const raw = `Client([Beauty Client]) --> BookingEngine[Branded Booking]`;
    const normalized = normalizeMermaidChart(raw);
    expect(normalized).toBe(`flowchart TD\n${raw}`);
  });

  it('prepends flowchart LR when LR orientation is detected in content', () => {
    const raw = `subgraph Client_Touchpoints ["Client Experience Channels (LR)"]
    InstagramBio["Instagram Bio Link"]
end`;
    const normalized = normalizeMermaidChart(raw);
    expect(normalized).toBe(`flowchart LR\n${raw}`);
  });

  it('preserves existing flowchart TD header intact', () => {
    const raw = `flowchart TD\nStart([Start]) --> End([End])`;
    expect(normalizeMermaidChart(raw)).toBe(raw);
  });

  it('preserves existing graph LR header intact', () => {
    const raw = `graph LR\nA --> B`;
    expect(normalizeMermaidChart(raw)).toBe(raw);
  });

  it('preserves existing sequenceDiagram header intact', () => {
    const raw = `sequenceDiagram\nAlice->>Bob: Hello`;
    expect(normalizeMermaidChart(raw)).toBe(raw);
  });

  it('handles frontmatter and places diagram header after frontmatter', () => {
    const raw = `---
title: My Custom Diagram
---
Client([Client]) --> Server([Server])`;
    const normalized = normalizeMermaidChart(raw);
    expect(normalized).toContain('flowchart TD');
    expect(normalized.startsWith('---\ntitle: My Custom Diagram\n---')).toBe(true);
  });
});

describe('In-Memory SVG Cache & Background Pre-rendering', () => {
  beforeEach(() => {
    clearMermaidCache();
    jest.clearAllMocks();
  });

  it('computes consistent cache keys for light and dark modes', () => {
    const chart = 'flowchart TD\nA --> B';
    expect(getMermaidCacheKey(chart, false)).toBe(`light::${chart}`);
    expect(getMermaidCacheKey(chart, true)).toBe(`dark::${chart}`);
  });

  it('allows manual get and set on the SVG cache', () => {
    const chart = 'graph TD\nX --> Y';
    expect(getCachedMermaidSvg(chart, false)).toBeUndefined();

    setCachedMermaidSvg(chart, false, '<svg id="manual-cached"></svg>');
    expect(getCachedMermaidSvg(chart, false)).toBe('<svg id="manual-cached"></svg>');
  });

  it('renderMermaidSvg caches result and avoids duplicate mermaid.render calls on cache hit', async () => {
    const chart = 'flowchart TD\nStep1 --> Step2';
    const svg1 = await renderMermaidSvg(chart, false);
    expect(svg1).toContain('<svg');
    expect(mermaid.render).toHaveBeenCalledTimes(1);

    // Second call with same chart & theme must return cached SVG synchronously from map
    const svg2 = await renderMermaidSvg(chart, false);
    expect(svg2).toBe(svg1);
    expect(mermaid.render).toHaveBeenCalledTimes(1); // No new mermaid.render call!
  });

  it('deduplicates simultaneous in-flight renders for the exact same chart', async () => {
    const chart = 'flowchart LR\nStart --> Finish';
    const [res1, res2] = await Promise.all([
      renderMermaidSvg(chart, false),
      renderMermaidSvg(chart, false),
    ]);

    expect(res1).toBe(res2);
    expect(mermaid.render).toHaveBeenCalledTimes(1);
  });

  it('preloadMermaidDiagrams warms up multiple diagrams into cache in background', async () => {
    const chart1 = 'flowchart TD\nA --> B';
    const chart2 = 'flowchart LR\nC --> D';

    preloadMermaidDiagrams([chart1, chart2], false);

    await waitFor(() => {
      expect(getCachedMermaidSvg(chart1, false)).toBeDefined();
      expect(getCachedMermaidSvg(chart2, false)).toBeDefined();
    });

    expect(getCachedMermaidSvg(chart1, false)).toContain('<svg');
    expect(getCachedMermaidSvg(chart2, false)).toContain('<svg');
  });
});

describe('MermaidDiagram Component Seamless Rendering & Cache Persistence', () => {
  beforeEach(() => {
    clearMermaidCache();
    jest.clearAllMocks();
  });

  it('renders SVG without showing loading spinner when SVG is already cached', () => {
    const chart = 'flowchart TD\nNodeA --> NodeB';
    const cachedSvg = '<svg id="instant-cached-svg"><text>Instant Diagram</text></svg>';
    setCachedMermaidSvg(chart, false, cachedSvg);

    const { container } = render(<MermaidDiagram chart={chart} />);

    // Should NOT display "Rendering Flowchart..."
    expect(screen.queryByText(/Rendering/i)).not.toBeInTheDocument();
    // Should display the cached SVG immediately on mount
    expect(container.querySelector('#instant-cached-svg')).toBeInTheDocument();
  });

  it('renders and stores in cache on initial mount when not cached', async () => {
    const chart = 'flowchart TD\nColdNode1 --> ColdNode2';

    const { container } = render(<MermaidDiagram chart={chart} />);

    await waitFor(() => {
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    expect(getCachedMermaidSvg(chart, false)).toBeDefined();
  });

  it('preserves cached SVG instantly when component unmounts and remounts (simulating scroll exit and re-entry)', async () => {
    const chart = 'flowchart TD\nPersistentA --> PersistentB';

    // First mount: renders and caches
    const { unmount } = render(<MermaidDiagram chart={chart} />);
    await waitFor(() => {
      expect(getCachedMermaidSvg(chart, false)).toBeDefined();
    });

    // Unmount (user scrolls out of view)
    unmount();

    // Re-mount (user scrolls back into view): MUST render synchronously with 0ms loading spinner
    const { container: reContainer } = render(<MermaidDiagram chart={chart} />);
    expect(screen.queryByText(/Rendering/i)).not.toBeInTheDocument();
    expect(reContainer.querySelector('svg')).toBeInTheDocument();
  });

  it('switches view mode to code and back to diagram cleanly', async () => {
    const chart = 'flowchart TD\nToggleA --> ToggleB';
    render(<MermaidDiagram chart={chart} />);

    await waitFor(() => {
      expect(screen.getByTitle(/View Mermaid Source DSL/i)).toBeInTheDocument();
    });

    // Toggle to source view
    act(() => {
      screen.getByTitle(/View Mermaid Source DSL/i).click();
    });

    expect(screen.getByTestId('code-view')).toBeInTheDocument();

    // Toggle back to diagram view
    act(() => {
      screen.getByTitle(/View Visual Diagram/i).click();
    });

    expect(screen.queryByTestId('code-view')).not.toBeInTheDocument();
  });
});
