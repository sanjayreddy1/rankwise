import { SignOutButton } from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

export default function SignOutPage() {
  return (
    <main
      className="full-width"
      style={{
        display: "flex",
        minHeight: "100vh",
        justifyContent: "center",
        alignItems: "center",
        padding: 32,
      }}
    >
      <div
        className="card"
        style={{
          width: "100%",
          maxWidth: 380,
          padding: 32,
          textAlign: "center",
        }}
      >
        <h2>Sign out</h2>
        <p className="muted" style={{ marginBottom: 24 }}>
          You can sign back in anytime.
        </p>
        <SignOutButton />
      </div>
    </main>
  );
}
