export type EssayBlock = { type: "p" | "h2"; text: string };

export const email = "hello@zenso.com";

export const essay = {
  title: "The unrecorded world",
  date: "2026-12-31",
  dateLabel: "December 31, 2026",
  byline: "Zenso",
  body: [
    {
      type: "p",
      text: "Almost everything the world knows how to do, it does without writing down. A nurse decides which of four patients is actually deteriorating. A dispatcher reroutes a truck around a road that closed an hour ago. A claims adjuster notices the one detail that makes a file honest. The work gets done, the outcome is settled, and the record it leaves — if any — is a line in a system that was never built to teach anyone anything.",
    },
    {
      type: "p",
      text: "The web gave models an enormous account of what people say about the world: their opinions, their arguments, their code, their encyclopedias. It did not capture how the world is handled. That knowledge lives in the operating records of ordinary organisations — tickets, logs, case notes, filings — and it has never been legible to the systems that could learn from it.",
    },
    {
      type: "p",
      text: "Zenso is built on a wager: the next improvement in AI will come less from more text than from this unrecorded layer of human judgment, turned into something a model can learn. Bridging real world intelligence is our name for that work.",
    },
    { type: "h2", text: "Data is exhaust, not harvest" },
    {
      type: "p",
      text: "Most of the data that matters is not collected; it is emitted. It is a by-product of work done for another reason and measured against another goal. Because it was never gathered for learning, it arrives in the shape of whoever happened to do the work that day: inconsistent names, missing fields, a note that only makes sense to the team that wrote it.",
    },
    {
      type: "p",
      text: "This is why the world’s most useful raw material is not for sale on any shelf. It exists, in enormous volume, as exhaust — valuable to a model builder, and to the organisation that produced it largely a cost of doing business. The mismatch cannot be solved from outside. Real-world data is not a crop to be scraped off the open web; it has to be sourced from the people who did the work, licensed with their permission, and priced so that they share in what it earns.",
    },
    { type: "h2", text: "The gap between happening and learning" },
    {
      type: "p",
      text: "Experience does not become intelligence by itself. An incident is not a lesson, and an archive is not a dataset. Getting from something that happened to something a model can learn from is a crossing with four gates, and most of the work of turning real-world data into AI happens between them.",
    },
    {
      type: "p",
      text: "The first is selection. In any archive of real work, most of it is routine, and routine teaches nothing. What teaches is the exception: the case where the standard procedure was not enough and someone had to decide. Those moments are rare, buried, and invisible to a crawler. Finding them is judgment, not filtering.",
    },
    {
      type: "p",
      text: "The second is provenance. Real records describe real people, and the details that make them valuable — a name, a history, what someone actually said — are the same details that make them a liability. Trust has to be built in: where the record came from, who agreed to its use, what was removed before it travelled. For physical goods provenance is a document that follows the shipment. For real-world data it is the only thing that makes the goods saleable at all.",
    },
    {
      type: "p",
      text: "The third is translation. Each organisation’s record speaks a dialect of its own — different fields, different time formats, a vocabulary invented inside one department. Making unlike records comparable, giving them a shared structure and a consistent grade, and describing honestly what is missing: that is where a dataset earns its price. A merchant’s real product has always been a standard.",
    },
    {
      type: "p",
      text: "The fourth is proof. Data is not valuable because it is real. It is valuable because something measurably changed after a model learned from it. Every dataset is an experiment, to be judged by the capability it produces rather than the volume it fills.",
    },
    { type: "h2", text: "A market for experience" },
    {
      type: "p",
      text: "Supply is everywhere and nowhere. Every hospital group, insurer, logistics firm, utility and support centre produces records of real judgment every day, and almost none of them is in the business of selling data. They are in the business of running the work. Demand is the opposite shape: a small number of labs and enterprise teams who need supply that is varied, lawful and graded.",
    },
    {
      type: "p",
      text: "That shape — many scattered holders, few serious buyers, and a conversion process most of them cannot run alone — is the oldest reason for a merchant to exist. Zenso is neither a scraper nor a labelling shop. It works with organisations that already hold the record, helps them see what it could become, takes on the consent, structuring and verification, and delivers the result to the teams building the models. The records remain the property of the people they came from; the licence is theirs; so is a share of what it earns.",
    },
    {
      type: "p",
      text: "There is something fairer in this arrangement than in the usual trade in data. The world’s knowledge was largely taken from its public side and given back in products. Here the businesses that did the work are paid for it. And what is licensed is not used up: a record can help again and again, in different hands, without its source ever running dry.",
    },
    { type: "h2", text: "What comes next" },
    {
      type: "p",
      text: "As models improve, the frontier of what they cannot do moves deeper into the unrecorded layer — into domains that were never written about, into judgment that exists only as practice. Demand will not shrink; it will become more specific. Datasets will have to be made domain by domain, judgment by judgment; supply will have to be built rather than found.",
    },
    {
      type: "p",
      text: "We are starting where the gap is widest: with the organisations that already hold the record of real work, and the teams learning from it. The ring on our front page is woven from zeros and ones, turning slowly — raw material before it has become anything, and a reminder of the standard we hold it to.",
    },
    {
      type: "p",
      text: "Zenso intends to stand between the real world and the systems learning from it, and to be the bridge through which the world’s experience reaches them. If your organisation holds records of real work and would like to know what they could be worth — or if you are building AI and need what the world never wrote down — write to us.",
    },
  ] as EssayBlock[],
  cta: { label: "Talk to us", href: `mailto:${email}` },
};
