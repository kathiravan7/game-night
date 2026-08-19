export interface ThemeDefinition {
  id: string;
  label: string;
  category: string;
}

// Adding a new built-in theme is just adding one line here.
export const THEMES: ThemeDefinition[] = [
  { id: "manga-styles", label: "Les personnages de manga les plus stylés", category: "Culture" },
  { id: "films-drole", label: "Les films les plus drôles", category: "Culture" },
  { id: "jeux-video-difficiles", label: "Les jeux vidéo les plus difficiles", category: "Culture" },
  { id: "plats-delicieux", label: "Les plats les plus délicieux", category: "Cuisine" },
  { id: "super-heros-puissants", label: "Les super-héros les plus puissants", category: "Culture" },
  { id: "destinations-incroyables", label: "Les destinations de voyage les plus incroyables", category: "Voyage" },
  { id: "metiers-difficiles", label: "Les métiers les plus difficiles", category: "Société" },
  { id: "animaux-mignons", label: "Les animaux les plus mignons", category: "Nature" },
  { id: "persos-series-charismatiques", label: "Les personnages de séries les plus charismatiques", category: "Culture" },
  { id: "marques-luxueuses", label: "Les marques les plus luxueuses", category: "Société" },
  { id: "sports-spectaculaires", label: "Les sports les plus spectaculaires", category: "Sport" },
  { id: "villes-visiter", label: "Les villes qu'on rêve tous de visiter", category: "Voyage" },
  { id: "desserts-gourmands", label: "Les desserts les plus gourmands", category: "Cuisine" },
  { id: "instruments-impressionnants", label: "Les instruments de musique les plus impressionnants", category: "Culture" },
  { id: "peurs-communes", label: "Les peurs les plus répandues", category: "Société" },
];

export function findTheme(id: string): ThemeDefinition | undefined {
  return THEMES.find((t) => t.id === id);
}

// Picks a random theme, preferring one not already used this game so rounds
// don't repeat until the whole bank has been exhausted.
export function pickRandomTheme(usedIds: string[]): ThemeDefinition {
  const unused = THEMES.filter((t) => !usedIds.includes(t.id));
  const pool = unused.length > 0 ? unused : THEMES;
  return pool[Math.floor(Math.random() * pool.length)];
}
