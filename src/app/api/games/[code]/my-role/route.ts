import { NextResponse } from "next/server";
import { getIdentity } from "@/server/auth/session";
import { getGameByCode } from "@/server/game/store";
import { getMyRole } from "@/server/game/engine";

// Returns ONLY the caller's own role/word for this game — never any other
// player's. The caller is identified from their signed `identity` cookie,
// never from anything in the request body/query.
export async function GET(_request: Request, ctx: RouteContext<"/api/games/[code]/my-role">) {
  const { code } = await ctx.params;
  const identity = await getIdentity();
  if (!identity) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const game = getGameByCode(code);
  if (!game) {
    return NextResponse.json({ error: "Partie introuvable." }, { status: 404 });
  }

  const me = Array.from(game.players.values()).find((p) =>
    identity.kind === "user" ? p.userId === identity.userId : p.guestId === identity.guestId
  );
  if (!me) {
    return NextResponse.json({ error: "Tu ne fais pas partie de cette partie." }, { status: 403 });
  }

  const role = getMyRole(code, me.id);
  if (!role) {
    return NextResponse.json({ role: null });
  }
  return NextResponse.json({ role });
}
