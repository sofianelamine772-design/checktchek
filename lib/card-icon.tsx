/** Icône de l'application : une carte bancaire, dessinée pour ImageResponse (next/og). */
export function CardIcon({ size }: { size: number }) {
  const u = size / 100; // unité : 1 % du côté
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0c1a1c",
      }}
    >
      <div
        style={{
          width: 76 * u,
          height: 50 * u,
          borderRadius: 7 * u,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 7 * u,
          background: "linear-gradient(120deg, #c98a2b 0%, #1c7a68 50%, #0d4a52 100%)",
        }}
      >
        <div style={{ width: 16 * u, height: 12 * u, borderRadius: 2.5 * u, background: "#f3d894" }} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ width: 52 * u, height: 4.5 * u, borderRadius: 3 * u, background: "rgba(255,255,255,0.92)" }} />
          <div
            style={{ width: 28 * u, height: 3.5 * u, borderRadius: 3 * u, marginTop: 3.5 * u, background: "rgba(255,255,255,0.55)" }}
          />
        </div>
      </div>
    </div>
  );
}
