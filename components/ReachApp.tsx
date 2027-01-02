"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Mark } from "@/components/Mark";
import type { PersonId, ReachOutcome, UniverseView } from "@/lib/reach/types";

const ASKS = [
  "Retrieve the Wikipedia summary of the iPhone",
  "Look up the Billion Universe repository",
  "Read the notice",
  "Retrieve the inspection report",
  "Look up order 1842",
  "Total the March ledger",
  "Open the restricted archive",
  "Find a tide table for Europa",
];

const TRY_PATH = [
  "Ask for the Wikipedia summary of the iPhone. Reach should return the live record.",
  "Ask for the Billion Universe repository. Reach should confirm the public repository.",
  "Ask for the inspection report. As a customer, that capability stays closed.",
  "Switch to Mira Sol and retrieve the inspection report. The demonstration universe can carry that ask.",
  "Read the accountable outcome: asked, found, allowed, happened, and whether anything changed.",
];

const LAYERS = [
  ["Reach Interface", "Take what the person asked for."],
  ["Reach Intelligence", "Determine the work the universe must do."],
  ["Reach Discovery", "Find the capability that can carry it."],
  ["Reach Network", "Open only the access that is allowed."],
  ["Reach Execution", "Perform the work in the system that holds it."],
  ["Reach Verification", "Return what actually happened."],
] as const;

function latest(universe: UniverseView | null): ReachOutcome | null {
  return universe?.outcomes[0] ?? null;
}

export function ReachApp() {
  const [universe, setUniverse] = useState<UniverseView | null>(null);
  const [personId, setPersonId] = useState<PersonId>("you");
  const [intention, setIntention] = useState(ASKS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const person = useMemo(
    () => universe?.people.find((item) => item.id === personId) ?? null,
    [universe, personId],
  );
  const canSeeRecords = Boolean(person?.canUseServices);
  const canSeeArchive = Boolean(person?.canUseServices || person?.canApprove);
  const result = latest(universe);

  async function load(nextPersonId = personId) {
    const response = await fetch(`/api/universe?personId=${nextPersonId}`);
    const data = (await response.json()) as UniverseView;
    setUniverse(data);
  }

  useEffect(() => {
    load(personId).catch(() => setError("The universe did not open."));
  }, [personId]);

  async function send(path: string, body?: unknown) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Reach could not finish.");
        if (data.universe) setUniverse(data.universe);
        return;
      }
      setUniverse(data as UniverseView);
    } catch {
      setError("Reach could not finish.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send("/api/reach", { personId, ask: intention });
  }

  async function resetUniverse() {
    setPersonId("you");
    setIntention(ASKS[0]);
    await send("/api/reset", { personId: "you" });
  }

  return (
    <div className="page">
      <header className="top">
        <div className="brand">
          <Mark />
          <div>
            <p className="eyebrow">Billion Universe</p>
            <h1>The layer</h1>
          </div>
        </div>
        <p className="lede">
          A person asks for something that lives beyond their own screen, tools,
          or machines. Billion Universe finds the capability, uses only what is
          allowed, and returns what actually happened.
        </p>
        <p className="tagline">Beyond your limits. Into the universe. Back with results.</p>
      </header>

      <section className="birth">
        <article>
          <p className="eyebrow">The problem</p>
          <h2>The result lives somewhere else</h2>
          <p>
            A person can want an answer, a file, a record, or a finished piece
            of work, and still be stopped by the screen in front of them. The
            capability sits in another site, document, computer, company, or
            machine. Today the person has to know where it is, how to get in,
            and whether the result can be trusted.
          </p>
        </article>
        <article>
          <p className="eyebrow">The solution</p>
          <h2>Reach brings the result back</h2>
          <p>
            Billion Universe takes the ask, finds the capability, uses only
            what is allowed, performs the work, and returns what actually
            happened. The person does not need to know which system holds the
            result.
          </p>
        </article>
      </section>

      <section className="birth">
        <article>
          <p className="eyebrow">The change</p>
          <h2>One ask reaches the universe</h2>
          <p>
            The screen phone made the device itself the interface. Billion
            Universe makes intention the interface. A person does not need to
            know which company, computer, document, or machine holds the result.
          </p>
        </article>
        <article>
          <p className="eyebrow">The infrastructure</p>
          <h2>A layer other work can run on</h2>
          <p>
            Computing became a layer. Search became a layer. Electric vehicles
            became a layer for movement. Billion Universe is the access layer:
            Reach, permission, execution, and a verified result.
          </p>
        </article>
      </section>

      <section className="try-path">
        <p className="eyebrow">How to try it</p>
        <h2>A customer can test Reach here</h2>
        <p>
          Arrive as yourself. Ask for something beyond this screen. Read the
          accountable outcome. Public knowledge and public code are real.
          The other capabilities show permission, execution, and verification
          in a first connected universe.
        </p>
        <ol>
          {TRY_PATH.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <main className="stage">
        <section className="ask-panel">
          <div className="people" role="group" aria-label="Who is reaching">
            {(universe?.people ?? []).map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.id === personId ? "person active" : "person"}
                onClick={() => setPersonId(item.id)}
              >
                <strong>{item.name}</strong>
                <span>{item.role}</span>
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit}>
            <label htmlFor="intention">Ask</label>
            <textarea
              id="intention"
              value={intention}
              onChange={(event) => setIntention(event.target.value)}
              rows={3}
              maxLength={280}
            />
            <div className="ask-actions">
              <button type="submit" disabled={busy || !universe}>
                {busy ? "Reaching…" : "Reach"}
              </button>
              <button
                type="button"
                className="ghost"
                disabled={busy}
                onClick={() => void resetUniverse()}
              >
                Reset the universe
              </button>
            </div>
          </form>

          <div className="examples">
            {ASKS.map((example) => (
              <button
                key={example}
                type="button"
                className="example"
                onClick={() => setIntention(example)}
              >
                {example}
              </button>
            ))}
          </div>

          {error ? <p className="error">{error}</p> : null}

          {universe?.pending ? (
            <div className="pending">
              <p>
                {universe.pending.personName} asked to open the restricted
                archive. Permission is required before the universe proceeds.
              </p>
              {person?.canApprove ? (
                <div className="ask-actions">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void send("/api/approve", {
                        personId,
                        reachId: universe.pending?.id,
                        approve: true,
                      })
                    }
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    disabled={busy}
                    onClick={() =>
                      void send("/api/approve", {
                        personId,
                        reachId: universe.pending?.id,
                        approve: false,
                      })
                    }
                  >
                    Refuse
                  </button>
                </div>
              ) : (
                <p className="hint">
                  Switch to Ruth Calder to approve or refuse. The person who
                  asked cannot approve their own reach.
                </p>
              )}
            </div>
          ) : null}
        </section>

        <section className="result-panel" aria-live="polite">
          <p className="eyebrow">Accountable outcome</p>
          {result ? (
            <>
              <p className={`status status-${result.status}`}>{result.status}</p>
              <p className="accountable">{result.accountable}</p>
              <dl className="facts">
                <div>
                  <dt>Asked</dt>
                  <dd>{result.intention}</dd>
                </div>
                <div>
                  <dt>Found</dt>
                  <dd>{result.found}</dd>
                </div>
                <div>
                  <dt>Allowed</dt>
                  <dd>{result.permissionUsed}</dd>
                </div>
                <div>
                  <dt>Happened</dt>
                  <dd>{result.returned}</dd>
                </div>
                <div>
                  <dt>Changed</dt>
                  <dd>{result.changed ? "Yes" : "No"}</dd>
                </div>
              </dl>
              <div className="delta">
                <article>
                  <h3>Before</h3>
                  <p>{result.before}</p>
                </article>
                <article>
                  <h3>After</h3>
                  <p>{result.after}</p>
                </article>
              </div>
              <ol className="steps">
                {result.steps.map((step) => (
                  <li key={step.name} className={step.ok ? "ok" : "wait"}>
                    <strong>{step.name}</strong>
                    <span>{step.detail}</span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className="empty">
              Ask the universe. Reach will find the capability, use only what is
              allowed, and return a verified outcome.
            </p>
          )}
        </section>
      </main>

      <section className="universe">
        <div className="universe-head">
          <div>
            <p className="eyebrow">Stage 1 · Digital Reach</p>
            <h2>The first connected universe</h2>
          </div>
          <p>
            Public knowledge and public code are real systems beyond this
            demonstration. The other capabilities stand in for documents,
            records, computers, and archives. Later stages add organizations,
            machines, and a wider network.
          </p>
        </div>

        <div className="services">
          {(universe?.services ?? []).map((service) => (
            <article key={service.id}>
              <h3>{service.name}</h3>
              <p>{service.summary}</p>
            </article>
          ))}
        </div>

        <div className="readings">
          <article>
            <h3>Notice</h3>
            <p>{universe ? universe.world.notice : "Opening…"}</p>
          </article>
          <article>
            <h3>Inspection report</h3>
            <p>
              {!universe
                ? "Opening…"
                : canSeeRecords
                  ? universe.world.report.filed
                    ? `${universe.world.report.id} is filed.`
                    : `${universe.world.report.id} is unfiled.`
                  : "Closed to this person."}
            </p>
          </article>
          <article>
            <h3>Order 1842</h3>
            <p>
              {!universe
                ? "Opening…"
                : canSeeRecords
                  ? `${universe.world.order.status} for ${universe.world.order.destination}.`
                  : "Closed to this person."}
            </p>
          </article>
          <article>
            <h3>March ledger</h3>
            <p>
              {!universe
                ? "Opening…"
                : canSeeRecords
                  ? universe.world.recordedTotal === null
                    ? "Total unrecorded."
                    : `Recorded as ${universe.world.recordedTotal}.`
                  : "Closed to this person."}
            </p>
          </article>
          <article>
            <h3>Restricted archive</h3>
            <p>
              {!universe
                ? "Opening…"
                : canSeeArchive
                  ? universe.world.archive.open
                    ? "Open."
                    : "Closed."
                  : "Closed to this person."}
            </p>
          </article>
        </div>
      </section>

      {(universe?.outcomes.length ?? 0) > 0 ? (
        <section className="history">
          <p className="eyebrow">What this universe recorded</p>
          <ol>
            {universe?.outcomes.map((item) => (
              <li key={item.id}>
                <strong>{item.personName}</strong>
                <span>{item.intention}</span>
                <em>
                  {item.changed ? "Changed" : "Unchanged"} · {item.status}
                </em>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="layers">
        {LAYERS.map(([name, detail]) => (
          <article key={name}>
            <h3>{name}</h3>
            <p>{detail}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
