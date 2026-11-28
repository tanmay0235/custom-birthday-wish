import mongoose, { HydratedDocument, Model, Schema } from 'mongoose';

export type SessionStage = 'riddles' | 'candles' | 'lantern' | 'celebrated';
export type CandleBlowMethod = 'microphone' | 'manual_hold';

export interface SessionMilestones {
  celebrationStartedAt?: Date | null;
  riddlesPassedAt: Date | null;
  candlesBlownAt: Date | null;
  lanternReleasedAt: Date | null;
}

export interface SessionProgressAttrs {
  sessionToken: string;
  currentStage: SessionStage;
  milestones: SessionMilestones;
  candleBlowMethod: CandleBlowMethod | null;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type SessionProgressDocument = HydratedDocument<SessionProgressAttrs>;

const milestonesSchema = new Schema<SessionMilestones>(
  {
    celebrationStartedAt: { type: Date, default: null },
    riddlesPassedAt: { type: Date, default: null },
    candlesBlownAt: { type: Date, default: null },
    lanternReleasedAt: { type: Date, default: null },
  },
  { _id: false },
);

const sessionProgressSchema = new Schema<SessionProgressAttrs>(
  {
    sessionToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    currentStage: {
      type: String,
      enum: ['riddles', 'candles', 'lantern', 'celebrated'],
      required: true,
      default: 'riddles',
    },
    milestones: {
      type: milestonesSchema,
      required: true,
    },
    candleBlowMethod: {
      type: String,
      enum: ['microphone', 'manual_hold', null],
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const SessionProgress: Model<SessionProgressAttrs> =
  mongoose.model<SessionProgressAttrs>('SessionProgress', sessionProgressSchema);
