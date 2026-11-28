export type QuestionId = 'q1' | 'q2' | 'q3';

export interface PublicRiddle {
  readonly id: QuestionId;
  readonly order: 1 | 2 | 3;
  readonly sealTitle: string;
  readonly prompt: string;
  readonly hint: string;
}

export interface CountdownStatus {
  readonly serverNowMs: number;
  readonly targetTimeIso: string;
  readonly targetMs: number;
  readonly remainingMs: number;
  readonly unlocked: boolean;
}

export interface SubmittedAnswer {
  readonly questionId: QuestionId;
  readonly answer: string;
}

export interface AnswerCheckResult {
  readonly questionId: QuestionId;
  readonly correct: boolean;
}

export interface VerifyAnswersPartialResponse {
  readonly results: readonly AnswerCheckResult[];
  readonly passedCount: number;
  readonly allPassed: false;
  readonly requiresFollowUp?: false;
}

export interface VerifyAnswersFollowUpResponse {
  readonly results: readonly AnswerCheckResult[];
  readonly passedCount: number;
  readonly allPassed: false;
  readonly requiresFollowUp: true;
  readonly followUpPrompt: string;
  readonly followUpHint: string;
}

export interface VerifyAnswersUnlockedResponse {
  readonly results: readonly AnswerCheckResult[];
  readonly passedCount: number;
  readonly allPassed: true;
  readonly sessionToken: string;
  readonly expiresAt: string;
}

export type VerifyAnswersData =
  | VerifyAnswersPartialResponse
  | VerifyAnswersFollowUpResponse
  | VerifyAnswersUnlockedResponse;

export type SessionStage = 'riddles' | 'candles' | 'lantern' | 'celebrated';
export type CandleBlowMethod = 'microphone' | 'manual_hold';

export interface InitSessionData {
  readonly sessionToken: string;
  readonly currentStage: SessionStage;
  readonly expiresAt: string;
}

export interface SessionMilestones {
  readonly celebrationStartedAt?: string | null;
  readonly riddlesPassedAt: string | null;
  readonly candlesBlownAt: string | null;
  readonly lanternReleasedAt: string | null;
}

export interface ProgressData {
  readonly currentStage: SessionStage;
  readonly milestones: SessionMilestones;
  readonly candleBlowMethod: CandleBlowMethod | null;
}

export interface UpdateProgressPayload {
  readonly stage: SessionStage;
  readonly candleBlowMethod?: CandleBlowMethod;
}

export type LanternColor = 'saffron' | 'amber' | 'roseGold' | 'moonlight';

export interface WishRecord {
  readonly id: string;
  readonly message: string;
  readonly lanternColor: LanternColor;
  readonly releasedAt: string;
}

export interface CreateWishPayload {
  readonly message?: string;
  readonly lanternColor?: LanternColor;
}

export interface CreateWishData {
  readonly wish: WishRecord;
  readonly milestones: SessionMilestones;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'COUNTDOWN_LOCKED'
  | 'UNAUTHORIZED'
  | 'INVALID_TRANSITION'
  | 'RATE_LIMITED'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR'
  | 'NETWORK_ERROR';

export interface ApiSuccessEnvelope<T> {
  readonly ok: true;
  readonly data: T;
}

export interface ApiErrorEnvelope {
  readonly ok: false;
  readonly error: {
    readonly code: ApiErrorCode;
    readonly message: string;
    readonly details?: ReadonlyArray<{
      readonly path: string;
      readonly message: string;
    }>;
  };
}

export type ApiEnvelope<T> = ApiSuccessEnvelope<T> | ApiErrorEnvelope;
