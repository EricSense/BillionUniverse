import { NextResponse } from "next/server";
import { resetUniverse } from "@/lib/reach/store";

export const dynamic = "force-dynamic";

export function POST() {
  return NextResponse.json(resetUniverse());
}
