import { clsx } from "clsx";
import { create } from "qrcode";

/** Empty modules around the code: scanners need a light frame. */
const QUIET_ZONE = 2;

/** The dark modules as one SVG path, a 1×1 square per module. */
function modulesPath(text: string): { size: number; d: string } {
  const { modules } = create(text, { errorCorrectionLevel: "M" });
  let d = "";
  for (let y = 0; y < modules.size; y++)
    for (let x = 0; x < modules.size; x++) if (modules.get(x, y)) d += `M${x} ${y}h1v1h-1z`;
  return { size: modules.size, d };
}

/**
 * A QR code drawn at build time (a Server Component), so the QR library never reaches the browser. Always black on
 * white, also in the dark theme. The size and the corners come from `className`.
 */
export function QrCode({ text, label, className }: { text: string; label: string; className: string }) {
  const { size, d } = modulesPath(text);
  const box = size + 2 * QUIET_ZONE;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${box} ${box}`}
      shapeRendering="crispEdges"
      className={clsx("block bg-white fill-black", className)}
    >
      <path d={d} />
    </svg>
  );
}
