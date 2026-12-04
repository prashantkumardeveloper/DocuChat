import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel } from "@/models";
import { requireApiUser } from "@/lib/api/auth-guard";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { setSessionCookie, signSessionToken } from "@/lib/auth/session";
import {
  updatePasswordSchema,
  updateProfileSchema,
} from "@/lib/validation/schemas";

export async function PATCH(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const updated = await UserModel.findByIdAndUpdate(
      auth.user.id,
      {
        name: parsed.data.name,
        title: parsed.data.title ?? "",
        bio: parsed.data.bio ?? "",
      },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const token = await signSessionToken({
      userId: updated._id.toString(),
      email: updated.email,
      name: updated.name,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: updated._id.toString(),
        name: updated.name,
        email: updated.email,
        title: updated.title,
        bio: updated.bio,
        preferences: updated.preferences,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = updatePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid password payload." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const user = await UserModel.findById(auth.user.id).select("+passwordHash");
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const matches = await verifyPassword(
      parsed.data.currentPassword,
      user.passwordHash
    );
    if (!matches) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    user.passwordHash = await hashPassword(parsed.data.newPassword);
    await user.save();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update password error:", error);
    return NextResponse.json(
      { error: "Failed to update password." },
      { status: 500 }
    );
  }
}
