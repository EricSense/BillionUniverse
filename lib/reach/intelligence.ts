import { noticeFromIntention } from "./universe";
import type { Plan } from "./types";

export function knowledgeFromIntention(intention: string): string | null {
  const match = intention.match(
    /(?:wikipedia(?: summary)?(?: of| for)?|encyclopedia(?: summary)?(?: of| for)?|public knowledge(?: of| for)?)\s+(.+)/i,
  );
  if (!match) return null;
  const title = match[1]
    .trim()
    .replace(/[.?!]+$/, "")
    .replace(/^(the|a|an)\s+/i, "");
  if (!title || !/^[\w\s\-'.()]+$/.test(title)) return null;
  return title;
}

export function repositoryFromIntention(intention: string): string | null {
  if (/\bbillion universe repository\b/i.test(intention)) {
    return "EricSense/BillionUniverse";
  }
  const match = intention.match(
    /(?:github(?: repository| repo)?|repository|repo)\s+([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)/i,
  );
  return match ? match[1] : null;
}

function normalize(intention: string): string {
  return intention.toLowerCase();
}

export function planIntention(intention: string): Plan {
  const text = normalize(intention);

  if (/\b(restricted archive|open the archive|open archive)\b/.test(text)) {
    return {
      operation: "open-archive",
      serviceId: "restricted-archive",
      summary: "Open the restricted archive and return the keeper copy.",
      target: "open",
    };
  }

  const noticeTarget = noticeFromIntention(intention);
  if (noticeTarget || /\b(change the notice|post the notice|update the notice)\b/.test(text)) {
    return {
      operation: "change-notice",
      serviceId: "notice-board",
      summary: noticeTarget
        ? `Change the public notice to "${noticeTarget}"`
        : "Change the public notice.",
      target: noticeTarget,
    };
  }

  if (/\b(file the inspection report|file .*report|file the report)\b/.test(text)) {
    return {
      operation: "file-report",
      serviceId: "public-library",
      summary: "File the inspection report in the public library.",
      target: "filed",
    };
  }

  if (/\b(release order 1842|release .*order|release order)\b/.test(text)) {
    return {
      operation: "release-order",
      serviceId: "order-ledger",
      summary: "Release order 1842 in the order ledger.",
      target: "released",
    };
  }

  if (/\b(record the march|record .*ledger|record the total)\b/.test(text)) {
    return {
      operation: "record-total",
      serviceId: "compute-mill",
      summary: "Total the March ledger on the compute mill and record the result.",
      target: "recorded",
    };
  }

  if (/\b(inspection report|retrieve .*report|bring .*report|get .*report)\b/.test(text)) {
    return {
      operation: "retrieve-report",
      serviceId: "public-library",
      summary: "Retrieve the inspection report from the public library.",
      target: null,
    };
  }

  if (/\b(order 1842|look up order|lookup order)\b/.test(text)) {
    return {
      operation: "lookup-order",
      serviceId: "order-ledger",
      summary: "Look up order 1842 in the order ledger.",
      target: null,
    };
  }

  if (/\b(march ledger|total the march|sum the march|add the march|compute)\b/.test(text)) {
    return {
      operation: "sum-ledger",
      serviceId: "compute-mill",
      summary: "Send the March ledger to the compute mill and return the total.",
      target: null,
    };
  }

  const knowledgeTarget = knowledgeFromIntention(intention);
  if (knowledgeTarget || /\b(wikipedia|encyclopedia|public knowledge)\b/.test(text)) {
    return {
      operation: "read-knowledge",
      serviceId: "public-knowledge",
      summary: knowledgeTarget
        ? `Retrieve the public knowledge summary of ${knowledgeTarget}.`
        : "Retrieve a public knowledge summary.",
      target: knowledgeTarget,
    };
  }

  const repositoryTarget = repositoryFromIntention(intention);
  if (repositoryTarget || /\b(github|repository|repo)\b/.test(text)) {
    return {
      operation: "lookup-repository",
      serviceId: "public-code",
      summary: repositoryTarget
        ? `Look up the public repository ${repositoryTarget}.`
        : "Look up a public repository.",
      target: repositoryTarget,
    };
  }

  if (/\b(notice|rule)\b/.test(text)) {
    return {
      operation: "read-notice",
      serviceId: "notice-board",
      summary: "Read the public notice.",
      target: null,
    };
  }

  return {
    operation: null,
    serviceId: null,
    summary: "No digital capability in this universe can carry that ask.",
    target: null,
  };
}
