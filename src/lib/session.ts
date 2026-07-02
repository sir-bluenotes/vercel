import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_NAME, signToken, verifyToken, type SessionData } from "@/lib/jwt";

const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export async function createSession(data: SessionData): Promise<void> {
  const token = await signToken(data);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionData | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/** Use in server components/actions to guarantee an authenticated user. */
export async function requireUser(): Promise<SessionData> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}
