import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-gutter text-center">
      <p className="text-micro text-muted">404</p>
      <h1 className="font-serif text-title font-normal">This page is not here.</h1>
      <Link
        href="/"
        className="text-lede underline decoration-rope-soft underline-offset-4 transition-colors duration-150 hover:text-accent"
      >
        Back to Zenso
      </Link>
    </main>
  );
}
