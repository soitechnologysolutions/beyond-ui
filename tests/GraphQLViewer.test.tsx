import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('../src/components/CodeHighlight/CodeHighlight', () => ({
  CodeHighlight: ({ code, language }: any) => (
    <pre data-testid="code-view" data-language={language}>
      {code}
    </pre>
  ),
}));

import { GraphQLViewer } from '../src/components/Blog/GraphQLViewer';
import {
  parseGraphQLMetadata,
  generateMockGraphQLResponse,
  buildCurlCommand,
} from '../src/components/Blog/hooks/useGraphQLViewer';

// Mock clipboard
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn().mockImplementation(() => Promise.resolve()),
  },
});

describe('GraphQLViewer & useGraphQLViewer Hook', () => {
  const sampleQuery = `
# Variables:
# { "slug": "why-we-bet-on-typescript-graphql" }
query GetBlogPost($slug: String!) {
  blogArticle(identifier: $slug) {
    id
    title
    content
    category
  }
}
  `.trim();

  const sampleMutation = `
mutation CreateComment($input: JSON!) {
  addBlogArticleComment(input: $input) {
    success
    commentId
  }
}
  `.trim();

  const sampleSchema = `
type BlogArticle {
  id: ID!
  title: String!
  slug: String!
  content: String!
  category: String
}
  `.trim();

  describe('1. Parsing & Helper Logic', () => {
    it('correctly parses query operation type and name', () => {
      const meta = parseGraphQLMetadata(sampleQuery);
      expect(meta.operationType).toBe('QUERY');
      expect(meta.operationName).toBe('GetBlogPost');
      expect(meta.hasVariables).toBe(true);
      expect(meta.extractedVariables).toEqual({
        slug: 'why-we-bet-on-typescript-graphql',
      });
    });

    it('correctly parses mutation operation type and name', () => {
      const meta = parseGraphQLMetadata(sampleMutation);
      expect(meta.operationType).toBe('MUTATION');
      expect(meta.operationName).toBe('CreateComment');
      expect(meta.hasVariables).toBe(false);
    });

    it('correctly parses schema SDL operation type', () => {
      const meta = parseGraphQLMetadata(sampleSchema);
      expect(meta.operationType).toBe('SCHEMA');
      expect(meta.operationName).toContain('BlogArticle');
    });

    it('generates valid bash cURL command with headers and payload', () => {
      const curl = buildCurlCommand(
        'https://api.zenora.soi.io/graphql',
        sampleQuery,
        { slug: 'test' },
        { 'X-Tenant-ID': 'tenant_123' }
      );
      expect(curl).toContain('curl -X POST "https://api.zenora.soi.io/graphql"');
      expect(curl).toContain('-H "Content-Type: application/json"');
      expect(curl).toContain('-H "X-Tenant-ID: tenant_123"');
      expect(curl).toContain('GetBlogPost');
    });

    it('generates realistic mock response for offline resilience', () => {
      const meta = parseGraphQLMetadata(sampleQuery);
      const mockRes = generateMockGraphQLResponse(meta, { slug: 'test-slug' });
      expect(mockRes).toBeDefined();
      expect(mockRes.data).toBeDefined();
      expect(mockRes.data.blogArticle).toBeDefined();
      expect(mockRes.data.blogArticle.identifier).toBe('test-slug');
      expect(mockRes.extensions.server).toContain('Zenora GraphQL Engine');
    });
  });

  describe('2. UI Component Rendering & Mobile-First Controls', () => {
    it('renders operation badge, operation title, and mobile touch action buttons', () => {
      render(
        <GraphQLViewer
          code={sampleQuery}
          endpoint="/graphql"
        />
      );

      expect(screen.getByText('QUERY')).toBeInTheDocument();
      expect(screen.getByText('GetBlogPost')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /run/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /copy/i })).toBeInTheDocument();
    });

    it('allows responsive mobile tab switching between Operation, Variables, Headers, Response, and cURL', async () => {
      render(
        <GraphQLViewer
          code={sampleQuery}
          endpoint="/graphql"
        />
      );

      // Verify Operation tab active by default
      expect(screen.getByRole('tab', { name: /operation/i })).toBeInTheDocument();

      // Click Variables tab
      const varTab = screen.getByRole('tab', { name: /variables/i });
      fireEvent.click(varTab);

      // Check that variables textarea is rendered with extracted variable
      const textarea = screen.getByLabelText('GraphQL Variables JSON');
      expect(textarea).toBeInTheDocument();
      expect(textarea).toHaveValue(
        JSON.stringify({ slug: 'why-we-bet-on-typescript-graphql' }, null, 2)
      );

      // Click Headers tab
      const headersTab = screen.getByRole('tab', { name: /headers/i });
      fireEvent.click(headersTab);
      expect(screen.getByText(/application\/json/i)).toBeInTheDocument();

      // Click cURL tab
      const curlTab = screen.getByRole('tab', { name: /curl/i });
      fireEvent.click(curlTab);
      expect(screen.getByText(/curl -X POST/i)).toBeInTheDocument();
    });

    it('toggles word wrap on button tap without breaking container', () => {
      render(
        <GraphQLViewer
          code={sampleQuery}
        />
      );

      const wrapBtn = screen.getByLabelText('Toggle word wrap');
      expect(wrapBtn).toBeInTheDocument();
      fireEvent.click(wrapBtn);
      // Clicking toggles without error
      expect(wrapBtn).toBeInTheDocument();
    });

    it('executes operation and renders response payload with latency badge', async () => {
      // Mock fetch
      const mockFetch = jest.fn().mockImplementation(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              data: {
                blogArticle: {
                  id: 'art_123',
                  title: 'Why We Bet on TypeScript and GraphQL',
                },
              },
            }),
        })
      );
      (global as any).fetch = mockFetch;

      render(
        <GraphQLViewer
          code={sampleQuery}
          endpoint="/graphql"
        />
      );

      const runBtn = screen.getByRole('button', { name: /run/i });
      fireEvent.click(runBtn);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          '/graphql',
          expect.objectContaining({
            method: 'POST',
            body: expect.stringContaining('GetBlogPost'),
          })
        );
      });

      // Switches automatically to response view
      await waitFor(() => {
        expect(screen.getByText(/Status: 200 OK/i)).toBeInTheDocument();
      });
    });

    it('gracefully falls back to simulated response if network fails or offline', async () => {
      (global as any).fetch = jest.fn().mockRejectedValue(new Error('Network error / offline'));

      render(
        <GraphQLViewer
          code={sampleQuery}
          endpoint="/graphql"
        />
      );

      const runBtn = screen.getByRole('button', { name: /run/i });
      fireEvent.click(runBtn);

      await waitFor(() => {
        expect(screen.getByText(/Simulated Response/i)).toBeInTheDocument();
        expect(screen.getByText(/Status: 200 OK/i)).toBeInTheDocument();
      });
    });

    it('copies content to clipboard on mobile copy tap with feedback', async () => {
      render(
        <GraphQLViewer
          code={sampleQuery}
          endpoint="/graphql"
        />
      );

      const copyBtn = screen.getByRole('button', { name: /copy/i });
      fireEvent.click(copyBtn);

      await waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalled();
      });
    });

    it('opens and closes fullscreen responsive modal dialog', async () => {
      render(
        <GraphQLViewer
          code={sampleQuery}
          endpoint="/graphql"
        />
      );

      const fullscreenBtn = screen.getByLabelText('Expand Fullscreen Explorer');
      fireEvent.click(fullscreenBtn);

      expect(
        screen.getByRole('dialog', { name: /GraphQL Explorer Fullscreen View/i })
      ).toBeInTheDocument();

      const closeBtn = screen.getByTitle('Close Fullscreen View');
      fireEvent.click(closeBtn);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('renders SCHEMA badge and omits run button for pure type definitions', () => {
      render(
        <GraphQLViewer
          code={sampleSchema}
        />
      );

      expect(screen.getByText('SCHEMA')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^run$/i })).not.toBeInTheDocument();
    });
  });
});
