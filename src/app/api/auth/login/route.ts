import { NextResponse } from "next/server";
import * as z from "zod";
import { prisma } from "@/server/database/prisma";
import { verifyPassword } from "@/server/auth/password";
import { setIdentityCookie } from "@/server/auth/session";

const LoginSchema = z.object({
  email: z.email({ error: "Adresse email invalide." }).trim().toLowerCase(),
  password: z.string().min(1, { error: "Mot de passe requis." }),
});

const INVALID_CREDENTIALS = "Email ou mot de passe incorrect.";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 });
  }
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 });
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 });
  }

  const response = NextResponse.json({
    user: { id: user.id, username: user.username, email: user.email },
  });
  return setIdentityCookie(response, {
    kind: "user",
    userId: user.id,
    username: user.username,
  });
}
