import { NextResponse } from "next/server";
import { readUniverse } from "@/lib/reach/store";

export const dynamic = "force-dynamic";

export function GET() {
  const universe = readUniverse();
  return NextResponse.json({
    layer: "Billion Universe",
    capability: "Reach",
    capabilities: universe.services,
  });
}
