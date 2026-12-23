import { NextResponse } from "next/server";
import { readUniverse } from "@/lib/reach/store";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(readUniverse());
}
