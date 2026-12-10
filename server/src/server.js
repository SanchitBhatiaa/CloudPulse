import env from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import createApp from './app.js';

async function startServer() {
  try {
    await connectDatabase(env.mongodbUri);
    console.log(`[DB] Connected to MongoDB at ${env.mongodbUri}`);

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`[API] CloudPulse server listening on http://localhost:${env.port}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[${signal}] Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[Startup Error] Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
