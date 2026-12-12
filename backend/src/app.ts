import express from 'express';
import cors from 'cors';
import type { AppDatabase } from './db/database.js';
import { SqliteUserRepository } from './repositories/userRepository.js';
import { SqliteEventRepository } from './repositories/eventRepository.js';
import { AuthService } from './services/authService.js';
import { EventService } from './services/eventService.js';
import { AuthController } from './controllers/authController.js';
import { EventController } from './controllers/eventController.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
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
  const eventRepository = new SqliteEventRepository(db);

  const authService = new AuthService(userRepository);
  const eventService = new EventService(eventRepository);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const authenticate = createAuthMiddleware(authService);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController, authenticate));

  app.use(errorHandler);
  return app;
}
