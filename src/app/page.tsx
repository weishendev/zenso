import ContactLink from "@/components/ContactLink";
import ReadingProgress from "@/components/ReadingProgress";
import InfinityCanvas from "@/components/InfinityCanvas";
import RopeMark from "@/components/RopeMark";
import ScrollFade from "@/components/ScrollFade";
import SiteHeader from "@/components/SiteHeader";
import { email, essay } from "@/content/essay";
import { SITE } from "@/lib/sun";

export default function Home() {
  return (
    <>
      <ReadingProgress targetId="essay" />
      <main>
        <div className="flex min-h-svh flex-col justify-between overflow-x-clip py-5 text-meta sm:py-7">
          <SiteHeader />

          <ScrollFade className="flex grow items-center justify-center py-6">
            <InfinityCanvas className="aspect-[2/1] w-full max-w-[clamp(22rem,62vw,60rem)] cursor-grab touch-pan-y select-none active:cursor-grabbing" />
          </ScrollFade>

          <div className="hero-enter flex items-end justify-between gap-4 px-gutter text-lede">
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-initial">
              <span className="flex items-center gap-2 font-serif text-[1.05em] leading-none">
                <RopeMark className="h-4 w-4 text-rope" />
                Zenso
              </span>
              <p className="max-w-[30ch] text-muted sm:max-w-none">
                Quiet tools for people who think for a living.
              </p>
            </div>
            <nav aria-label="Contact" className="-mb-3 flex items-center">
              <ContactLink email={email} />
            </nav>
          </div>
        </div>

        <article
          id="essay"
          className="prose-essay mx-auto max-w-prose scroll-mt-0 px-gutter pt-24 pb-24 font-sans text-prose font-normal outline-none md:pt-36"
        >
          <h1 className="mb-5 font-serif text-title font-normal text-balance">{essay.title}</h1>
          <p className="mb-14 text-byline text-muted">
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
        <RopeMark className="h-5 w-5 text-rope" />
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
