import { NextResponse } from "next/server";
import * as z from "zod";
import { prisma } from "@/server/database/prisma";
import { hashPassword } from "@/server/auth/password";
import { setIdentityCookie } from "@/server/auth/session";

const RegisterSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, { error: "Le pseudo doit faire au moins 3 caractères." })
    .max(20, { error: "Le pseudo doit faire au plus 20 caractères." })
    .regex(/^[a-zA-Z0-9_]+$/, {
      error: "Le pseudo ne peut contenir que des lettres, chiffres et underscores.",
    }),
  email: z.email({ error: "Adresse email invalide." }).trim().toLowerCase(),
  password: z
    .string()
    .min(8, { error: "Le mot de passe doit faire au moins 8 caractères." })
    .max(72, { error: "Le mot de passe est trop long." }),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: z.prettifyError(parsed.error) },
      { status: 400 }
    );
  }
  const { username, email, password } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
    select: { email: true, username: true },
  });
  if (existing) {
    const field = existing.email === email ? "email" : "username";
    return NextResponse.json(
      {
        error:
          field === "email"
            ? "Un compte existe déjà avec cet email."
            : "Ce pseudo est déjà pris.",
      },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      username,
      email,
      passwordHash,
      stats: { create: {} },
    },
  });

  const response = NextResponse.json({
    user: { id: user.id, username: user.username, email: user.email },
  });
  return setIdentityCookie(response, {
    kind: "user",
    userId: user.id,
    username: user.username,
  });
}
