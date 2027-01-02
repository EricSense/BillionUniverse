import { NextResponse } from "next/server";
import { resetUniverse } from "@/lib/reach/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { personId?: unknown } | null;
  const personId = typeof body?.personId === "string" ? body.personId : "mira";
  return NextResponse.json(resetUniverse(personId));
}
