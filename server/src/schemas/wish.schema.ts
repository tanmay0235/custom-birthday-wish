import { z } from 'zod';

export const createWishSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Write a wish before releasing the lantern')
    .max(500, 'Wish must be 500 characters or fewer')
    .default('Silent birthday wish carried by the twilight lantern'),
  lanternColor: z
    .enum(['saffron', 'amber', 'roseGold', 'moonlight'])
    .default('saffron'),
});

export type CreateWishInput = z.infer<typeof createWishSchema>;
