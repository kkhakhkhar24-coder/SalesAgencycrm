import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { requireApiAuth, hashPassword } from "@/lib/auth";
import { DEFAULT_ROLE_PERMISSIONS, type RoleName } from "@/lib/permissions";
import { userCreateSchema } from "@/lib/validations";
import { handleApiError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function GET() {
  const auth = await requireApiAuth("users:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const items = await User.find().select("-passwordHash").sort({ createdAt: -1 }).lean();
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth("users:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = userCreateSchema.parse(await req.json());
    await connectDB();

    const passwordHash = await hashPassword(data.password);
    const created = await User.create({
      name: data.name,
      email: data.email.toLowerCase(),
      passwordHash,
      phone: data.phone,
      role: data.role,
      permissions: DEFAULT_ROLE_PERMISSIONS[data.role as RoleName] || [],
      status: data.status || "ACTIVE",
    });

    await recordAudit(auth.session, {
      action: "CREATE_USER",
      entityType: "User",
      entityId: String(created._id),
      details: `Created user ${created.email} with role ${created.role}`,
    });

    const safe = created.toObject();
    delete (safe as any).passwordHash;
    return NextResponse.json({ item: safe }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
