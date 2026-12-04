import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/api/auth-guard";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  return NextResponse.json({ user: auth.user });
}
