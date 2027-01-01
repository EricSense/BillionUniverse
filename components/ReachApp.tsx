"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Mark } from "@/components/Mark";
import type { PersonId, ReachOutcome, UniverseView } from "@/lib/reach/types";

const CHANGES = [
  "Change the notice to say the harbor is open",
  "File the inspection report",
  "Release order 1842",
  "Record the March ledger total",
  "Open the restricted archive",
  "Retrieve the inspection report",
  "Read the notice",
  "Change the tides on Europa",
];

const LAYERS = [
  ["Reach Interface", "Take the change the person asked for."],
  ["Reach Intelligence", "Determine the work required to carry it."],
  ["Reach Discovery", "Find the capability that can make the change."],
  ["Reach Network", "Establish authorized access."],
  ["Reach Execution", "Perform the allowed work."],
  ["Reach Verification", "Report what actually changed."],
] as const;

function latest(universe: UniverseView | null): ReachOutcome | null {
  return universe?.outcomes[0] ?? null;
}

export function ReachApp() {
  const [universe, setUniverse] = useState<UniverseView | null>(null);
  const [personId, setPersonId] = useState<PersonId>("mira");
  const [intention, setIntention] = useState(CHANGES[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const person = useMemo(
    () => universe?.people.find((item) => item.id === personId) ?? null,
    [universe, personId],
  );
  const result = latest(universe);

  async function load() {
    const response = await fetch("/api/universe");
    const data = (await response.json()) as UniverseView;
    setUniverse(data);
  }

  useEffect(() => {
    load().catch(() => setError("The universe did not open."));
  }, []);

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
    void send("/api/reach", { personId, change: intention });
  }

  return (
    <div className="page">
      <header className="top">
        <div className="brand">
          <Mark />
          <div>
            <p className="eyebrow">Billion Universe</p>
            <h1>Change</h1>
          </div>
        </div>
        <p className="lede">
          Ask for a change that lives beyond your own screen, tools, or
          machines. Reach finds what can carry it, uses only what is allowed,
          and returns what actually changed.
        </p>
        <p className="tagline">Beyond your limits. Into the universe. Back with what changed.</p>
      </header>

      <main className="stage">
        <section className="ask-panel">
          <div className="people" role="group" aria-label="Who is asking for change">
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
            <label htmlFor="intention">Change</label>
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
                onClick={() => void send("/api/reset")}
              >
                Reset the universe
              </button>
            </div>
          </form>

          <div className="examples">
            {CHANGES.map((example) => (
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
                archive. This change waits for permission.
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
                  asked cannot approve their own change.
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
              Ask for a change. Reach will find the capability, use only what is
              allowed, and return what actually changed.
            </p>
          )}
        </section>
      </main>

      <section className="universe">
        <div className="universe-head">
          <div>
            <p className="eyebrow">Stage 1 · Digital Reach</p>
            <h2>A universe that can change</h2>
          </div>
          <p>
            These services stand in for websites, documents, databases, and
            remote computers. The person does not need to know which system
            holds the change.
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
              {universe
                ? universe.world.report.filed
                  ? `${universe.world.report.id} is filed.`
                  : `${universe.world.report.id} is unfiled.`
                : "Opening…"}
            </p>
          </article>
          <article>
            <h3>Order 1842</h3>
            <p>
              {universe
                ? `${universe.world.order.status} for ${universe.world.order.destination}.`
                : "Opening…"}
            </p>
          </article>
          <article>
            <h3>March ledger</h3>
            <p>
              {universe
                ? universe.world.recordedTotal === null
                  ? "Total unrecorded."
                  : `Recorded as ${universe.world.recordedTotal}.`
                : "Opening…"}
            </p>
          </article>
          <article>
            <h3>Restricted archive</h3>
            <p>{universe?.world.archive.open ? "Open." : "Closed."}</p>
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
                <em>{item.changed ? "Changed" : "Unchanged"} · {item.status}</em>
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
