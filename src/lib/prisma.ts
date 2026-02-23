import { PrismaClient } from '@prisma/client';

// PrismaClient is attached to the `global` object in development to prevent
// exhausting your database connection limit during hot reloading.
// https://pris.ly/d/help/next-js-best-practices

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaShutdownHandlersRegistered?: boolean;
};

// Build connection URL with pool settings
function getDatabaseUrl(): string {
  const baseUrl = process.env.DATABASE_URL || '';

  if (!baseUrl) {
    throw new Error('DATABASE_URL is not set');
  }
  
  // If URL already has pool params, return as-is
  if (baseUrl.includes('connection_limit') || baseUrl.includes('pool_timeout')) {
    return baseUrl;
  }
  
  // Add connection pool parameters
  const separator = baseUrl.includes('?') ? '&' : '?';
  // Increase connection limit to 20 and timeout to 30 seconds
  return `${baseUrl}${separator}connection_limit=20&pool_timeout=30`;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' 
      ? ['error', 'warn'] 
      : ['error'],
    datasources: {
      db: {
        url: getDatabaseUrl(),
      },
    },
  });

// Log slow queries in development
if (process.env.NODE_ENV === 'development') {
  prisma.$use(async (params, next) => {
    const before = Date.now();
    const result = await next(params);
    const after = Date.now();
    
    if (after - before > 1000) {
      console.warn(`⚠️ Slow query (${after - before}ms): ${params.model}.${params.action}`);
    }
    
    return result;
  });
}

// Always cache the prisma instance to prevent connection pool exhaustion
globalForPrisma.prisma = prisma;

// Graceful shutdown handlers
const handleShutdown = async () => {
  console.log('Disconnecting Prisma client...');
  await prisma.$disconnect();
  process.exit(0);
};

// Only register shutdown handlers once in non-serverless environments
if (
  typeof process !== 'undefined' &&
  typeof process.on === 'function' &&
  !globalForPrisma.prismaShutdownHandlersRegistered
) {
  globalForPrisma.prismaShutdownHandlersRegistered = true;
  process.once('SIGINT', handleShutdown);
  process.once('SIGTERM', handleShutdown);
}

export default prisma;
