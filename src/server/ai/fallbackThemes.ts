import type { ThemeResult } from "./types";

interface FallbackTheme {
  category: string;
  civilWord: string;
  undercoverWord: string;
  difficulty: "easy" | "medium" | "hard";
}

// Static word-pair bank used when the AI provider is unavailable, times out,
// or returns something invalid after retries. Curated so every pair is
// family-friendly, and close enough to be interesting without being
// impossible to distinguish through clues.
export const FALLBACK_THEMES: FallbackTheme[] = [
  { category: "Nature", civilWord: "Forêt", undercoverWord: "Jungle", difficulty: "easy" },
  { category: "Nature", civilWord: "Rivière", undercoverWord: "Océan", difficulty: "easy" },
  { category: "Nature", civilWord: "Montagne", undercoverWord: "Colline", difficulty: "medium" },
  { category: "Nature", civilWord: "Volcan", undercoverWord: "Geyser", difficulty: "hard" },
  { category: "Animaux", civilWord: "Chat", undercoverWord: "Tigre", difficulty: "easy" },
  { category: "Animaux", civilWord: "Chien", undercoverWord: "Loup", difficulty: "easy" },
  { category: "Animaux", civilWord: "Dauphin", undercoverWord: "Requin", difficulty: "medium" },
  { category: "Animaux", civilWord: "Aigle", undercoverWord: "Faucon", difficulty: "hard" },
  { category: "Cuisine", civilWord: "Pizza", undercoverWord: "Tarte", difficulty: "easy" },
  { category: "Cuisine", civilWord: "Café", undercoverWord: "Thé", difficulty: "easy" },
  { category: "Cuisine", civilWord: "Croissant", undercoverWord: "Brioche", difficulty: "medium" },
  { category: "Cuisine", civilWord: "Risotto", undercoverWord: "Paella", difficulty: "hard" },
  { category: "Sport", civilWord: "Football", undercoverWord: "Rugby", difficulty: "easy" },
  { category: "Sport", civilWord: "Tennis", undercoverWord: "Badminton", difficulty: "medium" },
  { category: "Sport", civilWord: "Natation", undercoverWord: "Plongée", difficulty: "medium" },
  { category: "Sport", civilWord: "Escalade", undercoverWord: "Randonnée", difficulty: "hard" },
  { category: "Métiers", civilWord: "Médecin", undercoverWord: "Infirmier", difficulty: "medium" },
  { category: "Métiers", civilWord: "Boulanger", undercoverWord: "Pâtissier", difficulty: "medium" },
  { category: "Métiers", civilWord: "Pompier", undercoverWord: "Policier", difficulty: "easy" },
  { category: "Métiers", civilWord: "Architecte", undercoverWord: "Ingénieur", difficulty: "hard" },
  { category: "Voyage", civilWord: "Plage", undercoverWord: "Piscine", difficulty: "easy" },
  { category: "Voyage", civilWord: "Avion", undercoverWord: "Hélicoptère", difficulty: "medium" },
  { category: "Voyage", civilWord: "Hôtel", undercoverWord: "Camping", difficulty: "easy" },
  { category: "Voyage", civilWord: "Passeport", undercoverWord: "Carte d'identité", difficulty: "hard" },
  { category: "Technologie", civilWord: "Ordinateur", undercoverWord: "Tablette", difficulty: "easy" },
  { category: "Technologie", civilWord: "Téléphone", undercoverWord: "Montre connectée", difficulty: "medium" },
  { category: "Technologie", civilWord: "Clavier", undercoverWord: "Souris", difficulty: "easy" },
  { category: "Technologie", civilWord: "Robot", undercoverWord: "Drone", difficulty: "hard" },
  { category: "Objets", civilWord: "Parapluie", undercoverWord: "Manteau", difficulty: "medium" },
  { category: "Objets", civilWord: "Bougie", undercoverWord: "Lampe", difficulty: "easy" },
  { category: "Objets", civilWord: "Valise", undercoverWord: "Sac à dos", difficulty: "easy" },
  { category: "Objets", civilWord: "Horloge", undercoverWord: "Réveil", difficulty: "medium" },
  { category: "Divertissement", civilWord: "Cinéma", undercoverWord: "Théâtre", difficulty: "medium" },
  { category: "Divertissement", civilWord: "Guitare", undercoverWord: "Violon", difficulty: "medium" },
  { category: "Divertissement", civilWord: "Roman", undercoverWord: "Bande dessinée", difficulty: "easy" },
  { category: "Divertissement", civilWord: "Opéra", undercoverWord: "Concert", difficulty: "hard" },
  { category: "École", civilWord: "Stylo", undercoverWord: "Crayon", difficulty: "easy" },
  { category: "École", civilWord: "Cahier", undercoverWord: "Classeur", difficulty: "easy" },
  { category: "École", civilWord: "Récréation", undercoverWord: "Pause déjeuner", difficulty: "medium" },
  { category: "Espace", civilWord: "Lune", undercoverWord: "Étoile", difficulty: "easy" },
  { category: "Espace", civilWord: "Fusée", undercoverWord: "Satellite", difficulty: "medium" },
  { category: "Espace", civilWord: "Astéroïde", undercoverWord: "Comète", difficulty: "hard" },
];

export function pickFallbackTheme(
  category?: string,
  difficulty?: string,
  avoid: { civilWord: string; undercoverWord: string }[] = []
): ThemeResult {
  const avoidSet = new Set(avoid.map((a) => `${a.civilWord}|${a.undercoverWord}`));

  let pool = FALLBACK_THEMES.filter(
    (t) => !avoidSet.has(`${t.civilWord}|${t.undercoverWord}`)
  );

  if (category && category !== "random") {
    const byCategory = pool.filter((t) => t.category === category);
    if (byCategory.length > 0) pool = byCategory;
  }
  if (difficulty) {
    const byDifficulty = pool.filter((t) => t.difficulty === difficulty);
    if (byDifficulty.length > 0) pool = byDifficulty;
  }
  if (pool.length === 0) pool = FALLBACK_THEMES;

  const choice = pool[Math.floor(Math.random() * pool.length)];
  return { ...choice, source: "fallback" };
}
