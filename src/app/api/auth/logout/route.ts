import { NextResponse } from "next/server";
import { clearIdentityCookie } from "@/server/auth/session";

export async function POST() {
  return clearIdentityCookie(NextResponse.json({ ok: true }));
}
