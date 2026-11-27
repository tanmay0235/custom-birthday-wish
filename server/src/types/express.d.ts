import type { SessionProgressDocument } from '../models/SessionProgress';

declare global {
  namespace Express {
    interface Request {
      session?: SessionProgressDocument;
    }
  }
}

export {};
