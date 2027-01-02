import { NextResponse } from "next/server";
import { submitAsk } from "@/lib/reach/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { personId?: unknown; ask?: unknown; change?: unknown }
    | null;
  const personId = typeof body?.personId === "string" ? body.personId : "";
  const ask =
    typeof body?.ask === "string"
      ? body.ask
      : typeof body?.change === "string"
        ? body.change
        : "";
  const outcome = await submitAsk(personId, ask);
  if (outcome.error) {
    return NextResponse.json(outcome, { status: 400 });
  }
  return NextResponse.json(outcome.universe);
}
