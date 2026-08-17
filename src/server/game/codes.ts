import { prisma } from "@/server/database/prisma";

// Excludes visually ambiguous characters (0/O, 1/I/L) so codes are easy to
// read aloud and type on a phone.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 4;

function randomCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return code;
}

export async function generateUniqueGameCode(): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = randomCode();
    const existing = await prisma.game.findUnique({ where: { code }, select: { id: true } });
    if (!existing) return code;
  }
  throw new Error("Impossible de générer un code de partie unique.");
}
