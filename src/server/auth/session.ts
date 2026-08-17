import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  IDENTITY_COOKIE,
  IDENTITY_COOKIE_MAX_AGE,
  signIdentity,
  verifyIdentity,
  type IdentityPayload,
} from "./jwt";

// Reads the caller's identity from the signed `identity` cookie. This is the
// ONLY source of truth for "who is making this request" — never trust a
// userId/guestId passed in a request body.
export async function getIdentity(): Promise<IdentityPayload | null> {
  const store = await cookies();
  const token = store.get(IDENTITY_COOKIE)?.value;
  if (!token) return null;
  return verifyIdentity(token);
}

export async function setIdentityCookie(
  response: NextResponse,
  payload: IdentityPayload
): Promise<NextResponse> {
  const token = await signIdentity(payload);
  response.cookies.set(IDENTITY_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: IDENTITY_COOKIE_MAX_AGE,
  });
  return response;
}

export function clearIdentityCookie(response: NextResponse): NextResponse {
  response.cookies.set(IDENTITY_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
