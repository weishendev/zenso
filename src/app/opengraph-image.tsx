import { ImageResponse } from "next/og";

export const alt = "Zenso — Bridging real world intelligence";
export const dynamic = "force-static";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0b0716",
          color: "#f5f0ff",
          padding: "64px 76px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: "monospace",
            fontSize: 28,
            letterSpacing: 5,
            color: "#ff5cae",
          }}
        >
          ZENSO
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 88, lineHeight: 1.02, letterSpacing: -2, maxWidth: 960 }}>
            Bridging real world intelligence
          </div>
          <div style={{ fontFamily: "monospace", fontSize: 26, color: "#a398c6" }}>
            Singapore · zenso
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
