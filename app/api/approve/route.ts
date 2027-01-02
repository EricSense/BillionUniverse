import { NextResponse } from "next/server";
import { submitDecision } from "@/lib/reach/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { personId?: unknown; reachId?: unknown; approve?: unknown }
    | null;
  const personId = typeof body?.personId === "string" ? body.personId : "";
  const reachId = typeof body?.reachId === "string" ? body.reachId : "";
  const approve = body?.approve === true;
  if (typeof body?.approve !== "boolean") {
    return NextResponse.json(
      { error: "approve must be true or false.", universe: null },
      { status: 400 },
    );
  }
  const outcome = await submitDecision(personId, reachId, approve);
  if (outcome.error) {
    return NextResponse.json(outcome, { status: 400 });
  }
  return NextResponse.json(outcome.universe);
}
