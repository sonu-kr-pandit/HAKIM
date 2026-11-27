import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

// Canonical fallback database URL provided by user
const DEFAULT_DATABASE_URL =
  "postgresql://neondb_owner:npg_7KsVqtZCeuz1@ep-twilight-fire-bdblp7xz.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require";

// Clean the database URL for Neon's HTTP serverless driver:
// 1. Direct compute endpoint (without '-pooler') connects directly to the HTTP proxy without PgBouncer TCP overhead
// 2. Remove 'channel_binding=require' which is specific to PostgreSQL TCP SCRAM-SHA-256 auth and can fail over HTTP
export function cleanDatabaseUrl(rawUrl?: string): string {
  const url = rawUrl || process.env.DATABASE_URL || DEFAULT_DATABASE_URL;
  return url
    .replace("-pooler.", ".")
    .replace("&channel_binding=require", "")
    .replace("?channel_binding=require&", "?")
    .replace("?channel_binding=require", "");
}

// Configure custom fetch function with retry backoff and cache: 'no-store':
// 1. Prevents Next.js Turbopack / App Router from caching or intercepting POST queries
// 2. Automatically handles cold-start latency when Neon compute resumes from auto-suspend
neonConfig.fetchFunction = async (input: RequestInfo | URL, init?: RequestInit) => {
  let attempts = 0;
  const maxAttempts = 3;

  while (attempts < maxAttempts) {
    try {
      attempts++;
      return await fetch(input, {
        ...init,
        cache: 'no-store',
      });
    } catch (error: any) {
      // Re-throw Next.js internal dynamic server bailouts immediately
      if (
        error?.digest === 'DYNAMIC_SERVER_USAGE' ||
        error?.message?.includes('Dynamic server usage') ||
        error?.digest?.startsWith('NEXT_')
      ) {
        throw error;
      }

      if (attempts >= maxAttempts) {
        throw error;
      }
      // Exponential backoff: 800ms, 1600ms
      await new Promise((resolve) => setTimeout(resolve, 800 * attempts));
    }
  }

  return fetch(input, init);
};

// Create the dynamic Neon client
function createDbInstance() {
  const connectionString = cleanDatabaseUrl();
  const sql = neon(connectionString);
  return drizzle(sql, { schema });
}

export type AppDatabase = ReturnType<typeof createDbInstance>;

// Export singleton proxy that always delegates to an initialized instance
let _dbInstance: AppDatabase | null = null;

export const db = new Proxy({} as AppDatabase, {
  get(_target, prop, receiver) {
    if (!_dbInstance) {
      _dbInstance = createDbInstance();
    }
    return Reflect.get(_dbInstance, prop, receiver);
  },
});
