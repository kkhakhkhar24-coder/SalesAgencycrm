import { NextRequest, NextResponse } from "next/server";
import { connectDB, isValidObjectId } from "@/lib/mongodb";
import { User } from "@/models/User";
import { requireApiAuth, hashPassword } from "@/lib/auth";
import { DEFAULT_ROLE_PERMISSIONS, type RoleName } from "@/lib/permissions";
import { userUpdateSchema } from "@/lib/validations";
import { handleApiError, AppError } from "@/lib/utils/api";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("users:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid user ID", 400);
    const data = userUpdateSchema.parse(await req.json());
    await connectDB();

    const update: Record<string, any> = { ...data };
    if (data.password) {
      update.passwordHash = await hashPassword(data.password);
      delete update.password;
    }
    if (data.role) {
      update.permissions = DEFAULT_ROLE_PERMISSIONS[data.role as RoleName] || [];
    }

    const updated = await User.findByIdAndUpdate(id, update, { new: true }).select("-passwordHash");
    if (!updated) throw new AppError("User not found", 404);
    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth("users:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) throw new AppError("Invalid user ID", 400);
    if (id === auth.session.userId) {
      throw new AppError("You cannot delete your own account.", 400);
    }
    await connectDB();
    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) throw new AppError("User not found", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
