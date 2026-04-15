import { z } from "zod";

export const themeSchema = z.object({
  variant: z.enum(["professional", "tint", "vibrant"]),
  primary: z.string(),
  appearance: z.enum(["light", "dark", "system"]),
  radius: z.number(),
});

export type Theme = z.infer<typeof themeSchema>;
