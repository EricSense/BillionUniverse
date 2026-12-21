import { createStoredSession } from "@/lib/tap/store";

export async function POST() {
  const created = createStoredSession();
  return Response.json(created);
}
