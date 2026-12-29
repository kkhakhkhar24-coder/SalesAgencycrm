import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function handleApiError(err: any, fallbackMessage = "Internal server error") {
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: err.errors.map((e) => ({
          path: e.path.join("."),
          message: e.message,
        })),
      },
      { status: 400 }
    );
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return NextResponse.json(
      { error: `Duplicate value for ${field}. It must be unique.` },
      { status: 409 }
    );
  }

  if (err?.statusCode) {
    return NextResponse.json({ error: err.message }, { status: err.statusCode });
  }

  console.error("[API Error]", err);
  return NextResponse.json(
    { error: err?.message || fallbackMessage },
    { status: 500 }
  );
}

export class AppError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
