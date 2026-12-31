import Link from "next/link";
import "./site.css";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-gutter text-center">
      <p className="text-micro text-muted">404</p>
      <h1 className="font-serif text-title font-normal">This page is not here.</h1>
      <Link href="/" className="text-lede underline decoration-1 underline-offset-4">
        Back to Zenso
      </Link>
    </main>
  );
}
