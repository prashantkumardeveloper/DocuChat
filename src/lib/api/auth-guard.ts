import { NextResponse } from "next/server";
import { getCurrentUser, type AuthenticatedUser } from "@/lib/auth/session";

export async function requireApiUser(): Promise<
  | { user: AuthenticatedUser; response: null }
  | { user: null; response: NextResponse }
> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return {
        user: null,
        response: NextResponse.json(
          { error: "Authentication required. Please sign in." },
          { status: 401 }
        ),
      };
    }
    return { user, response: null };
  } catch (error) {
    console.error("Auth guard error:", error);
    return {
      user: null,
      response: NextResponse.json(
        { error: "Unable to verify session." },
        { status: 500 }
      ),
    };
  }
}

export function isValidObjectId(id: string): boolean {
  return /^[a-fA-F0-9]{24}$/.test(id);
}
