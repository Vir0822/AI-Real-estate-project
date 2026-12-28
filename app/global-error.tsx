"use client"

// Last-resort boundary for errors in the root layout itself (navbar, providers), where app/error.tsx
// can't render. It replaces the whole document, so it can't rely on the layout's fonts or styles.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es-MX">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
          padding: 24,
          textAlign: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#f1f1ec",
          color: "#1b2b2e",
        }}
      >
        <h1 style={{ fontSize: 28, margin: 0 }}>Algo salió mal</h1>
        <p style={{ margin: 0, color: "#6b7280" }}>Ocurrió un error inesperado. Inténtalo de nuevo.</p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            border: 0,
            borderRadius: 999,
            padding: "10px 20px",
            background: "#1b2b2e",
            color: "#fff",
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          Reintentar
        </button>
      </body>
    </html>
  )
}
