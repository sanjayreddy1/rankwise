import Link from "next/link";

export function Footer() {
  return (
    <footer
      style={{
        borderTop: "1px solid var(--border-color)",
        background: "var(--surface)",
        padding: "40px 24px 32px",
        marginTop: "auto",
      }}
    >
      <div
        className="max-content"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 20,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontWeight: 800, fontSize: 16 }}>
              Rank<span style={{ color: "var(--volt)" }}>Wise</span> AI
            </span>
            <span className="badge badge-volt">System Operational</span>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            Next-gen technical & behavioral interview platform powered by Gemini AI & Whisper.
          </p>
        </div>

        <div style={{ display: "flex", gap: 24, fontSize: 13 }}>
          <Link href="/setup" className="muted" style={{ textDecoration: "none" }}>
            Mock Sessions
          </Link>
          <Link href="/practice" className="muted" style={{ textDecoration: "none" }}>
            Custom Practice
          </Link>
          <Link href="/dashboard" className="muted" style={{ textDecoration: "none" }}>
            Analytics
          </Link>
          <Link href="/admin" className="muted" style={{ textDecoration: "none" }}>
            Recruiter Portal
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
