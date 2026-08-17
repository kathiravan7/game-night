export interface ThemeRequest {
  category?: string; // "random" or a specific category label
  difficulty: "easy" | "medium" | "hard";
  /** Word pairs already used recently, to steer the AI away from repeats. */
  avoid?: { civilWord: string; undercoverWord: string }[];
}

export interface ThemeResult {
  id?: string;
  category: string;
  civilWord: string;
  undercoverWord: string;
  difficulty: string;
  source: "ai" | "fallback";
}
