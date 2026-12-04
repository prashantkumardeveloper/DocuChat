import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getEnv } from "@/lib/env";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel, type IUserPreferences } from "@/models";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  title: string;
  bio: string;
  preferences: IUserPreferences;
  createdAt: string;
}

function getSigningKey(): Uint8Array {
  const { authSecret } = getEnv();
  if (!authSecret || authSecret.length < 16) {
    throw new Error(
      "AUTH_SECRET is not configured or too short (minimum 16 characters)."
    );
  }
  return new TextEncoder().encode(authSecret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSigningKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSigningKey());
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.name !== "string") {
      return null;
    }
    return {
      userId: payload.sub,
      email: payload.email,
      name: payload.name,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const { authCookieName } = getEnv();
  const cookieStore = await cookies();
  cookieStore.set(authCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const { authCookieName } = getEnv();
  const cookieStore = await cookies();
  cookieStore.delete(authCookieName);
}

export async function getSessionPayload(): Promise<SessionPayload | null> {
  const { authCookieName } = getEnv();
  const cookieStore = await cookies();
  const token = cookieStore.get(authCookieName)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await getSessionPayload();
  if (!session) return null;

  await connectToDatabase();
  const user = await UserModel.findById(session.userId).lean();
  if (!user) return null;

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    title: user.title ?? "Document Researcher",
    bio: user.bio ?? "",
    preferences: {
      theme: user.preferences?.theme ?? "system",
      ragTopK: user.preferences?.ragTopK ?? 6,
      ragMinSimilarity: user.preferences?.ragMinSimilarity ?? 0.25,
      responseStyle: user.preferences?.responseStyle ?? "balanced",
    },
    createdAt: user.createdAt.toISOString(),
  };
}
