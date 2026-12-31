import { ImageResponse } from "next/og";

const RINGS = '<circle cx="15" cy="17" r="1.6" fill="#fff" stroke="none"/><path d="M19.9 14.2a5.7 5.7 0 1 1-3-2.6"/><path d="M24.4 11.8a10.6 10.6 0 1 1-6.2-5"/><path d="M23.5 4.6a14 14 0 0 1 4 3.9"/>';

/** Draws the logo as a PNG at build time, so no image files have to be kept in the project. */
export function appIcon(size: number, { fill = 0.7, round = false, clear = false }: { fill?: number; round?: boolean; clear?: boolean } = {}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round">${RINGS}</svg>`;
  const inner = Math.round(size * fill);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: clear ? "transparent" : "#0a7552", borderRadius: round ? size * 0.22 : 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" width={inner} height={inner} src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} />
      </div>
    ),
    { width: size, height: size },
  );
}
