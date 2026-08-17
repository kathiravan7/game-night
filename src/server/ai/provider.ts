import type { ThemeRequest } from "./types";
import { AiThemeSchema, type AiThemeShape } from "./validate";

const TIMEOUT_MS = 8000;

function buildPrompt(req: ThemeRequest): string {
  const categoryLine =
    req.category && req.category !== "random"
      ? `La catégorie doit être : "${req.category}".`
      : "Choisis une catégorie amusante et variée (nature, animaux, cuisine, sport, métiers, voyage, technologie, objets du quotidien, divertissement, école, espace, etc.).";

  const avoidLine =
    req.avoid && req.avoid.length > 0
      ? `Évite absolument ces paires déjà utilisées récemment : ${req.avoid
          .map((a) => `${a.civilWord}/${a.undercoverWord}`)
          .join(", ")}.`
      : "";

  return [
    "Tu génères des paires de mots pour un jeu de société appelé Undercover, joué en français.",
    "Règles impératives pour la paire de mots :",
    "- Les deux mots doivent être liés par le sens (même famille de concepts).",
    "- Ils doivent être suffisamment différents pour qu'on puisse les distinguer avec un bon indice, mais assez proches pour que ce ne soit pas évident.",
    "- Jamais de mots identiques, de synonymes parfaits, ni un mot contenant l'autre.",
    "- Vocabulaire simple, compréhensible par un adolescent ou un adulte francophone.",
    "- Aucun contenu choquant, sexuel, violent, discriminatoire ou lié à la drogue.",
    "- Pas de sujet trop pointu ou spécialisé : le mot doit être devinable par un groupe d'amis.",
    categoryLine,
    avoidLine,
    `Niveau de difficulté demandé : "${req.difficulty}" (easy = mots très courants et faciles à distinguer, hard = mots plus subtils et proches).`,
    "",
    "Réponds STRICTEMENT avec un objet JSON, sans texte autour, au format exact :",
    '{"category": "...", "civilWord": "...", "undercoverWord": "...", "difficulty": "easy|medium|hard"}',
  ]
    .filter(Boolean)
    .join("\n");
}

async function callWithTimeout(
  call: (req: ThemeRequest, signal: AbortSignal) => Promise<AiThemeShape>,
  req: ThemeRequest,
  ms: number
): Promise<AiThemeShape> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await call(req, controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("Aucun JSON trouvé dans la réponse de l'IA.");
  }
  return JSON.parse(text.slice(start, end + 1));
}

async function callOpenAi(req: ThemeRequest, signal: AbortSignal): Promise<AiThemeShape> {
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const prompt = buildPrompt(req);

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.9,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenAI a répondu ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new Error("Réponse OpenAI sans contenu exploitable.");
  }
  return AiThemeSchema.parse(extractJson(content));
}

async function callAnthropic(req: ThemeRequest, signal: AbortSignal): Promise<AiThemeShape> {
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL || "claude-sonnet-5";
  const prompt = buildPrompt(req);

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey ?? "",
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 300,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    throw new Error(`Anthropic a répondu ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  const content = data.content?.[0]?.text;
  if (typeof content !== "string") {
    throw new Error("Réponse Anthropic sans contenu exploitable.");
  }
  return AiThemeSchema.parse(extractJson(content));
}

// --- naive in-memory rate limiter: caps AI calls per rolling minute so a
// misbehaving client (or a burst of simultaneous game starts) can't run up
// the API bill. Single-process only, which matches this app's architecture.
const RATE_LIMIT_PER_MINUTE = 20;
let windowStart = Date.now();
let callsInWindow = 0;

function checkRateLimit(): void {
  const now = Date.now();
  if (now - windowStart > 60_000) {
    windowStart = now;
    callsInWindow = 0;
  }
  if (callsInWindow >= RATE_LIMIT_PER_MINUTE) {
    throw new Error("Limite d'appels IA atteinte pour cette minute.");
  }
  callsInWindow += 1;
}

const MAX_ATTEMPTS = 3;

export async function generateThemeFromAi(req: ThemeRequest): Promise<AiThemeShape> {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    throw new Error("AI_API_KEY non configurée.");
  }
  const provider = (process.env.AI_PROVIDER || "openai").toLowerCase();
  const call = provider === "anthropic" ? callAnthropic : callOpenAi;

  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      checkRateLimit();
      const result = await callWithTimeout(call, req, TIMEOUT_MS);
      return result;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Échec de génération IA.");
}
