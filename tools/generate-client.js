#!/usr/bin/env node

/**
 * OpenAPI Client Generator
 *
 * This tool generates TypeScript client code from OpenAPI specifications.
 * It reads OpenAPI JSON files from module packages and generates typed
 * API clients for use in frontend applications.
 *
 * Usage:
 *   node tools/generate-client.js [module]
 *
 * Example:
 *   node tools/generate-client.js tasks
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

async function main() {
  const moduleName = process.argv[2];

  if (!moduleName) {
    console.log('Usage: node tools/generate-client.js <module>');
    console.log('Example: node tools/generate-client.js tasks');
    process.exit(1);
  }

  console.log(`🔧 Generating client for module: ${moduleName}`);

  // Find OpenAPI spec for the module
  const openapiPath = path.join(
    process.cwd(),
    `packages/${moduleName}/api/src/openapi.ts`
  );

  if (!fs.existsSync(openapiPath)) {
    console.error(`❌ OpenAPI spec not found: ${openapiPath}`);
    console.log('   Make sure the module has an openapi.ts file in packages/<module>/api/src/');
    process.exit(1);
  }

  const clientDir = path.join(process.cwd(), `packages/${moduleName}/client/src`);

  // Ensure client directory exists
  fs.mkdirSync(clientDir, { recursive: true });

  console.log(`📦 Client directory: ${clientDir}`);

  // Generate api.ts template
  const apiTemplate = generateApiTemplate(moduleName);
  const apiPath = path.join(clientDir, 'api.ts');

  // Only write if file doesn't exist (don't overwrite customizations)
  if (!fs.existsSync(apiPath)) {
    fs.writeFileSync(apiPath, apiTemplate);
    console.log(`  ✓ Generated api.ts`);
  } else {
    console.log(`  ⏭ api.ts already exists, skipping`);
  }

  // Generate hooks.ts template
  const hooksTemplate = generateHooksTemplate(moduleName);
  const hooksPath = path.join(clientDir, 'hooks.ts');

  if (!fs.existsSync(hooksPath)) {
    fs.writeFileSync(hooksPath, hooksTemplate);
    console.log(`  ✓ Generated hooks.ts`);
  } else {
    console.log(`  ⏭ hooks.ts already exists, skipping`);
  }

  // Generate context.tsx template
  const contextTemplate = generateContextTemplate(moduleName);
  const contextPath = path.join(clientDir, 'context.tsx');

  if (!fs.existsSync(contextPath)) {
    fs.writeFileSync(contextPath, contextTemplate);
    console.log(`  ✓ Generated context.tsx`);
  } else {
    console.log(`  ⏭ context.tsx already exists, skipping`);
  }

  // Generate index.ts
  const indexTemplate = generateIndexTemplate(moduleName);
  const indexPath = path.join(clientDir, 'index.ts');

  if (!fs.existsSync(indexPath)) {
    fs.writeFileSync(indexPath, indexTemplate);
    console.log(`  ✓ Generated index.ts`);
  } else {
    console.log(`  ⏭ index.ts already exists, skipping`);
  }

  console.log(`\n✅ Client generated successfully for ${moduleName}`);
  console.log('   Review the generated files and customize as needed.');
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function generateApiTemplate(moduleName) {
  const Name = capitalize(moduleName);
  const name = moduleName.toLowerCase();

  return `import { createFetchClient, type FetchClient } from '@org/api-client';
import type { PaginatedResponse } from '@org/types';
// TODO: Import types from @org/${name}-api
// import type { ${Name}, Create${Name}Dto, Update${Name}Dto, ${Name}Filters } from '@org/${name}-api';

// Temporary types - replace with imports from @org/${name}-api
interface ${Name} {
  id: string;
  // Add fields
}

interface Create${Name}Dto {
  // Add fields
}

interface Update${Name}Dto {
  // Add fields
}

interface ${Name}Filters {
  // Add fields
}

export function create${Name}Api(client: FetchClient) {
  return {
    getAll: (filters?: ${Name}Filters) =>
      client.get<PaginatedResponse<${Name}>>('/${name}s', { params: filters as any }),

    getById: (id: string) =>
      client.get<${Name}>(\`/${name}s/\${id}\`),

    create: (data: Create${Name}Dto) =>
      client.post<${Name}>('/${name}s', data),

    update: (id: string, data: Update${Name}Dto) =>
      client.patch<${Name}>(\`/${name}s/\${id}\`, data),

    delete: (id: string) =>
      client.delete<void>(\`/${name}s/\${id}\`),
  };
}

export type ${Name}Api = ReturnType<typeof create${Name}Api>;
`;
}

function generateHooksTemplate(moduleName) {
  const Name = capitalize(moduleName);
  const name = moduleName.toLowerCase();

  return `import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { use${Name}sContext } from './context';
// TODO: Import types from @org/${name}-api
// import type { ${Name}Filters, Create${Name}Dto, Update${Name}Dto } from '@org/${name}-api';

// Query keys centralizados
export const ${name}Keys = {
  all: ['${name}s'] as const,
  lists: () => [...${name}Keys.all, 'list'] as const,
  list: (filters: any) => [...${name}Keys.lists(), filters] as const,
  details: () => [...${name}Keys.all, 'detail'] as const,
  detail: (id: string) => [...${name}Keys.details(), id] as const,
};

export function use${Name}s(filters?: any) {
  const { api } = use${Name}sContext();

  return useQuery({
    queryKey: ${name}Keys.list(filters ?? {}),
    queryFn: () => api.getAll(filters),
  });
}

export function use${Name}(id: string) {
  const { api } = use${Name}sContext();

  return useQuery({
    queryKey: ${name}Keys.detail(id),
    queryFn: () => api.getById(id),
    enabled: !!id,
  });
}

export function useCreate${Name}() {
  const { api } = use${Name}sContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => api.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ${name}Keys.lists() });
    },
  });
}

export function useUpdate${Name}() {
  const { api } = use${Name}sContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ${name}Keys.detail(id) });
      queryClient.invalidateQueries({ queryKey: ${name}Keys.lists() });
    },
  });
}

export function useDelete${Name}() {
  const { api } = use${Name}sContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ${name}Keys.lists() });
    },
  });
}
`;
}

function generateContextTemplate(moduleName) {
  const Name = capitalize(moduleName);
  const name = moduleName.toLowerCase();

  return `import { createContext, useContext, useMemo, ReactNode } from 'react';
import { createFetchClient } from '@org/api-client';
import { create${Name}Api, ${Name}Api } from './api';

interface ${Name}sContextValue {
  api: ${Name}Api;
}

const ${Name}sContext = createContext<${Name}sContextValue | null>(null);

interface ${Name}sProviderProps {
  children: ReactNode;
  baseUrl: string;
  getToken: () => Promise<string>;
  onUnauthorized?: () => void;
}

export function ${Name}sProvider({
  children,
  baseUrl,
  getToken,
  onUnauthorized,
}: ${Name}sProviderProps) {
  const api = useMemo(() => {
    const client = createFetchClient({
      baseUrl,
      getToken,
      onUnauthorized,
      retry: {
        maxRetries: 3,
        baseDelay: 1000,
        maxDelay: 5000,
      },
    });
    return create${Name}Api(client);
  }, [baseUrl, getToken, onUnauthorized]);

  return (
    <${Name}sContext.Provider value={{ api }}>
      {children}
    </${Name}sContext.Provider>
  );
}

export function use${Name}sContext() {
  const context = useContext(${Name}sContext);
  if (!context) {
    throw new Error('use${Name}sContext must be used within a ${Name}sProvider');
  }
  return context;
}
`;
}

function generateIndexTemplate(moduleName) {
  const Name = capitalize(moduleName);

  return `export { create${Name}Api, type ${Name}Api } from './api';
export { ${Name}sProvider, use${Name}sContext } from './context';
export * from './hooks';
`;
}

main().catch((error) => {
  console.error('❌ Error generating client:', error);
  process.exit(1);
});
