import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET ?? (() => {
    throw new Error("JWT_SECRET is not set");
  })()
);

export type IdentityPayload =
  | { kind: "user"; userId: string; username: string }
  | { kind: "guest"; guestId: string; name: string };

const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export async function signIdentity(payload: IdentityPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secret);
}

export async function verifyIdentity(token: string): Promise<IdentityPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (payload.kind === "user" && typeof payload.userId === "string" && typeof payload.username === "string") {
      return { kind: "user", userId: payload.userId, username: payload.username };
    }
    if (payload.kind === "guest" && typeof payload.guestId === "string" && typeof payload.name === "string") {
      return { kind: "guest", guestId: payload.guestId, name: payload.name };
    }
    return null;
  } catch {
    return null;
  }
}

export const IDENTITY_COOKIE = "identity";
export const IDENTITY_COOKIE_MAX_AGE = MAX_AGE_SECONDS;

// Socket.IO connections don't go through Next.js's `cookies()` API, so the
// realtime server needs to parse the raw `Cookie` header itself.
export async function identityFromCookieHeader(
  cookieHeader: string | undefined
): Promise<IdentityPayload | null> {
  if (!cookieHeader) return null;
  const match = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${IDENTITY_COOKIE}=`));
  if (!match) return null;
  const token = decodeURIComponent(match.slice(IDENTITY_COOKIE.length + 1));
  return verifyIdentity(token);
}
