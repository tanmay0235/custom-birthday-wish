import { isDatabaseConnected } from '../config/database';
import { env } from '../config/env';
import {
  SessionProgress,
  type CandleBlowMethod,
  type SessionMilestones,
  type SessionProgressDocument,
  type SessionStage,
} from '../models/SessionProgress';
import { AppError } from '../utils/AppError';

export interface CreateSessionInput {
  readonly sessionToken: string;
  readonly currentStage: SessionStage;
  readonly milestones: SessionMilestones;
  readonly candleBlowMethod: CandleBlowMethod | null;
  readonly expiresAt: Date;
}

export interface SessionStore {
  createSession(input: CreateSessionInput): Promise<void>;
  findByToken(token: string): Promise<SessionProgressDocument | null>;
  saveSession(session: SessionProgressDocument): Promise<void>;
}

class MongoSessionStore implements SessionStore {
  public async createSession(input: CreateSessionInput): Promise<void> {
    await SessionProgress.create({
      sessionToken: input.sessionToken,
      currentStage: input.currentStage,
      milestones: input.milestones,
      candleBlowMethod: input.candleBlowMethod,
      expiresAt: input.expiresAt,
    });
  }

  public async findByToken(token: string): Promise<SessionProgressDocument | null> {
    return SessionProgress.findOne({ sessionToken: token }).exec();
  }

  public async saveSession(session: SessionProgressDocument): Promise<void> {
    await session.save();
  }
}

/**
 * Local non-production fallback store that keeps hydrated Mongoose documents
 * in memory so Stage 2 & Stage 3 can be tested end-to-end without a running DB.
 */
class InMemorySessionStore implements SessionStore {
  private readonly sessions = new Map<string, SessionProgressDocument>();

  public async createSession(input: CreateSessionInput): Promise<void> {
    const doc = new SessionProgress({
      sessionToken: input.sessionToken,
      currentStage: input.currentStage,
      milestones: input.milestones,
      candleBlowMethod: input.candleBlowMethod,
      expiresAt: input.expiresAt,
    });
    this.sessions.set(input.sessionToken, doc);
  }

  public async findByToken(token: string): Promise<SessionProgressDocument | null> {
    return this.sessions.get(token) ?? null;
  }

  public async saveSession(session: SessionProgressDocument): Promise<void> {
    this.sessions.set(session.sessionToken, session);
  }
}

const mongoSessionStore = new MongoSessionStore();
const inMemorySessionStore = new InMemorySessionStore();

/**
 * Returns the MongoDB-backed store whenever MongoDB is connected.
 * In local non-production preview mode without MongoDB, falls back to an
 * in-memory store so Stages 2-3 can be tested end-to-end without blocking on DB setup.
 */
export function getSessionStore(): SessionStore {
  if (isDatabaseConnected()) {
    return mongoSessionStore;
  }

  if (env.NODE_ENV === 'production') {
    throw new AppError(500, 'INTERNAL_ERROR', 'Database connection is unavailable');
  }

  return inMemorySessionStore;
}
