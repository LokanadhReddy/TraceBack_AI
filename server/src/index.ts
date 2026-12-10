import { createApp } from './app.js';
import { env, hasFirebaseAdminConfig, hasGeminiConfig, isDemoMode } from './config/env.js';
import { logger } from './config/logger.js';

const app = createApp();

app.listen(env.port, '0.0.0.0', () => {
  logger.info('TraceBack AI server listening', {
    port: env.port,
    host: '0.0.0.0',
    demoMode: isDemoMode,
    geminiConfigured: hasGeminiConfig,
    firebaseConfigured: hasFirebaseAdminConfig,
  });
});
