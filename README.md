# Billion Universe

Billion Universe is a universal gateway between human intention and the capabilities of the world.

A person asks for a change that lives beyond their own screen, tools, or machines. Billion Universe determines what is needed, discovers where that capability exists, establishes authorized access, coordinates the work, and returns what actually changed.

The foundational capability is **Reach**.

> Beyond your limits. Into the universe. Back with what changed.

AI made it possible for a machine to understand and answer. Space made orbit a place a company could reach. Billion Universe makes it possible for one person to ask for a change in a wider universe and have a verified result come back.

AI powers Reach. Reach is how change comes back.

## The rule

Every Reach request has an accountable outcome. The system reports what was asked, what was found, what was allowed, what happened, and what actually changed.

## Stage 1 — Digital Reach

This build is Stage 1. A person can reach a demonstration digital universe of information, documents, a database, a remote computer, and a restricted archive.

The person does not need to know which service holds the change.

Reach runs in six layers:

1. **Reach Interface** — take the change the person asked for
2. **Reach Intelligence** — determine the work required
3. **Reach Discovery** — find the capability that can carry it
4. **Reach Network** — establish authorized access
5. **Reach Execution** — perform the allowed work
6. **Reach Verification** — confirm and report what actually changed

Mira Sol can change the digital services. Ken Adeyemi can read public information and cannot make a change. Opening the restricted archive waits for Ruth Calder. The person who asked cannot approve their own change.

Later stages extend the same gateway to organizations, machines, and a wider network of authorized resources.

## Run

```bash
npm install
npm run dev
```

```bash
npm test
npm run typecheck
npm run build
```

## Reach

`POST /api/reach`

```json
{
  "personId": "mira",
  "change": "Change the notice to say the harbor is open"
}
```

`ask` is accepted as the same field as `change`.

`personId` may be `mira`, `ken`, or `ruth`.

`GET /api/universe` returns the digital universe, the people, and the latest outcomes.

`POST /api/approve` lets Ruth Calder approve or refuse a waiting change.

`POST /api/reset` returns the demonstration universe to its starting state.
