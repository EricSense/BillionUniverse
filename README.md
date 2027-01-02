# Billion Universe

Billion Universe is the access layer between a person and the capabilities of the world.

A person asks for something that lives beyond their own screen, tools, or machines. Billion Universe finds the capability, uses only what is allowed, performs the work, and returns what actually happened.

The foundational capability is **Reach**.

> Beyond your limits. Into the universe. Back with results.

The screen phone made the device itself the interface. Billion Universe makes intention the interface. Computing, search, and electric vehicles became layers other work could run on. Billion Universe is that kind of layer for reach: one ask, authorized access, and a verified result.

AI powers Reach. Reach is the product.

Live site: [https://www.billionuniverse.com](https://www.billionuniverse.com)

## The problem

A person can want a result that lives beyond their own screen, tools, or machines. Today they have to know which site, document, computer, company, or machine holds it, how to get in, and whether the result can be trusted.

## The solution

Billion Universe takes the ask, finds the capability, uses only what is allowed, and returns what actually happened. Reach is that capability.

## The rule

Every Reach request has an accountable outcome. The system reports what was asked, what was found, what was allowed, what happened, and whether the universe changed.

## Stage 1 — Digital Reach

This build is Stage 1. A person can reach a first connected universe of information, documents, records, compute, and a restricted archive. Reach can also retrieve a real Wikipedia summary and look up a real public GitHub repository.

The person does not need to know which system holds the result.

Reach runs in six layers:

1. **Reach Interface** — take what the person asked for
2. **Reach Intelligence** — determine the work required
3. **Reach Discovery** — find the capability that can carry it
4. **Reach Network** — open only the access that is allowed
5. **Reach Execution** — perform the work in the system that holds it
6. **Reach Verification** — return what actually happened

A customer arrives as You and can try public Reach, including real public knowledge and public code. Mira Sol can use the digital capabilities. Ken Adeyemi can read public information and cannot use a restricted capability. Opening the restricted archive waits for Ruth Calder. The person who asked cannot approve their own reach.

Later stages extend the same layer to organizations, machines, and a wider network of authorized resources.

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
  "ask": "Retrieve the Wikipedia summary of the iPhone"
}
```

`change` is accepted as the same field as `ask`.

`personId` may be `you`, `mira`, `ken`, or `ruth`. A customer tries Reach as `you`.

`GET /api/universe` returns the connected universe, the people, and the latest outcomes.

`GET /api/capabilities` returns the capability registry for this layer.

`POST /api/approve` lets Ruth Calder approve or refuse a waiting reach.

`POST /api/reset` returns the demonstration universe to its starting state.
