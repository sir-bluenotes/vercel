import { SignJWT, jwtVerify, type JWTPayload } from "jose";

// Edge-safe JWT helpers (no Node APIs) so they work in both middleware and
// server actions. The cookie is signed with AUTH_SECRET.
export const COOKIE_NAME = "stockflow_session";

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET || "dev-insecure-secret-change-me-please";
  return new TextEncoder().encode(secret);
}

export interface SessionData {
  userId: string;
  email: string;
  name: string;
}

export async function signToken(data: SessionData): Promise<string> {
  return new SignJWT({ ...data })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyToken(token: string): Promise<SessionData | null> {
  try {
    const { payload } = await jwtVerify<JWTPayload & SessionData>(token, getSecret());
    if (!payload.userId) return null;
    return { userId: payload.userId, email: payload.email, name: payload.name };
  } catch {
    return null;
  }
}
