import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import {
  requireApiAuth,
  verifyPassword,
  hashPassword,
  signSessionToken,
  setSessionCookie,
} from "@/lib/auth";
import { handleApiError, AppError } from "@/lib/utils/api";

const accountUpdateSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  email: z.string().email("Enter a valid email address"),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
});

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  return NextResponse.json({
    user: {
      name: auth.session.name,
      email: auth.session.email,
    },
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = accountUpdateSchema.parse(await req.json());
    await connectDB();

    const user = await User.findById(auth.session.userId).select("+passwordHash");
    if (!user) throw new AppError("User not found", 404);

    const normalizedEmail = data.email.toLowerCase().trim();
    const wantsPasswordChange = Boolean(data.newPassword && data.newPassword.length > 0);
    const emailChanged = normalizedEmail !== user.email;

    if (wantsPasswordChange || emailChanged) {
      if (!data.currentPassword) {
        throw new AppError("Current password is required to change User ID or password.", 400);
      }
      const ok = await verifyPassword(data.currentPassword, user.passwordHash);
      if (!ok) {
        throw new AppError("Current password is incorrect.", 401);
      }
    }

    if (emailChanged) {
      const existing = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      }).lean();
      if (existing) {
        throw new AppError("Another account already uses this email.", 409);
      }
      user.email = normalizedEmail;
    }

    user.name = data.name.trim();

    if (wantsPasswordChange) {
      if ((data.newPassword || "").length < 6) {
        throw new AppError("New password must be at least 6 characters.", 400);
      }
      user.passwordHash = await hashPassword(data.newPassword!);
    }

    await user.save();

    const payload = {
      userId: String(user._id),
      email: String(user.email),
      name: String(user.name),
      role: String(user.role),
      permissions: auth.session.permissions,
    };

    const token = await signSessionToken(payload);
    await setSessionCookie(token);

    return NextResponse.json({
      user: { name: payload.name, email: payload.email },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
