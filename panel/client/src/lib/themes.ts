import { z } from "zod";

export const themeSchema = z.object({
  variant: z.enum(["professional", "tint", "vibrant"]),
  primary: z.string(),
  appearance: z.enum(["light", "dark", "system"]),
  radius: z.number(),
});

export type Theme = z.infer<typeof themeSchema>;

export const themes = {
  default: {
    name: "Evil Red",
    theme: {
      variant: "professional",
      primary: "0 100% 50%",
      appearance: "dark",
      radius: 0.5,
    },
  },
  purple: {
    name: "Royal Purple",
    theme: {
      variant: "vibrant",
      primary: "270 100% 50%",
      appearance: "dark",
      radius: 0.5,
    },
  },
  white: {
    name: "Clean White",
    theme: {
      variant: "professional",
      primary: "0 0% 100%",
      appearance: "light",
      radius: 0.5,
    },
  },
  dark: {
    name: "Midnight Black",
    theme: {
      variant: "professional",
      primary: "0 0% 0%",
      appearance: "dark",
      radius: 0.5,
    },
  },
  neon: {
    name: "Cyber Neon",
    theme: {
      variant: "vibrant",
      primary: "320 100% 50%",
      appearance: "dark",
      radius: 0.5,
    },
  },
} as const;

export type ThemeKey = keyof typeof themes;