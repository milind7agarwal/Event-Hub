import { Router, type RequestHandler } from 'express';
import type { EventController } from '../controllers/eventController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

export function createEventRouter(
  controller: EventController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/search', controller.search);
  router.get('/', controller.list);
  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.delete);

  return router;
}
