import { Router, type NextFunction, type Request, type Response } from 'express';
import { assertUnlocked } from '../config/countdown';
import { env } from '../config/env';
import {
  RIDDLE_QUESTIONS,
  findQuestionById,
  isAnswerCorrect,
  isFollowUpTrigger,
  type QuestionId,
} from '../config/questions';
import { createRateLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import { verifyAnswersSchema, type VerifyAnswersInput } from '../schemas/auth.schema';
import { getSessionStore } from '../services/sessionStore';
import { AppError } from '../utils/AppError';
import { notifyPhone } from '../utils/notifyPhone';
import { generateSessionToken } from '../utils/token';

export const authRouter = Router();

interface AnswerCheckResult {
  questionId: QuestionId;
  correct: boolean;
}

const verifyAnswersRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 25,
  message: 'Too many seal unlock attempts. Pause for a moment and try again.',
});

const createSessionRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  message: 'Too many session initialization requests. Please pause a moment.',
});

function extractOptionalBearerToken(headerValue: string | undefined): string | null {
  if (!headerValue) {
    return null;
  }
  const parts = headerValue.trim().split(/\s+/);
  if (parts.length !== 2) {
    return null;
  }
  const [scheme, token] = parts;
  if (!scheme || !token || scheme.toLowerCase() !== 'bearer') {
    return null;
  }
  return token;
}

/**
 * POST /api/session
 * Initializes a persistent SessionProgress record once the midnight countdown
 * has unlocked, allowing Stage 1 ("Let's Start the Celebration") to hand off
 * a tracked session into Stage 2.
 */
authRouter.post(
  '/session',
  createSessionRateLimit,
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      assertUnlocked();

      const now = new Date();
      const expiresAt = new Date(now.getTime() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);
      const sessionToken = generateSessionToken();

      await getSessionStore().createSession({
        sessionToken,
        currentStage: 'riddles',
        milestones: {
          celebrationStartedAt: now,
          riddlesPassedAt: null,
          candlesBlownAt: null,
          lanternReleasedAt: null,
        },
        candleBlowMethod: null,
        expiresAt,
      });

      res.status(201).json({
        ok: true,
        data: {
          sessionToken,
          currentStage: 'riddles',
          expiresAt: expiresAt.toISOString(),
        },
      });
    } catch (error: unknown) {
      next(error);
    }
  },
);

/**
 * POST /api/verify-answers
 * Supports strict progressive seal verification: [q1], [q1, q2], or [q1, q2, q3].
 * Issues an opaque sessionToken, persists SessionProgress, and fires a non-blocking
 * phone notification only once all 3 seals pass.
 */
authRouter.post(
  '/verify-answers',
  verifyAnswersRateLimit,
  validateBody(verifyAnswersSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      assertUnlocked();

      const body = req.body as VerifyAnswersInput;

      // Enforce progressive prefix ordering: [q1], [q1, q2], or [q1, q2, q3]
      for (let index = 0; index < body.answers.length; index += 1) {
        const expectedQuestion = RIDDLE_QUESTIONS[index];
        const submitted = body.answers[index];
        if (!expectedQuestion || !submitted || submitted.questionId !== expectedQuestion.id) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Answers must be submitted progressively in seal order: [q1], [q1, q2], or [q1, q2, q3].',
          );
        }
      }

      const results: AnswerCheckResult[] = [];
      const passedIds = new Set<QuestionId>();
      let previousSealsPassed = true;
      let triggeredFollowUp: {
        readonly followUpPrompt: string;
        readonly followUpHint: string;
      } | null = null;

      for (const submitted of body.answers) {
        const question = findQuestionById(submitted.questionId);
        if (!question) {
          throw new AppError(400, 'VALIDATION_ERROR', `Unknown questionId: ${submitted.questionId}`);
        }

        // Prevent probing later seals before earlier seals are legitimately unlocked
        if (
          previousSealsPassed &&
          question.followUp &&
          isFollowUpTrigger(question, submitted.answer)
        ) {
          results.push({ questionId: question.id, correct: false });
          triggeredFollowUp = {
            followUpPrompt: question.followUp.followUpPrompt,
            followUpHint: question.followUp.followUpHint,
          };
          previousSealsPassed = false;
          continue;
        }

        const correct = previousSealsPassed && isAnswerCorrect(question, submitted.answer);
        results.push({ questionId: question.id, correct });

        if (correct) {
          passedIds.add(question.id);
        } else {
          previousSealsPassed = false;
        }
      }

      if (triggeredFollowUp) {
        res.status(200).json({
          ok: true,
          data: {
            results,
            passedCount: passedIds.size,
            allPassed: false,
            requiresFollowUp: true,
            followUpPrompt: triggeredFollowUp.followUpPrompt,
            followUpHint: triggeredFollowUp.followUpHint,
          },
        });
        return;
      }

      const allPassed = RIDDLE_QUESTIONS.every((question) => passedIds.has(question.id));

      if (!allPassed) {
        res.status(200).json({
          ok: true,
          data: {
            results,
            passedCount: passedIds.size,
            allPassed: false,
          },
        });
        return;
      }

      const now = new Date();
      const expiresAt = new Date(now.getTime() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);
      const store = getSessionStore();

      // Upgrade the session initialized at Stage 1 if a valid Bearer token was supplied
      const incomingToken = extractOptionalBearerToken(req.headers.authorization);
      const existingSession = incomingToken ? await store.findByToken(incomingToken) : null;

      let sessionToken: string;
      let finalExpiresAt: Date;

      if (existingSession && existingSession.expiresAt.getTime() > now.getTime()) {
        existingSession.currentStage = 'candles';
        existingSession.milestones.riddlesPassedAt = now;
        existingSession.expiresAt = expiresAt;
        await store.saveSession(existingSession);
        sessionToken = existingSession.sessionToken;
        finalExpiresAt = existingSession.expiresAt;
      } else {
        sessionToken = generateSessionToken();
        finalExpiresAt = expiresAt;
        await store.createSession({
          sessionToken,
          currentStage: 'candles',
          milestones: {
            celebrationStartedAt: now,
            riddlesPassedAt: now,
            candlesBlownAt: null,
            lanternReleasedAt: null,
          },
          candleBlowMethod: null,
          expiresAt,
        });
      }

      // Fire-and-forget: never block the user's unlock response on an external webhook
      void notifyPhone('All 3 birthday seals unlocked!');

      res.status(200).json({
        ok: true,
        data: {
          results,
          passedCount: RIDDLE_QUESTIONS.length,
          allPassed: true,
          sessionToken,
          expiresAt: finalExpiresAt.toISOString(),
        },
      });
    } catch (error: unknown) {
      next(error);
    }
  },
);
