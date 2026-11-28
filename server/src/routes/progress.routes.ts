import { Router, type NextFunction, type Request, type Response } from 'express';
import { getAuthenticatedSession, requireSession } from '../middleware/requireSession';
import { validateBody } from '../middleware/validate';
import type { SessionStage } from '../models/SessionProgress';
import { updateProgressSchema, type UpdateProgressInput } from '../schemas/progress.schema';
import { getSessionStore } from '../services/sessionStore';
import { AppError } from '../utils/AppError';

export const progressRouter = Router();

const STAGE_ORDER: Record<SessionStage, number> = {
  riddles: 0,
  candles: 1,
  lantern: 2,
  celebrated: 3,
};

/**
 * GET /api/progress
 * Hydrates current stage and milestone timestamps for an authenticated session.
 */
progressRouter.get(
  '/progress',
  requireSession,
  (req: Request, res: Response, next: NextFunction): void => {
    try {
      const session = getAuthenticatedSession(req);
      res.status(200).json({
        ok: true,
        data: {
          currentStage: session.currentStage,
          milestones: {
            riddlesPassedAt: session.milestones.riddlesPassedAt?.toISOString() ?? null,
            candlesBlownAt: session.milestones.candlesBlownAt?.toISOString() ?? null,
            lanternReleasedAt: session.milestones.lanternReleasedAt?.toISOString() ?? null,
          },
          candleBlowMethod: session.candleBlowMethod,
        },
      });
    } catch (error: unknown) {
      next(error);
    }
  },
);

/**
 * PATCH /api/progress
 * Monotonically advances session progress (candles -> lantern -> celebrated)
 * and records authoritative server timestamps for each milestone.
 */
progressRouter.patch(
  '/progress',
  requireSession,
  validateBody(updateProgressSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const session = getAuthenticatedSession(req);
      const body = req.body as UpdateProgressInput;

      const currentRank = STAGE_ORDER[session.currentStage];
      const nextRank = STAGE_ORDER[body.stage];

      if (nextRank < currentRank) {
        throw new AppError(
          409,
          'INVALID_TRANSITION',
          `Cannot regress stage from '${session.currentStage}' to '${body.stage}'`,
        );
      }

      const now = new Date();
      session.currentStage = body.stage;

      if (body.stage === 'lantern' || body.stage === 'celebrated') {
        if (!session.milestones.candlesBlownAt) {
          session.milestones.candlesBlownAt = now;
        }
        if (body.candleBlowMethod && !session.candleBlowMethod) {
          session.candleBlowMethod = body.candleBlowMethod;
        }
      }

      if (body.stage === 'celebrated' && !session.milestones.lanternReleasedAt) {
        session.milestones.lanternReleasedAt = now;
      }

      await getSessionStore().saveSession(session);

      res.status(200).json({
        ok: true,
        data: {
          currentStage: session.currentStage,
          milestones: {
            riddlesPassedAt: session.milestones.riddlesPassedAt?.toISOString() ?? null,
            candlesBlownAt: session.milestones.candlesBlownAt?.toISOString() ?? null,
            lanternReleasedAt: session.milestones.lanternReleasedAt?.toISOString() ?? null,
          },
          candleBlowMethod: session.candleBlowMethod,
        },
      });
    } catch (error: unknown) {
      next(error);
    }
  },
);
