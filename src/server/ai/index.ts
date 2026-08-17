import { prisma } from "@/server/database/prisma";
import { generateThemeFromAi } from "./provider";
import { validateThemeContent } from "./validate";
import { pickFallbackTheme } from "./fallbackThemes";
import type { ThemeRequest, ThemeResult } from "./types";

export type { ThemeRequest, ThemeResult } from "./types";

// Central entry point for theme generation: try the configured AI provider,
// validate what it returns, persist it for reuse, and fall back to the
// static bank (still varied, still checked against `avoid`) if anything
// about the AI path fails. Callers never see AI errors — they always get a
// playable theme back.
export async function generateTheme(req: ThemeRequest): Promise<ThemeResult> {
  try {
    const aiTheme = await generateThemeFromAi(req);
    const validation = validateThemeContent(aiTheme);
    if (!validation.valid) {
      throw new Error(`Thème IA rejeté: ${validation.reason}`);
    }

    const saved = await prisma.theme
      .upsert({
        where: {
          civilWord_undercoverWord: {
            civilWord: aiTheme.civilWord,
            undercoverWord: aiTheme.undercoverWord,
          },
        },
        update: { usageCount: { increment: 1 } },
        create: {
          category: aiTheme.category,
          civilWord: aiTheme.civilWord,
          undercoverWord: aiTheme.undercoverWord,
          difficulty: aiTheme.difficulty,
          source: "ai",
          usageCount: 1,
        },
      })
      .catch(() => null);

    return {
      category: aiTheme.category,
      civilWord: aiTheme.civilWord,
      undercoverWord: aiTheme.undercoverWord,
      difficulty: aiTheme.difficulty,
      source: "ai",
      ...(saved ? { id: saved.id } : {}),
    };
  } catch {
    const fallback = pickFallbackTheme(req.category, req.difficulty, req.avoid);
    const saved = await prisma.theme
      .upsert({
        where: {
          civilWord_undercoverWord: {
            civilWord: fallback.civilWord,
            undercoverWord: fallback.undercoverWord,
          },
        },
        update: { usageCount: { increment: 1 } },
        create: {
          category: fallback.category,
          civilWord: fallback.civilWord,
          undercoverWord: fallback.undercoverWord,
          difficulty: fallback.difficulty,
          source: "fallback",
          usageCount: 1,
        },
      })
      .catch(() => null);
    return { ...fallback, ...(saved ? { id: saved.id } : {}) };
  }
}
