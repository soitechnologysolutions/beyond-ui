jest.mock('mermaid', () => ({
  __esModule: true,
  default: {
    initialize: jest.fn(),
    render: jest.fn().mockResolvedValue({ svg: '<svg></svg>' }),
  },
}));

jest.mock('../src/components/CodeHighlight/CodeHighlight', () => ({
  CodeHighlight: ({ code }: any) => <pre>{code}</pre>,
}));

import { normalizeMermaidChart } from '../src/components/Diagram/MermaidDiagram';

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
