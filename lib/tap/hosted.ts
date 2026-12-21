import { isZoneId } from "./catalog";
import type { ParseFailure, ParsedIntent } from "./planners";

export function hostedModelConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export function parseHostedProposal(value: unknown): ParsedIntent | ParseFailure {
  if (!value || typeof value !== "object") {
    return { error: "The hosted model did not return a TAP proposal." };
  }
  const record = value as Record<string, unknown>;
  if (typeof record.error === "string" && record.error.trim()) {
    return { error: record.error.trim().slice(0, 300) };
  }
  if (record.action === "device.status") {
    return { action: "device.status" };
  }
  if (record.action !== "object.relocate") {
    return { error: "The hosted model proposed an action TAP does not recognize." };
  }
  if (record.objectId !== "T-17") {
    return { error: "The hosted model named an object that is not in the cell inventory." };
  }
  if (typeof record.destination !== "string" || !isZoneId(record.destination)) {
    return { error: "The hosted model did not name a declared destination zone." };
  }
  return {
    action: "object.relocate",
    objectId: "T-17",
    destination: record.destination,
  };
}

export async function proposeWithHostedModel(
  intent: string,
): Promise<ParsedIntent | ParseFailure> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return { error: "No hosted model is connected. Use Helix or Northstar, or configure a model key on the gateway." };
  }

  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You propose Touch Actuation Protocol actions. You do not authorize, execute, or verify them. Reply with JSON only. For a move, reply {\"action\":\"object.relocate\",\"objectId\":\"T-17\",\"destination\":\"staging\"|\"inspection\"|\"restricted\"}. For a status read, reply {\"action\":\"device.status\"}. If the intent is not one of those, reply {\"error\":\"short reason\"}. The only object in the cell is T-17.",
          },
          { role: "user", content: intent },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return { error: "The hosted model could not be reached." };
  }

  if (!response.ok) {
    return { error: "The hosted model rejected the proposal request." };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { error: "The hosted model returned an unreadable response." };
  }

  const content =
    payload &&
    typeof payload === "object" &&
    "choices" in payload &&
    Array.isArray((payload as { choices: unknown }).choices)
      ? (payload as { choices: Array<{ message?: { content?: unknown } }> }).choices[0]?.message
          ?.content
      : null;

  if (typeof content !== "string") {
    return { error: "The hosted model did not return a proposal." };
  }

  try {
    return parseHostedProposal(JSON.parse(content));
  } catch {
    return { error: "The hosted model did not return JSON." };
  }
}
