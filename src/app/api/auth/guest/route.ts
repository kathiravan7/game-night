import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import * as z from "zod";
import { getIdentity, setIdentityCookie } from "@/server/auth/session";

const GuestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Le pseudo est requis." })
    .max(20, { error: "Le pseudo doit faire au plus 20 caractères." }),
});

// Mints (or renames) a guest identity. Guests keep the same guestId across
// requests as long as their `identity` cookie survives, which is what lets
// them reconnect into a game after a refresh or dropped connection.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = GuestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: z.prettifyError(parsed.error) },
      { status: 400 }
    );
  }

  const current = await getIdentity();
  const guestId = current?.kind === "guest" ? current.guestId : nanoid(12);

  const response = NextResponse.json({ guestId, name: parsed.data.name });
  return setIdentityCookie(response, {
    kind: "guest",
    guestId,
    name: parsed.data.name,
  });
}
