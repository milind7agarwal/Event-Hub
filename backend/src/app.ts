import express from 'express';
import cors from 'cors';
import type { AppDatabase } from './db/database.js';
import { SqliteUserRepository } from './repositories/userRepository.js';
import { AuthService } from './services/authService.js';
import { AuthController } from './controllers/authController.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

/**
 * Constructs and configures the Express application with injected SQLite database.
 */
export function createApp(db: AppDatabase) {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || '*'
    })
  );
  app.use(express.json());

  const userRepository = new SqliteUserRepository(db);
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authController));

  app.use(errorHandler);
  return app;
}
