import ContactLink from "@/components/ContactLink";
import EnsoCanvas from "@/components/EnsoCanvas";
import EnsoMark from "@/components/EnsoMark";
import ReadingProgress from "@/components/ReadingProgress";
import ScrollFade from "@/components/ScrollFade";
import SiteHeader from "@/components/SiteHeader";
import { email, essay } from "@/content/essay";
import { SITE } from "@/lib/sun";

export default function Home() {
  return (
    <>
      <ReadingProgress targetId="essay" />
      <main>
        <div className="relative flex min-h-svh flex-col justify-between overflow-x-clip py-5 text-meta sm:py-7">
          <SiteHeader />

          <ScrollFade className="absolute inset-0">
            <EnsoCanvas />
          </ScrollFade>

          <div className="hero-enter relative z-10 flex items-end justify-between gap-4 px-gutter">
            <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:flex-initial">
              <span className="flex items-center gap-[0.36em] font-serif text-[clamp(1.625rem,1.35rem+0.9vw,2.125rem)] leading-[0.9] tracking-[-0.012em]">
                <EnsoMark className="size-[1.02em] shrink-0" />
                Zenso
              </span>
              <p className="max-w-[32ch] text-meta tracking-[0.01em] text-muted sm:max-w-none">
                Quiet tools for people who think for a living.
              </p>
            </div>
            <nav aria-label="Contact" className="-mb-3 flex items-center text-lede">
              <ContactLink email={email} />
            </nav>
          </div>
        </div>

        <article
          id="essay"
          className="prose-essay mx-auto max-w-prose scroll-mt-0 px-gutter pt-24 pb-24 font-reading text-prose font-normal outline-none md:pt-36"
        >
          <h1 className="mb-5 font-serif text-title font-normal text-balance">{essay.title}</h1>
          <p className="mb-14 text-byline text-muted italic">
            <time dateTime={essay.date}>{essay.dateLabel}</time> · {essay.byline}
          </p>
          {essay.body.map((block, i) =>
            block.type === "h2" ? (
              <h2 key={i}>{block.text}</h2>
            ) : (
              <p key={i}>{block.text}</p>
            ),
          )}
          <div className="mt-13">
            <a className="roles-toggle font-serif text-heading no-underline" href={essay.cta.href}>
              {essay.cta.label} <span aria-hidden="true">→</span>
            </a>
          </div>
        </article>
      </main>

      <footer className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-gutter py-7 text-micro text-muted">
        <div className="flex flex-col gap-0.5">
          <span>Singapore</span>
          <span>{SITE.coords}</span>
        </div>
        <EnsoMark className="h-6 w-6" />
        <div className="flex flex-col items-end gap-0.5 text-right">
          <a
            href={`mailto:${email}`}
            className="transition-colors duration-150 hover:text-accent motion-reduce:transition-none"
          >
            {email}
          </a>
          <span>© 2026 Zenso</span>
        </div>
      </footer>
    </>
  );
}
