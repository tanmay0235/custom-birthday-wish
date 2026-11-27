import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();
    console.log('[DB] Connected to MongoDB');
  } catch (error: unknown) {
    if (env.NODE_ENV === 'production') {
      throw error;
    }
    const reason = error instanceof Error ? error.message : 'Unknown error';
    console.warn(
      `[DB] MongoDB unreachable (${reason}). Starting in local dev preview mode with in-memory Stage 2 SessionStore.`,
    );
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(
      `[Server] Listening on http://localhost:${env.PORT} (unlock target: ${env.UNLOCK_TIME_ISO})`,
    );
  });

  const shutdown = (signal: NodeJS.Signals): void => {
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
    server.close((closeError?: Error) => {
      if (closeError) {
        console.error('[Server] Error closing HTTP server:', closeError);
      }
      void disconnectDatabase()
        .then(() => {
          console.log('[DB] Disconnected from MongoDB');
          process.exit(closeError ? 1 : 0);
        })
        .catch((dbError: unknown) => {
          console.error('[DB] Error disconnecting from MongoDB:', dbError);
          process.exit(1);
        });
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

void bootstrap().catch((error: unknown) => {
  console.error('[Bootstrap] Fatal startup error:', error);
  process.exit(1);
});
