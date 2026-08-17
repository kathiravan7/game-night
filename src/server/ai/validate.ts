import * as z from "zod";

export const AiThemeSchema = z.object({
  category: z.string().trim().min(1).max(40),
  civilWord: z.string().trim().min(1).max(40),
  undercoverWord: z.string().trim().min(1).max(40),
  difficulty: z.enum(["easy", "medium", "hard"]),
});

export type AiThemeShape = z.infer<typeof AiThemeSchema>;

// Very small denylist for obviously unsafe content. This is a last line of
// defense, not a moderation system — the prompt itself already instructs the
// model to avoid NSFW/offensive topics.
const BANNED_SUBSTRINGS = [
  "sexe",
  "porn",
  "drogue",
  "arme",
  "suicide",
  "nazi",
  "terroris",
];

function containsBanned(value: string): boolean {
  const lower = value.toLowerCase();
  return BANNED_SUBSTRINGS.some((word) => lower.includes(word));
}

export interface ThemeValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateThemeContent(theme: AiThemeShape): ThemeValidationResult {
  const civil = theme.civilWord.trim();
  const undercover = theme.undercoverWord.trim();

  if (civil.toLowerCase() === undercover.toLowerCase()) {
    return { valid: false, reason: "Les deux mots sont identiques." };
  }
  if (civil.length < 2 || undercover.length < 2) {
    return { valid: false, reason: "Mot trop court." };
  }
  // Reject if one word simply contains the other (e.g. "Chat" / "Chaton"),
  // which makes the pair too easy to tell apart from the word alone.
  if (
    civil.toLowerCase().includes(undercover.toLowerCase()) ||
    undercover.toLowerCase().includes(civil.toLowerCase())
  ) {
    return { valid: false, reason: "Les mots sont trop proches l'un de l'autre." };
  }
  if (containsBanned(civil) || containsBanned(undercover) || containsBanned(theme.category)) {
    return { valid: false, reason: "Contenu potentiellement inapproprié." };
  }
  return { valid: true };
}
