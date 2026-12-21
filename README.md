# TouchAI

TouchAI is the flagship demonstration in this repository for Billion Universe: neutral infrastructure for models, agents, software, and machines.

The working product here is a TAP Gateway sandbox. An operator states an intent. A reference model proposes a Touch Actuation Protocol (TAP) action. The gateway checks identity and permission, translates the authorized action into a machine dialect, and verifies the outcome from sensor readings.

## What the sandbox proves

- Two reference models, Helix and Northstar, can propose the same TAP action.
- Two simulated machines, Atlas Arm and Meridian Gantry, accept that action through different command dialects.
- A visitor identity is denied before any vendor command is issued.
- A restricted-bay move waits for operator approval.
- Verification can fail, abort, or remain unknown even when a controller reported progress.
- Switching the model or the device does not require rewriting the application request.

The models, organizations, and cells are demonstration fixtures. This is not a production robot controller, and it is not a safety certification.

## Run

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js. The gateway console is the home page. The protocol draft is at `/protocol`.

```bash
npm test
npm run build
```

## HTTP

`GET /api/tap/discover` lists demonstration models, actors, devices, and capabilities.

`POST /api/tap/run` runs one action:

```json
{
  "modelId": "helix",
  "deviceId": "atlas-arm-1",
  "actorId": "agent.warehouse",
  "intent": "Move tote T-17 from staging to inspection"
}
```

`modelId` may be `helix` or `northstar`. `deviceId` may be `atlas-arm-1` or `meridian-gantry-1`. `actorId` may be `agent.warehouse` or `agent.visitor`.

## Safety boundary

TAP asks a device controller to act. It does not replace an emergency stop, a safety PLC, a hardware interlock, or a certified protective function.

## Specification

The draft contract is in `spec/tap-v0.1.md`.
