import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import {
  verifyPassword,
  signSessionToken,
  setSessionCookie,
} from "@/lib/auth";
import { DEFAULT_ROLE_PERMISSIONS, type RoleName } from "@/lib/permissions";
import { loginSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = loginSchema.parse(body);

    await connectDB();
    const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Your account has been disabled. Contact administrator." },
        { status: 403 }
      );
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const rolePerms =
      user.permissions?.length > 0
        ? Array.from(user.permissions, String)
        : [...(DEFAULT_ROLE_PERMISSIONS[user.role as RoleName] || [])];

    const payload = {
      userId: String(user._id),
      email: String(user.email),
      name: String(user.name),
      role: String(user.role),
      permissions: rolePerms,
    };

    const token = await signSessionToken(payload);
    await setSessionCookie(token);

    user.lastLoginAt = new Date();
    await user.save();

    await recordAudit(payload, {
      action: "LOGIN",
      entityType: "User",
      entityId: payload.userId,
      details: `${user.name} signed in`,
    });

    return NextResponse.json({ user: payload });
  } catch (err) {
    return handleApiError(err, "Failed to sign in");
  }
}
