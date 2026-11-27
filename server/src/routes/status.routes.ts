import { Router, type NextFunction, type Request, type Response } from 'express';
import { assertUnlocked, getCountdownSnapshot } from '../config/countdown';
import { getPublicQuestions } from '../config/questions';

export const statusRouter = Router();

/**
 * GET /api/status
 * Authoritative server clock and countdown unlock state.
 */
statusRouter.get('/status', (_req: Request, res: Response): void => {
  const snapshot = getCountdownSnapshot();
  res.status(200).json({
    ok: true,
    data: snapshot,
  });
});

/**
 * GET /api/questions
 * Returns the 3 sequential seal riddle prompts (never expected answers).
 * Blocked with 403 COUNTDOWN_LOCKED until the unlock timestamp is reached.
 */
statusRouter.get('/questions', (_req: Request, res: Response, next: NextFunction): void => {
  try {
    assertUnlocked();
    res.status(200).json({
      ok: true,
      data: {
        questions: getPublicQuestions(),
      },
    });
  } catch (error: unknown) {
    next(error);
  }
});
