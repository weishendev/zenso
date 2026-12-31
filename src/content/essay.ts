export type EssayBlock = { type: "p" | "h2"; text: string };

export const email = "hello@zenso.com";

export const essay = {
  title: "The quiet layer",
  date: "2026-12-31",
  dateLabel: "December 31, 2026",
  byline: "Zenso",
  body: [
    {
      type: "p",
      text: "Every tool shapes what its user notices. A loud tool keeps pulling attention back to itself — a badge, a red dot, a number that is never zero. A quiet tool returns attention to the work. We started Zenso because most software has chosen the first path by default, and because the second is much harder to design than it looks.",
    },
    {
      type: "p",
      text: "This note sets out what we think a tool owes the person using it, why we treat that as an engineering problem as much as a visual one, and what we intend to build.",
    },
    { type: "h2", text: "Noise has a cost" },
    {
      type: "p",
      text: "We usually account for software in time saved: clicks removed, steps collapsed, a task finished a little faster than before. There is a second ledger that rarely gets counted — the attention spent deciding what deserves attention. Every notification is a small claim on the future. Answer it and you have been interrupted; ignore it and you carry it a little longer.",
    },
    {
      type: "p",
      text: "Individually these costs are trivial. Together they set the temperature of a working day. The feeling people describe as being busy is often just a large number of small obligations, none of them quite finished, all of them still open.",
    },
    {
      type: "p",
      text: "Software that respects attention is not merely minimal. It is decisive about what it chooses to say, and when.",
    },
    { type: "h2", text: "What a tool owes you" },
    {
      type: "p",
      text: "A tool should be legible. At any moment you should be able to say what it is doing and why, without opening a settings panel to find out.",
    },
    {
      type: "p",
      text: "A tool should be interruptible. Nothing it starts should be too expensive to stop. Work that cannot be paused is not a feature; it is a hostage situation with a progress bar.",
    },
    {
      type: "p",
      text: "A tool should remember less than you do, and only what you asked it to keep. Storage is cheap, but the sense that something is being kept is not free.",
    },
    {
      type: "p",
      text: "And a tool should be quiet when it has nothing to say. Silence is not an absence of design. It is the default state, and most products treat it as a bug to be fixed with another announcement.",
    },
    { type: "h2", text: "Rings, not dashboards" },
    {
      type: "p",
      text: "A dashboard tells you how much there is. A ring tells you where you are. One is a report about the world; the other is a position you can act from. We are interested in instruments you glance at rather than read — a clock, a compass, a knot that turns.",
    },
    {
      type: "p",
      text: "The drawing on our front page is a single brush ring, drawn as a bundle of silk threads, one character at a time, from a formula and a handful of parameters. It does not represent data and it is not trying to. It is there as a reminder of the standard: something made carefully, that holds still until you move it.",
    },
    {
      type: "p",
      text: "The same test applies to the rest of an interface. If a chart is not going to change a decision, it is decoration. If a number is not going to be read, it is noise with a typeface.",
    },
    { type: "h2", text: "A test we use" },
    {
      type: "p",
      text: "Before a feature ships we ask three questions. Does it ask for attention, or does it wait for it? Can it be ignored without consequence? And if it disappeared tomorrow, could anyone name what was lost?",
    },
    {
      type: "p",
      text: "A surprising number of things pass the first two and fail the third. They are the ones that make a product feel busy without making it more useful — and they are the ones we spend most of our time removing.",
    },
    { type: "h2", text: "What we are building" },
    {
      type: "p",
      text: "Zenso is a small studio making software for sustained thought: a place for notes that does not demand to be organized, a reader that does not recommend, an interface that does not greet you by name. The common thread is not a feature but a posture — the tool steps back until it is asked.",
    },
    {
      type: "p",
      text: "That posture is expensive to implement. Being quiet on the surface usually means doing much more work underneath: deciding in advance what can be inferred, what can be deferred, and what should never be shown at all. Most teams skip that work because noise is cheap to add and easy to measure. We think the opposite bet is now the interesting one.",
    },
    {
      type: "p",
      text: "We are starting with one product and a small group of people who read, write and think for a living. If you would like to try it early, or would like to help build it, write to us.",
    },
    {
      type: "p",
      text: "We will keep this page short and this note honest. The rest, as ever, is the work.",
    },
  ] as EssayBlock[],
  cta: { label: "Talk to us", href: `mailto:${email}` },
};
