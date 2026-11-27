import mongoose, { HydratedDocument, Model, Schema, Types } from 'mongoose';

export type LanternColor = 'saffron' | 'amber' | 'roseGold' | 'moonlight';

export interface WishAttrs {
  sessionId: Types.ObjectId;
  message: string;
  lanternColor: LanternColor;
  releasedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type WishDocument = HydratedDocument<WishAttrs>;

const wishSchema = new Schema<WishAttrs>(
  {
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: 'SessionProgress',
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 500,
    },
    lanternColor: {
      type: String,
      enum: ['saffron', 'amber', 'roseGold', 'moonlight'],
      required: true,
      default: 'amber',
    },
    releasedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const Wish: Model<WishAttrs> = mongoose.model<WishAttrs>('Wish', wishSchema);
