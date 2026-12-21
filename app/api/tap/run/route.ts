import {
  publicResult,
  runToCompletion,
  validateRunInput,
} from "@/lib/tap/gateway";
import { hostedModelConfigured } from "@/lib/tap/hosted";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const input = validateRunInput(body);
  if ("error" in input) {
    return Response.json({ error: input.error }, { status: 400 });
  }
  if (input.modelId === "hosted" && !hostedModelConfigured()) {
    return Response.json(
      { error: "No hosted model is connected to this gateway." },
      { status: 409 },
    );
  }

  const session = await runToCompletion(input);
  return Response.json(publicResult(session));
}
