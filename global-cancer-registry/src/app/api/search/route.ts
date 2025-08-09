import { NextRequest, NextResponse } from "next/server";
import { searchCases } from "@/lib/store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const subtype = (searchParams.get("subtype") as "Hodgkin lymphoma" | "Non-Hodgkin lymphoma" | null) || undefined;
  const genomicMarker = searchParams.get("marker") || undefined;
  const region = searchParams.get("region") || undefined;
  const ageRange = (searchParams.get("ageRange") as import("@/lib/types").AgeRange | null) || undefined;

  const results = searchCases({ subtype, genomicMarker, region, ageRange });
  return NextResponse.json(results);
}