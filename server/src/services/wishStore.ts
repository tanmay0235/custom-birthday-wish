import type { Types } from 'mongoose';
import { isDatabaseConnected } from '../config/database';
import { env } from '../config/env';
import { Wish, type LanternColor, type WishDocument } from '../models/Wish';
import { AppError } from '../utils/AppError';

export interface CreateWishRecordInput {
  readonly sessionId: Types.ObjectId;
  readonly message: string;
  readonly lanternColor: LanternColor;
  readonly releasedAt: Date;
}

export interface WishStore {
  createWish(input: CreateWishRecordInput): Promise<WishDocument>;
  findBySessionId(sessionId: Types.ObjectId): Promise<readonly WishDocument[]>;
}

class MongoWishStore implements WishStore {
  public async createWish(input: CreateWishRecordInput): Promise<WishDocument> {
    return Wish.create({
      sessionId: input.sessionId,
      message: input.message,
      lanternColor: input.lanternColor,
      releasedAt: input.releasedAt,
    });
  }

  public async findBySessionId(sessionId: Types.ObjectId): Promise<readonly WishDocument[]> {
    return Wish.find({ sessionId }).sort({ releasedAt: 1 }).exec();
  }
}

class InMemoryWishStore implements WishStore {
  private readonly wishesBySession = new Map<string, WishDocument[]>();

  public async createWish(input: CreateWishRecordInput): Promise<WishDocument> {
    const doc = new Wish({
      sessionId: input.sessionId,
      message: input.message,
      lanternColor: input.lanternColor,
      releasedAt: input.releasedAt,
    });
    const key = input.sessionId.toString();
    const list = this.wishesBySession.get(key) ?? [];
    list.push(doc);
    this.wishesBySession.set(key, list);
    return doc;
  }

  public async findBySessionId(sessionId: Types.ObjectId): Promise<readonly WishDocument[]> {
    return this.wishesBySession.get(sessionId.toString()) ?? [];
  }
}

const mongoWishStore = new MongoWishStore();
const inMemoryWishStore = new InMemoryWishStore();

/**
 * Returns the MongoDB-backed wish store when MongoDB is connected.
 * Falls back to an in-memory store strictly in non-production preview mode.
 */
export function getWishStore(): WishStore {
  if (isDatabaseConnected()) {
    return mongoWishStore;
  }

  if (env.NODE_ENV === 'production') {
    throw new AppError(500, 'INTERNAL_ERROR', 'Database connection is unavailable');
  }

  return inMemoryWishStore;
}
