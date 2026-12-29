import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { BusinessSettings } from "@/models/BusinessSettings";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/utils/api";
import { recordAudit } from "@/lib/utils/audit";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    let settings = await BusinessSettings.findOne({ key: "DEFAULT" }).lean();
    if (!settings) {
      settings = (await BusinessSettings.create({ key: "DEFAULT" })).toObject();
    }
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiAuth("settings:manage");
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    await connectDB();
    delete body._id;
    delete body.key;

    const settings = await BusinessSettings.findOneAndUpdate(
      { key: "DEFAULT" },
      { $set: body },
      { new: true, upsert: true }
    );

    await recordAudit(auth.session, {
      action: "UPDATE_SETTINGS",
      entityType: "BusinessSettings",
      entityId: String(settings._id),
      details: "Updated business & ERP settings",
    });

    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}
