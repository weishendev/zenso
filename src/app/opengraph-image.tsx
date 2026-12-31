import { ImageResponse } from "next/og";

export const alt = "Zenso — quiet tools for people who think for a living";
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
          background: "#faf9f5",
          color: "#14161a",
          padding: "64px 76px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontSize: 26,
            letterSpacing: 3,
            color: "#224e8d",
          }}
        >
          ZENSO
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 88, lineHeight: 1.02, letterSpacing: -2, maxWidth: 940 }}>
            Quiet tools for people who think for a living.
          </div>
          <div style={{ fontSize: 26, color: "#63666d" }}>Singapore · zenso</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
