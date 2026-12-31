export type EssayBlock = { type: "p" | "h2"; text: string };

export const email = "hello@zenso.com";

export const essay = {
  title: "Real-world data and the future of intelligence",
  date: "2026-12-31",
  dateLabel: "December 31, 2026",
  byline: "Zenso",
  body: [
    {
      type: "p",
      text: "Every model begins as a reflection of what it has been shown. For a decade most of that material came from the open web — pages scraped at scale, captions attached to images, code left in public repositories. That supply has been largely harvested, and the frontier has moved to something that was never written down: the ordinary work of people talking to one another.",
    },
    {
      type: "p",
      text: "The most valuable of it is unglamorous. A support call in Tagalog, a sales conversation in which two people interrupt each other for forty minutes and still agree on a price, a dispatch line with a bad handset and a noisy warehouse behind it. This is what real-world intelligence looks like before anyone turns it into a dataset: specific, messy, and held by the businesses that produced it.",
    },
    {
      type: "p",
      text: "We believe the next generation of models will be built on this material, and that the people who own it should share in what it is worth. Zenso exists to connect the two sides — the organisations that sit on real human conversation, and the teams that need it. That is what we mean by bridging real-world intelligence.",
    },
    { type: "h2", text: "Why real-world data matters" },
    {
      type: "p",
      text: "Synthetic speech is fluent, cheap and everywhere. It is also too clean. It arrives without hesitation, without a change of dialect mid-sentence, without the hiss of a call-centre headset — the texture of a life actually being lived. A model trained mostly on clean and generated audio learns a tidier world than the one it will be deployed in, and then meets a caller who switches language halfway through a sentence and fails in a way no benchmark saw coming.",
    },
    {
      type: "p",
      text: "Real conversations carry what synthetic data cannot manufacture: accents and dialects, code-switching, false starts, repairs, slang, and the jargon of particular trades. It is the difference between reading a phrasebook and living somewhere. For speech systems, one hour of verified, consented, carefully annotated conversation in a language the model handles poorly can be worth more than a thousand hours of scraped noise. Scarcity, not volume, sets the price.",
    },
    { type: "h2", text: "Turning conversations into training data" },
    {
      type: "p",
      text: "A recording is raw material; a training set is a finished good. The distance between the two is most of the work, and it is easy to underestimate.",
    },
    {
      type: "p",
      text: "The first problem is selection. Most hours in any archive are hold music, dead air, voicemail, and repetitions of the same scripted opening. Hidden inside them are the moments worth learning from — the caller who explains a problem in an unexpected way, the agent who recovers a conversation after it has gone wrong. Finding those moments is a research task before it is an annotation task.",
    },
    {
      type: "p",
      text: "The second is permission. Real conversations contain names, numbers, addresses and details people never intended to hand over to a model company. Every file has to trace back to the person and the agreement that allowed it to be used, with consent documented and personal details removed before the data travels. Provenance is not paperwork around the product; for real-world data it is the product.",
    },
    {
      type: "p",
      text: "The third is structure. Audio needs to be transcribed, the speakers separated, the language identified, the quality filtered, the timestamps aligned — and each of these decisions shapes what a model can learn from the result. We evaluate our datasets with the teams that use them: which data improves a model on a new task, and which merely adds volume. Volume is easy to buy. Consistency is what we sell.",
    },
    { type: "h2", text: "Building a market for real-world data" },
    {
      type: "p",
      text: "The supply of this data is fragmented. A business-process outsourcer with ten thousand seats records millions of conversations a year and thinks of the archive as exhaust. A utility’s customer line, an insurer’s claims desk, a regional bank’s collections team — each holds a few thousand hours no one else has. Almost none of them is in the business of selling data. They are in the business of answering phones.",
    },
    {
      type: "p",
      text: "Demand sits on the other side: a small number of labs and speech teams who need variety and clean rights, not another single-country, single-domain pool. Many scattered holders and few serious buyers is the oldest reason for a merchant to exist. We think of the work as closer to that of a commodity merchant than a software vendor — source widely, grade honestly, deliver consistently. Zenso does not ask suppliers to part with their data outright. It licenses the recordings on terms that protect the people in them, and pays the organisation that holds them a share of what the data earns.",
    },
    {
      type: "p",
      text: "There is a commercial opportunity alongside the technical one. For a company that already has the recordings, this is revenue from something it has already paid for. For a lab, it is a verified supply without building dozens of supplier relationships itself. Data, handled well, is one of the few assets that can be sold without being used up.",
    },
    { type: "h2", text: "The future of data" },
    {
      type: "p",
      text: "The frontier keeps moving. As models handle English support calls well, demand moves to Tagalog and Indonesian, to mixed-language speech, to collections, dispatch and insurance claims. Every deployment that reaches a new kind of work produces a new kind of conversation that nobody has a dataset for yet. Supply has to move with it.",
    },
    {
      type: "p",
      text: "We are starting where the need is clearest: real conversational speech, sourced from the businesses that own it, structured into datasets that measurably improve models. The ring on our front page is woven from zeros and ones, turning slowly — a small reminder of the material we work in, and the standard we hold it to.",
    },
    {
      type: "p",
      text: "Zenso intends to become the bridge between real-world conversation and the systems learning to understand it. If your organisation sits on real conversations and would like to know what they are worth — or if you are building speech models and need data the synthetic world cannot supply — write to us.",
    },
  ] as EssayBlock[],
  cta: { label: "Talk to us", href: `mailto:${email}` },
};
