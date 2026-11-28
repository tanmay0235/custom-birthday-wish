import { Router, type NextFunction, type Request, type Response } from 'express';
import { getAuthenticatedSession, requireSession } from '../middleware/requireSession';
import { validateBody } from '../middleware/validate';
import { createWishSchema, type CreateWishInput } from '../schemas/wish.schema';
import { getSessionStore } from '../services/sessionStore';
import { getWishStore } from '../services/wishStore';
import { notifyPhone } from '../utils/notifyPhone';

export const wishRouter = Router();

/**
 * GET /api/wishes
 * Returns all wishes released during the authenticated session so the
 * Kathmandu sky canvas can repopulate on reload.
 */
wishRouter.get(
  '/wishes',
  requireSession,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const session = getAuthenticatedSession(req);
      const wishes = await getWishStore().findBySessionId(session._id);

      res.status(200).json({
        ok: true,
        data: {
          wishes: wishes.map((wish) => ({
            id: wish._id.toString(),
            message: wish.message,
            lanternColor: wish.lanternColor,
            releasedAt: wish.releasedAt.toISOString(),
          })),
        },
      });
    } catch (error: unknown) {
      next(error);
    }
  },
);

/**
 * POST /api/wishes
 * Persists a sky-lantern birthday wish, marks the lantern milestone as celebrated,
 * and fires a non-blocking instant phone notification.
 */
wishRouter.post(
  '/wishes',
  requireSession,
  validateBody(createWishSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const session = getAuthenticatedSession(req);
      const body = req.body as CreateWishInput;
      const releasedAt = new Date();

      const wish = await getWishStore().createWish({
        sessionId: session._id,
        message: body.message,
        lanternColor: body.lanternColor,
        releasedAt,
      });

      if (!session.milestones.candlesBlownAt) {
        session.milestones.candlesBlownAt = releasedAt;
      }
      if (!session.milestones.lanternReleasedAt) {
        session.milestones.lanternReleasedAt = releasedAt;
      }
      session.currentStage = 'celebrated';
      await getSessionStore().saveSession(session);

      // Fire-and-forget: never block the ceremony response on an external webhook
      void notifyPhone('Birthday sky lantern ignited and released into the twilight sky!');

      res.status(201).json({
        ok: true,
        data: {
          wish: {
            id: wish._id.toString(),
            message: wish.message,
            lanternColor: wish.lanternColor,
            releasedAt: wish.releasedAt.toISOString(),
          },
          milestones: {
            riddlesPassedAt: session.milestones.riddlesPassedAt?.toISOString() ?? null,
            candlesBlownAt: session.milestones.candlesBlownAt?.toISOString() ?? null,
            lanternReleasedAt: session.milestones.lanternReleasedAt?.toISOString() ?? null,
          },
        },
      });
    } catch (error: unknown) {
      next(error);
    }
  },
);
