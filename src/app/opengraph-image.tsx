import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

export const alt = "GrowthOS: your goals, routines, food and fitness in one private place";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const ring = (r: number, opacity: number) => (
    <div key={r} style={{ position: "absolute", left: 980 - r, top: 315 - r, width: r * 2, height: r * 2, borderRadius: r, border: "9px solid #54d6a2", opacity }} />
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#0e1214", color: "#e8edef" }}>
        {[40, 85, 130, 175, 220, 265, 310].map((r, i) => ring(r, 1 - i * 0.12))}
        <div style={{ fontSize: 84, fontWeight: 700 }}>{SITE.name}</div>
        <div style={{ fontSize: 40, marginTop: 20, maxWidth: 560, color: "#9ca8af" }}>Goals, routines, food and fitness in one private place</div>
      </div>
    ),
    size,
  );
}
