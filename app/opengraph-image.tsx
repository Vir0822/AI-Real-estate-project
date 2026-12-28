import { ImageResponse } from "next/og"

export const alt = "AI Real Estate — Inteligencia de inversión inmobiliaria"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          backgroundColor: "#1b2b2e",
          backgroundImage:
            "radial-gradient(circle at 85% 20%, rgba(217,164,65,0.35), transparent 55%)",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              display: "flex",
              width: "14px",
              height: "14px",
              borderRadius: "999px",
              backgroundColor: "#d9a441",
            }}
          />
          <div style={{ display: "flex", fontSize: "28px", color: "rgba(255,255,255,0.75)", letterSpacing: "-0.01em" }}>
            AI Real Estate
          </div>
        </div>

        <div
          style={{
            display: "flex",
            marginTop: "36px",
            fontSize: "72px",
            fontWeight: 600,
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
            color: "#ffffff",
            maxWidth: "920px",
          }}
        >
          Invierte con datos, no con intuición
        </div>

        <div
          style={{
            display: "flex",
            marginTop: "28px",
            fontSize: "28px",
            color: "rgba(255,255,255,0.6)",
            maxWidth: "780px",
          }}
        >
          Rentabilidad, comparables de zona y un asistente de IA que explica cada número.
        </div>
      </div>
    ),
    { ...size }
  )
}
