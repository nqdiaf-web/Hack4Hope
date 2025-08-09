import { NextRequest, NextResponse } from "next/server";
import { verifyDoctor } from "@/lib/store";
import type { LoginRequestBody } from "@/lib/types";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as LoginRequestBody;
  const { medicalId, hospital, region, email } = body;

  if (!medicalId || !hospital || !region) {
    return NextResponse.json({ ok: false, message: "Missing required fields" }, { status: 400 });
  }

  // Simulate external verification (e.g., IQVIA OneKey)
  const doctor = verifyDoctor(medicalId, hospital, region, email);
  if (!doctor) {
    return NextResponse.json(
      {
        ok: false,
        message: "Verification failed. Check Medical ID, hospital, and region.",
      },
      { status: 401 }
    );
  }

  const sessionToken = `sess_${Math.random().toString(36).slice(2)}_${Date.now()}`;

  const res = NextResponse.json({ ok: true, sessionToken, doctor });
  res.cookies.set("gcr_session", sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return res;
}