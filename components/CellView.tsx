import { DEVICES, ZONES, zoneCenter } from "@/lib/tap/catalog";
import type { CellWorld, DeviceId, ZoneId } from "@/lib/tap/types";

export function CellView({
  world,
  deviceId,
  destination,
  sensorZone,
}: {
  world: CellWorld;
  deviceId: DeviceId;
  destination?: ZoneId;
  sensorZone?: ZoneId | null;
}) {
  const device = DEVICES[deviceId];
  const sensorsDisagree = Boolean(sensorZone && sensorZone !== world.objectZone);
  const tote = sensorsDisagree && sensorZone ? zoneCenter(sensorZone) : world.object;
  const base = { x: 320, y: 312 };
  const effector = world.effector;
  const elbow = {
    x: (base.x + effector.x) / 2 + (device.kind === "arm" ? 36 : 0),
    y: (base.y + effector.y) / 2 - 18,
  };

  return (
    <svg className="cell" viewBox="0 0 640 400" role="img" aria-label={`${device.name} cell`}>
      <rect width="640" height="400" fill="#f7f9fb" />
      <g stroke="#e1e6ec" strokeWidth="1">
        {Array.from({ length: 7 }, (_, index) => (
          <line key={`v${index}`} x1={40 + index * 90} y1="16" x2={40 + index * 90} y2="384" />
        ))}
        {Array.from({ length: 4 }, (_, index) => (
          <line key={`h${index}`} x1="16" y1={40 + index * 90} x2="624" y2={40 + index * 90} />
        ))}
      </g>

      {(Object.keys(ZONES) as ZoneId[]).map((zone) => {
        const box = ZONES[zone];
        const active = destination === zone;
        const restricted = zone === "restricted";
        return (
          <g key={zone}>
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              rx="8"
              fill={restricted ? "#fff7ed" : active ? "#e8f3fc" : "#ffffff"}
              stroke={restricted ? "#c2410c" : active ? "#1d6fbf" : "#c5ced8"}
              strokeWidth={active ? 2 : 1}
              strokeDasharray={restricted ? "4 3" : undefined}
            />
            <text x={box.x + 12} y={box.y + 20} className="zone-label">
              {box.label}
            </text>
          </g>
        );
      })}

      {device.kind === "gantry" ? (
        <g>
          <line x1="24" y1="150" x2="616" y2="150" stroke="#8ea0b3" strokeWidth="3" />
          <line x1="24" y1="318" x2="616" y2="318" stroke="#8ea0b3" strokeWidth="3" />
          <line
            x1={effector.x}
            y1="150"
            x2={effector.x}
            y2={effector.y}
            stroke="#1d4f86"
            strokeWidth="3"
          />
          <rect
            x={effector.x - 16}
            y="138"
            width="32"
            height="18"
            rx="3"
            fill="#163f86"
          />
          <circle cx={effector.x} cy={effector.y} r="8" fill={world.gripper === "vacuum" ? "#1d6fbf" : "#ffffff"} stroke="#163f86" strokeWidth="2" />
        </g>
      ) : (
        <g>
          <circle cx={base.x} cy={base.y} r="14" fill="#163f86" />
          <line x1={base.x} y1={base.y} x2={elbow.x} y2={elbow.y} stroke="#1d4f86" strokeWidth="6" strokeLinecap="round" />
          <line x1={elbow.x} y1={elbow.y} x2={effector.x} y2={effector.y} stroke="#1d74c9" strokeWidth="5" strokeLinecap="round" />
          <circle cx={elbow.x} cy={elbow.y} r="5" fill="#49c0f5" />
          <circle cx={effector.x} cy={effector.y} r="7" fill={world.gripper === "closed" ? "#1d6fbf" : "#ffffff"} stroke="#163f86" strokeWidth="2" />
        </g>
      )}

      {sensorsDisagree ? (
        <g transform={`translate(${world.object.x} ${world.object.y})`}>
          <rect x="-27" y="-16" width="54" height="32" rx="4" fill="none" stroke="#9a6700" strokeWidth="1.5" strokeDasharray="4 3" />
          <text textAnchor="middle" y="5" className="claim-label">
            claim
          </text>
        </g>
      ) : null}
      <g transform={`translate(${tote.x} ${tote.y})`}>
        <rect x="-27" y="-16" width="54" height="32" rx="4" fill="#d7ebf8" stroke="#1d6fbf" strokeWidth="1.5" />
        <text textAnchor="middle" y="5" className="tote-label">
          {world.objectId}
        </text>
      </g>

      <text x="24" y="28" className="cell-title">
        {device.cell} · {device.name}
      </text>
      <text x="616" y="28" textAnchor="end" className="cell-meta">
        {device.dialect}
      </text>
      {world.estop ? (
        <g>
          <rect x="210" y="168" width="220" height="36" rx="6" fill="#b42318" />
          <text x="320" y="191" textAnchor="middle" className="estop-label">
            Emergency stop
          </text>
        </g>
      ) : null}
    </svg>
  );
}
