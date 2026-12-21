import { Header } from "@/components/Header";
import { DEVICES } from "@/lib/tap/catalog";
import { TAP_VERSION } from "@/lib/tap/types";

const ENVELOPE = `{
  "tap": "0.1.0",
  "action": "object.relocate",
  "target": "atlas-arm-1",
  "parameters": { "objectId": "T-17", "destination": "inspection" },
  "constraints": { "maxSpeed": 0.4 },
  "postcondition": {
    "object.id": "T-17",
    "object.zone": "inspection",
    "object.held": "false"
  }
}`;

export default function ProtocolPage() {
  return (
    <>
      <Header active="protocol" />
      <main className="shell document">
        <p className="kicker">Touch Actuation Protocol · draft {TAP_VERSION}</p>
        <h1>A common action contract for models and machines.</h1>
        <p className="lede-copy">
          TAP is the proposed open protocol inside TouchAI. It describes an
          action, the identity that requested it, the permission decision, the
          execution state, and the evidence used to verify the outcome. Models
          and machines keep their own interfaces. The application speaks TAP.
        </p>

        <h2>What the gateway does</h2>
        <ol className="steps">
          <li>A model proposes a TAP action. The proposal is not authority.</li>
          <li>The gateway checks actor identity, device identity, declared capability, scope, parameters, and constraints.</li>
          <li>High-impact actions wait for an operator. A denial or rejection issues no vendor command.</li>
          <li>An adapter translates the authorized action into the selected machine’s dialect.</li>
          <li>The device controller remains responsible for its own motion and safety checks.</li>
          <li>Verification reads sensors and telemetry. A controller acknowledgement is not proof that the postcondition is true.</li>
        </ol>

        <h2>Lifecycle</h2>
        <p>
          An action moves through proposed, authorized, queued, and executing,
          then ends as succeeded, failed, aborted, or unknown. Missing telemetry
          ends as unknown. TAP does not convert a gap in evidence into success
          or failure.
        </p>

        <h2>Example proposal</h2>
        <pre className="spec">{ENVELOPE}</pre>
        <p>
          The same proposal can be sent to either demonstration device. Atlas
          Arm receives <code>atlas.arm.v2</code> commands. Meridian Gantry
          receives <code>meridian.rpc.v1</code> commands.
        </p>

        <h2>Registered demonstration devices</h2>
        <ul className="device-list">
          {Object.values(DEVICES).map((device) => (
            <li key={device.id}>
              <strong>{device.name}</strong>
              <span>
                {device.manufacturer} · {device.cell} · {device.dialect}
              </span>
              <span>{device.capabilities.map((item) => item.name).join(", ")}</span>
            </li>
          ))}
        </ul>

        <h2>HTTP surface</h2>
        <p>
          <code>GET /api/tap/discover</code> lists the demonstration models,
          actors, devices, and declared capabilities.
        </p>
        <p>
          <code>POST /api/tap/run</code> runs one action through the same
          gateway used by the console. Send <code>modelId</code>,{" "}
          <code>deviceId</code>, <code>actorId</code>, and <code>intent</code>.
          Restricted-bay moves also need <code>approval</code> set to{" "}
          <code>approve</code> or <code>reject</code>. Session stepping is
          documented on the Developers page.
        </p>

        <h2>Safety boundary</h2>
        <p>
          TAP is a request and verification layer. It does not replace an
          emergency stop, a safety PLC, a hardware interlock, or a certified
          protective function. This draft is a demonstration specification for
          simulated cells. It is not a production safety certification.
        </p>

        <h2>Neutrality</h2>
        <p>
          The protocol is meant to be implementable by more than one party.
          TouchAI’s commercial work is the gateway, policy, adapters, and
          operations around that contract. This repository contains a reference
          gateway and two simulated dialects so the contract can be exercised
          without a particular model vendor or machine manufacturer.
        </p>
      </main>
    </>
  );
}
