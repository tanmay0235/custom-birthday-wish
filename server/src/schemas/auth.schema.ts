import { z } from 'zod';

const questionIdSchema = z.enum(['q1', 'q2', 'q3']);

export const verifyAnswersSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: questionIdSchema,
        answer: z
          .string()
          .trim()
          .min(1, 'Answer cannot be empty')
          .max(120, 'Answer must be 120 characters or fewer'),
      }),
    )
    .min(1, 'Provide at least one answer')
    .max(3, 'At most three answers may be submitted')
    .refine(
      (items) => new Set(items.map((item) => item.questionId)).size === items.length,
      { message: 'Duplicate questionId entries are not allowed' },
    ),
});

export type VerifyAnswersInput = z.infer<typeof verifyAnswersSchema>;
