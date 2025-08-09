import { NextRequest, NextResponse } from "next/server";
import { addCase, listCases } from "@/lib/store";
import type { CreateCaseRequestBody } from "@/lib/types";

export async function GET() {
  return NextResponse.json(listCases());
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as CreateCaseRequestBody;
  // Basic required fields
  if (!body.ageRange || !body.sex || !body.cancerSubtype || !body.region || !body.doctor) {
    return NextResponse.json({ message: "Missing required fields" }, { status: 400 });
  }
  const created = addCase(body);
  return NextResponse.json(created, { status: 201 });
}