const USER_AGENT = "BillionUniverse-Reach/0.1 (https://github.com/EricSense/BillionUniverse)";

export interface RealRecord {
  ok: boolean;
  source: string;
  title: string;
  body: string;
  confirmation: string;
}

type Fetcher = typeof fetch;

let fetcher: Fetcher = fetch;

export function setFetcher(next: Fetcher): void {
  fetcher = next;
}

export function resetFetcher(): void {
  fetcher = fetch;
}

async function getJson(url: string): Promise<{ ok: boolean; status: number; data: unknown }> {
  const response = await fetcher(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
    signal: AbortSignal.timeout(8000),
  });
  const data = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, data };
}

export async function readKnowledge(title: string): Promise<RealRecord> {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  try {
    const result = await getJson(url);
    const data = result.data as
      | {
          title?: string;
          displaytitle?: string;
          extract?: string;
          content_urls?: { desktop?: { page?: string } };
        }
      | null;
    if (!result.ok || !data?.title || !data.extract) {
      return {
        ok: false,
        source: url,
        title,
        body: "Nothing came back.",
        confirmation: `Public knowledge returned status ${result.status}.`,
      };
    }
    const display = data.displaytitle?.replace(/<[^>]+>/g, "") || data.title;
    return {
      ok: true,
      source: data.content_urls?.desktop?.page ?? url,
      title: display,
      body: data.extract,
      confirmation: `Wikipedia confirmed the summary of ${display}.`,
    };
  } catch {
    return {
      ok: false,
      source: url,
      title,
      body: "Nothing came back.",
      confirmation: "Public knowledge could not be reached.",
    };
  }
}

export async function lookupRepository(fullName: string): Promise<RealRecord> {
  const url = `https://api.github.com/repos/${fullName}`;
  try {
    const result = await getJson(url);
    const data = result.data as
      | {
          full_name?: string;
          description?: string | null;
          default_branch?: string;
          html_url?: string;
          private?: boolean;
        }
      | null;
    if (!result.ok || !data?.full_name || data.private) {
      return {
        ok: false,
        source: url,
        title: fullName,
        body: "Nothing came back.",
        confirmation: `Public code returned status ${result.status}.`,
      };
    }
    const description = data.description?.trim() || "No description is posted.";
    return {
      ok: true,
      source: data.html_url ?? url,
      title: data.full_name,
      body: `${data.full_name}: ${description}. Default branch ${data.default_branch ?? "unknown"}.`,
      confirmation: `GitHub confirmed the public repository ${data.full_name}.`,
    };
  } catch {
    return {
      ok: false,
      source: url,
      title: fullName,
      body: "Nothing came back.",
      confirmation: "Public code could not be reached.",
    };
  }
}
