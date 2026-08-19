// Draws `count` distinct integers from [0, 100] without replacement, so the
// real ranking is always unambiguous (no ties can ever occur from this
// generator). Order of the returned array is random — callers pair values
// with players however they like.
export function generateSecretNumbers(count: number): number[] {
  if (count > 101) {
    throw new Error("Impossible de générer plus de 101 nombres distincts entre 0 et 100.");
  }
  const pool = Array.from({ length: 101 }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
