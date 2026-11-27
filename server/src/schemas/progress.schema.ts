import { z } from 'zod';

export const updateProgressSchema = z.object({
  stage: z.enum(['candles', 'lantern', 'celebrated']),
  candleBlowMethod: z.enum(['microphone', 'manual_hold']).optional(),
});

export type UpdateProgressInput = z.infer<typeof updateProgressSchema>;
