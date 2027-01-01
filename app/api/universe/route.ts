import { NextResponse } from "next/server";
import { readUniverse } from "@/lib/reach/store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const personId = new URL(request.url).searchParams.get("personId") ?? "ken";
  return NextResponse.json(readUniverse(personId));
}
