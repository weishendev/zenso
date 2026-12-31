import Link from "next/link";
import "./site.css";

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        textAlign: "center",
        padding: 24,
      }}
    >
      <div>
        <p style={{ margin: 0 }}>404</p>
        <h1 style={{ font: "400 56px/1 Jersey, VT323, monospace", margin: "10px 0 18px" }}>
          This page is not here.
        </h1>
        <Link href="/" style={{ color: "var(--gold)" }}>
          Back to Zenso
        </Link>
      </div>
    </main>
  );
}
