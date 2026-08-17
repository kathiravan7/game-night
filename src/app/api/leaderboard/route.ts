import { NextResponse } from "next/server";
import { prisma } from "@/server/database/prisma";

export async function GET() {
  const stats = await prisma.statistics.findMany({
    where: { gamesPlayed: { gt: 0 } },
    orderBy: { totalScore: "desc" },
    take: 50,
    include: { user: { select: { username: true } } },
  });

  return NextResponse.json({
    leaderboard: stats.map((s, index) => ({
      rank: index + 1,
      username: s.user.username,
      totalScore: s.totalScore,
      wins: s.wins,
      gamesPlayed: s.gamesPlayed,
      winRate: s.gamesPlayed > 0 ? Math.round((s.wins / s.gamesPlayed) * 100) : 0,
    })),
  });
}
