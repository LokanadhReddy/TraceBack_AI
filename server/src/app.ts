import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { env, hasFirebaseAdminConfig, hasGeminiConfig, isDemoMode } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/authRoutes.js';
import { reportRouter } from './routes/reportRoutes.js';
import { matchRouter } from './routes/matchRoutes.js';
import { verificationRouter } from './routes/verificationRoutes.js';
import { recoveryRouter } from './routes/recoveryRoutes.js';
import { notificationRouter } from './routes/notificationRoutes.js';
import { chatRouter } from './routes/chatRoutes.js';
import { adminRouter } from './routes/adminRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(
    cors({
      origin: env.nodeEnv === 'production' ? true : env.clientUrl,
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '2mb' }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  // Health check for Google Cloud Run
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'traceback-ai',
      timestamp: new Date().toISOString(),
      demoMode: isDemoMode,
      geminiConfigured: hasGeminiConfig,
      firebaseConfigured: hasFirebaseAdminConfig,
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/reports', reportRouter);
  app.use('/api/matches', matchRouter);
  app.use('/api/verifications', verificationRouter);
  app.use('/api/recoveries', recoveryRouter);
  app.use('/api/notifications', notificationRouter);
  app.use('/api/chat', chatRouter);
  app.use('/api/admin', adminRouter);

  // Serve built React frontend in production
  const clientDistPath = path.resolve(__dirname, '../../../../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
