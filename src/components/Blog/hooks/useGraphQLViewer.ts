import { useState, useCallback, useMemo } from 'react';

export type GraphQLOperationType = 'QUERY' | 'MUTATION' | 'SUBSCRIPTION' | 'SCHEMA';

export interface ParsedGraphQLMetadata {
  operationType: GraphQLOperationType;
  operationName: string;
  extractedVariables: Record<string, any>;
  cleanCode: string;
  hasVariables: boolean;
}

/**
 * Extracts operation type, operation name, and commented variables from raw GraphQL code.
 */
export function parseGraphQLMetadata(rawCode: string, fallbackTitle?: string): ParsedGraphQLMetadata {
  const code = (rawCode || '').trim();

  // 1. Detect Operation Type
  let operationType: GraphQLOperationType = 'QUERY';
  if (/^\s*(?:type|input|enum|interface|union|scalar|schema|extend)\b/i.test(code)) {
    operationType = 'SCHEMA';
  } else if (/\bmutation\b/i.test(code)) {
    operationType = 'MUTATION';
  } else if (/\bsubscription\b/i.test(code)) {
    operationType = 'SUBSCRIPTION';
  } else {
    operationType = 'QUERY';
  }

  // 2. Detect Operation Name
  let operationName = fallbackTitle || '';
  if (!operationName) {
    const nameMatch = /\b(?:query|mutation|subscription)\s+([A-Za-z0-9_]+)/i.exec(code);
    if (nameMatch && nameMatch[1]) {
      operationName = nameMatch[1];
    } else if (operationType === 'SCHEMA') {
      const typeMatch = /\b(?:type|input|enum|interface|union)\s+([A-Za-z0-9_]+)/i.exec(code);
      operationName = typeMatch ? `${typeMatch[1]} Schema` : 'GraphQL SDL';
    } else {
      operationName = 'GraphQL Operation';
    }
  }

  // 3. Extract variables from comments e.g.
  // # Variables:
  // # { "slug": "why-we-bet-on-typescript-graphql" }
  let extractedVariables: Record<string, any> = {};
  const varCommentBlockRegex = /#\s*Variables?:\s*\n((?:#\s*[^\n]*\n?)+)/i;
  const singleLineVarRegex = /#\s*Variables?:\s*(\{.*\})/i;

  const singleMatch = singleLineVarRegex.exec(code);
  if (singleMatch && singleMatch[1]) {
    try {
      extractedVariables = JSON.parse(singleMatch[1]);
    } catch {
      // Ignored if invalid json
    }
  } else {
    const blockMatch = varCommentBlockRegex.exec(code);
    if (blockMatch && blockMatch[1]) {
      const jsonLines = blockMatch[1]
        .split('\n')
        .map((l) => l.replace(/^\s*#\s?/, '').trim())
        .join('');
      try {
        extractedVariables = JSON.parse(jsonLines);
      } catch {
        // Ignored if invalid json
      }
    }
  }

  return {
    operationType,
    operationName,
    extractedVariables,
    cleanCode: code,
    hasVariables: Object.keys(extractedVariables).length > 0,
  };
}

/**
 * Generates a realistic mock JSON response when offline or testing without live API connection.
 */
export function generateMockGraphQLResponse(
  metadata: ParsedGraphQLMetadata,
  variables: Record<string, any> = {}
): Record<string, any> {
  const { operationType, operationName, cleanCode } = metadata;

  if (operationType === 'SCHEMA') {
    return {
      data: {
        __schema: {
          types: [
            {
              name: operationName.replace(/\s+Schema$/, ''),
              kind: 'OBJECT',
              description: 'Generated GraphQL Schema definition',
            },
          ],
        },
      },
      extensions: {
        engine: 'Zenora Schema Registry v2.4.8',
        status: 'VALID_SDL',
      },
    };
  }

  // Detect query fields
  const fieldMatches = cleanCode.match(/[a-zA-Z0-9_]+(?=\s*\{|\s*\()/g) || [];
  const primaryField = fieldMatches[1] || (operationType === 'MUTATION' ? 'result' : 'data');

  if (/blogArticle/i.test(cleanCode)) {
    const slug = variables.identifier || variables.slug || 'why-we-bet-on-typescript-graphql';
    return {
      data: {
        blogArticle: {
          id: 'art_01j98ab762e',
          identifier: slug,
          title: 'Why We Bet on TypeScript, GraphQL, and PostgreSQL',
          slug,
          excerpt: 'A deep dive into our core technical choices, trade-offs evaluated, and how strong schema contracts accelerated our release velocity.',
          category: 'Tech Stack & Best Practices',
          readingTime: 6,
          status: 'published',
          publishedAt: new Date().toISOString(),
          tags: ['TypeScript', 'GraphQL', 'Next.js', 'PostgreSQL'],
          author: {
            id: 'usr_architect_01',
            name: 'Principal Platform Architect',
            role: 'Engineering Lead',
          },
        },
      },
      extensions: {
        executionTimeMs: 28,
        cacheStatus: 'HIT_L1',
        server: 'Zenora GraphQL Engine v2.4.8',
        mode: 'Simulated Execution (Offline & Documentation Resilience)',
      },
    };
  }

  if (/blogArticles/i.test(cleanCode)) {
    return {
      data: {
        blogArticles: [
          {
            id: 'art_01',
            title: 'Why We Bet on TypeScript, GraphQL, and PostgreSQL',
            category: 'Tech Stack & Best Practices',
            readingTime: 6,
          },
          {
            id: 'art_02',
            title: 'Building Resilient Multi-Tenant Architecture with Beyond UI',
            category: 'Architecture',
            readingTime: 8,
          },
        ],
      },
      extensions: {
        executionTimeMs: 32,
        server: 'Zenora GraphQL Engine v2.4.8',
        mode: 'Simulated Execution',
      },
    };
  }

  return {
    data: {
      [primaryField]: {
        success: true,
        message: `${operationName} executed successfully`,
        timestamp: new Date().toISOString(),
        inputEcho: variables,
      },
    },
    extensions: {
      executionTimeMs: 24,
      server: 'Zenora GraphQL Engine v2.4.8',
      mode: 'Simulated Execution',
    },
  };
}

/**
 * Builds a valid, ready-to-paste Bash cURL command.
 */
export function buildCurlCommand(
  endpoint: string,
  query: string,
  variables: Record<string, any> = {},
  headers: Record<string, string> = {}
): string {
  const mergedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...headers,
  };

  const headerFlags = Object.entries(mergedHeaders)
    .map(([k, v]) => `-H "${k}: ${v}"`)
    .join(' \\\n  ');

  const payload = JSON.stringify({
    query: query.trim(),
    variables: Object.keys(variables).length > 0 ? variables : undefined,
  });

  // Escape single quotes for bash
  const escapedPayload = payload.replace(/'/g, `'\\''`);

  return `curl -X POST "${endpoint}" \\\n  ${headerFlags} \\\n  -d '${escapedPayload}'`;
}

export interface UseGraphQLViewerOptions {
  code: string;
  title?: string;
  endpoint?: string;
  initialVariables?: string | Record<string, any>;
  headers?: Record<string, string>;
  mockResponse?: Record<string, any>;
}

export function useGraphQLViewer({
  code,
  title,
  endpoint = '/graphql',
  initialVariables,
  headers: customHeaders = {},
  mockResponse: customMockResponse,
}: UseGraphQLViewerOptions) {
  const metadata = useMemo(() => parseGraphQLMetadata(code, title), [code, title]);

  // Variables state (as string for user-editable JSON editor)
  const [variablesText, setVariablesText] = useState<string>(() => {
    if (typeof initialVariables === 'string') {
      return initialVariables;
    }
    if (initialVariables && typeof initialVariables === 'object') {
      return JSON.stringify(initialVariables, null, 2);
    }
    if (Object.keys(metadata.extractedVariables).length > 0) {
      return JSON.stringify(metadata.extractedVariables, null, 2);
    }
    return '{\n  \n}';
  });

  const [variablesError, setVariablesError] = useState<string | null>(null);

  // Headers state
  const headers = useMemo(() => {
    const token =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem('beyond_cloud_access_token') ||
          localStorage.getItem('beyond_cloud_token') ||
          localStorage.getItem('token')
        : null;

    const base: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...customHeaders,
    };

    if (token && !base.Authorization && !base.authorization) {
      base.Authorization = `Bearer ${token}`;
    }

    return base;
  }, [customHeaders]);

  // Execution state
  const [isRunning, setIsRunning] = useState(false);
  const [response, setResponse] = useState<Record<string, any> | null>(() => {
    if (customMockResponse) return customMockResponse;
    return null;
  });
  const [responseStatus, setResponseStatus] = useState<number | null>(customMockResponse ? 200 : null);
  const [responseLatency, setResponseLatency] = useState<number | null>(customMockResponse ? 28 : null);
  const [responseSource, setResponseSource] = useState<'network' | 'simulated'>(
    customMockResponse ? 'simulated' : 'network'
  );
  const [copiedTab, setCopiedTab] = useState<string | null>(null);

  // Parsed variables getter
  const getParsedVariables = useCallback((): Record<string, any> => {
    if (!variablesText.trim() || variablesText.trim() === '{}') {
      setVariablesError(null);
      return {};
    }
    try {
      const parsed = JSON.parse(variablesText);
      setVariablesError(null);
      return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch (err: any) {
      setVariablesError(`Invalid JSON in variables: ${err?.message || 'Syntax error'}`);
      return {};
    }
  }, [variablesText]);

  // Execute operation
  const runQuery = useCallback(async () => {
    setIsRunning(true);
    const startTime = Date.now();
    const vars = getParsedVariables();

    try {
      const responsePromise = fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query: metadata.cleanCode,
          variables: vars,
        }),
      });

      // Timeout after 6 seconds to fall back to simulated execution
      const timeoutPromise = new Promise<Response>((_, reject) =>
        setTimeout(() => reject(new Error('GraphQL query timed out')), 6000)
      );

      const res = await Promise.race([responsePromise, timeoutPromise]);
      const elapsed = Date.now() - startTime;

      if (res.ok) {
        const json = await res.json();
        setResponse(json);
        setResponseStatus(res.status);
        setResponseLatency(elapsed);
        setResponseSource('network');
      } else {
        // HTTP error (e.g. 401 or 500)
        let errorBody: any = null;
        try {
          errorBody = await res.json();
        } catch {
          errorBody = { error: `HTTP ${res.status}: ${res.statusText}` };
        }
        setResponse(errorBody);
        setResponseStatus(res.status);
        setResponseLatency(elapsed);
        setResponseSource('network');
      }
    } catch (networkErr) {
      // Graceful fallback to realistic simulated GraphQL response for offline / documentation viewing
      const elapsed = Date.now() - startTime;
      const simulatedData = customMockResponse || generateMockGraphQLResponse(metadata, vars);
      setResponse(simulatedData);
      setResponseStatus(200);
      setResponseLatency(elapsed || 32);
      setResponseSource('simulated');
    } finally {
      setIsRunning(false);
    }
  }, [endpoint, headers, metadata, getParsedVariables, customMockResponse]);

  // Copy helper
  const copyToClipboard = useCallback(async (text: string, tabId: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else if (typeof document !== 'undefined') {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedTab(tabId);
      setTimeout(() => setCopiedTab(null), 2000);
      return true;
    } catch {
      return false;
    }
  }, []);

  // Formatted cURL command
  const curlCommand = useMemo(() => {
    let parsedVars: Record<string, any> = {};
    try {
      parsedVars = JSON.parse(variablesText);
    } catch {
      parsedVars = metadata.extractedVariables;
    }
    return buildCurlCommand(endpoint, metadata.cleanCode, parsedVars, headers);
  }, [endpoint, metadata, variablesText, headers]);

  return {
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
  };
}
