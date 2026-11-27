import { normalizeAnswer } from '../utils/normalizeAnswer';

export type QuestionId = 'q1' | 'q2' | 'q3';

export interface RiddleFollowUpConfig {
  /**
   * Normalized answer variants that trigger a playful follow-up prompt
   * instead of immediately unlocking the seal. Never sent to the frontend.
   */
  readonly triggerAnswers: readonly string[];
  readonly followUpPrompt: string;
  readonly followUpHint: string;
}

export interface RiddleConfig {
  readonly id: QuestionId;
  readonly order: 1 | 2 | 3;
  readonly sealTitle: string;
  readonly prompt: string;
  readonly hint: string;
  /**
   * Optional two-step twist configuration (used on Seal 3).
   * Follow-up prompt and hint are revealed dynamically only after a trigger answer.
   */
  readonly followUp?: RiddleFollowUpConfig;
  /**
   * Final accepted answer variants (matched case-insensitively after normalization).
   * Never sent to the frontend.
   */
  readonly acceptedAnswers: readonly string[];
}

export interface PublicRiddle {
  readonly id: QuestionId;
  readonly order: 1 | 2 | 3;
  readonly sealTitle: string;
  readonly prompt: string;
  readonly hint: string;
}

/**
 * Chronological 3-Seal Sanctuary riddles (Seal 1 -> Seal 2 -> Seal 3 with two-step twist).
 */
export const RIDDLE_QUESTIONS: readonly RiddleConfig[] = [
  {
    id: 'q1',
    order: 1,
    sealTitle: 'First Seal — The Akshaya Kitchen',
    prompt:
      'When we first met volunteering in the Akshaya kitchen at Isha Yoga Center, which leaves were we plucking?',
    hint: 'A fragrant green leaf essential to South Indian tempering.',
    acceptedAnswers: [
      'curry leaves',
      'curry leaf',
      'curry',
      'kadi patta',
      'kari patta',
      'kadhi patta',
      'kadhi',
      'kadi leaf',
      'kari leaf',
      'kadhi leaf',
      'kadi leaves',
      'kari leaves',
      'kadhi leaves',
      'kadi',

    ],
  },
  {
    id: 'q2',
    order: 2,
    sealTitle: 'Second Seal — Our First Cinema',
    prompt: 'What was the very first movie we watched together?',
    hint: 'Two brides, one train, and a veil mix-up.',
    acceptedAnswers: [
      'laapataa ladies',
      'lapata ladies',
      'laapata ladies',
      'lapataa ladies',
    ],
  },
  {
    id: 'q3',
    order: 3,
    sealTitle: 'Third Seal — The Sweetest Habit',
    prompt:
      'If we both walk into an ice cream store today, what is the most probable flavor I will order?',
    hint: 'Think of the classic rich scoop I always reach for first.',
    followUp: {
      triggerAnswers: ['chocolate', 'chocklete', 'choclate', 'chocolate ice cream'],
      followUpPrompt: 'Not so easy! You got the first one—now what is my second choice?',
      followUpHint: 'Sweet, pink, and fruity...',
    },
    acceptedAnswers: ['strawberry', 'strawberry ice cream'],
  },
] as const;

export function getPublicQuestions(): readonly PublicRiddle[] {
  return RIDDLE_QUESTIONS.map(({ id, order, sealTitle, prompt, hint }) => ({
    id,
    order,
    sealTitle,
    prompt,
    hint,
  }));
}

export function findQuestionById(id: QuestionId): RiddleConfig | undefined {
  return RIDDLE_QUESTIONS.find((question) => question.id === id);
}

export function isFollowUpTrigger(question: RiddleConfig, candidate: string): boolean {
  if (!question.followUp) {
    return false;
  }
  const normalizedCandidate = normalizeAnswer(candidate);
  if (normalizedCandidate.length === 0) {
    return false;
  }
  return question.followUp.triggerAnswers.some(
    (trigger) => normalizeAnswer(trigger) === normalizedCandidate,
  );
}

export function isAnswerCorrect(question: RiddleConfig, candidate: string): boolean {
  const normalizedCandidate = normalizeAnswer(candidate);
  if (normalizedCandidate.length === 0) {
    return false;
  }
  return question.acceptedAnswers.some(
    (accepted) => normalizeAnswer(accepted) === normalizedCandidate,
  );
}
