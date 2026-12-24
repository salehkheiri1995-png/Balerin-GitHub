export default function AdminLoading() {
  return (
    <main className="admin console" aria-busy="true">
      <div
        style={{
          maxWidth: 1200,
          margin: "40px auto",
          padding: "0 20px",
          display: "grid",
          gap: 16,
        }}
      >
        <div
          style={{
            height: 44,
            width: 240,
            borderRadius: 12,
            background: "#e2e8f0",
          }}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: 12,
          }}
        >
          {[0, 1, 2, 3].map((n) => (
            <div
              key={n}
              style={{
                height: 86,
                borderRadius: 15,
                background: "#f1f5f9",
                border: "1px solid #e2e8f0",
              }}
            />
          ))}
        </div>
        <div
          style={{
            height: 320,
            borderRadius: 16,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
          }}
        />
      </div>
    </main>
  );
}
