import { NextResponse } from "next/server";
import { buildAnalytics } from "@/lib/store";

export async function GET() {
  return NextResponse.json(buildAnalytics());
}