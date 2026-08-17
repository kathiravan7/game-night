import { NextResponse } from "next/server";
import { prisma } from "@/server/database/prisma";
import { getIdentity } from "@/server/auth/session";

export async function GET() {
  const identity = await getIdentity();
  if (!identity) {
    return NextResponse.json({ identity: null });
  }

  if (identity.kind === "guest") {
    return NextResponse.json({ identity });
  }

  const user = await prisma.user.findUnique({
    where: { id: identity.userId },
    select: {
      id: true,
      username: true,
      email: true,
      avatar: true,
      createdAt: true,
      stats: true,
    },
  });
  if (!user) {
    return NextResponse.json({ identity: null });
  }

  return NextResponse.json({ identity, user });
}
