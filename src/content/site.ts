/**
 * Single source of truth for site content.
 * Posts live in src/content/posts/*.md (see posts.ts). Everything else is here.
 */

export const site = {
  // TODO(Hakob): full name, email, domain and profile links.
  name: "Hakob",
  url: "",
  role: "AI engineer, finance automation",
  headline: "AI automation for the money side of a business.",
  tagline:
    "I build the systems that read bank statements, match invoices, watch markets and sort the news, so people only handle the decisions.",
  email: "hello@example.com",
  location: "Yerevan, Armenia",
  socials: [
    { label: "GitHub", href: "https://github.com" },
    { label: "LinkedIn", href: "https://linkedin.com" },
    { label: "Substack", href: "https://substack.com" },
    { label: "Medium", href: "https://medium.com" },
  ],
};

export const about = {
  short:
    "Data scientist with a finance and accounting background. I build machine learning and automation for finance work, and I write guides to what I build.",
  long: [
    "I came to AI from finance and accounting, so I start where the money is counted: a statement, a ledger, an invoice, a price feed. Most of the work is getting the numbers to tie. The model is the smaller part.",
    "I work independently, on freelance projects and longer engagements, and I am open to the right full-time role. Everything I learn on a build goes into a guide on the blog, with the code.",
  ],
  principles: [
    {
      title: "Rules carry the load",
      body: "Exact matches, lookups and checks run first. They are cheap, fast and give the same answer every time.",
    },
    {
      title: "The model takes the messy tail",
      body: "A language model handles what rules cannot, from a fixed list of answers, with a confidence on each.",
    },
    {
      title: "A person moves the money",
      body: "Nothing posts to a ledger or places an order on its own. The model proposes, a person decides.",
    },
    {
      title: "Every answer shows its evidence",
      body: "Each output carries what it was based on, and every decision is logged. That log is the audit trail and the test set.",
    },
  ],
};

/**
 * Products by other people that my builds use. A post lists them in
 * `credits` and the post ends with a credit box.
 */
export type Credit = {
  id: string;
  name: string;
  href: string;
  what: string;
  by: string;
  byHref: string;
  note: string;
};

export const credits: Record<string, Credit> = {
  hedgicore: {
    id: "hedgicore",
    name: "Hedgicore",
    href: "https://hedgicore.com",
    what: "Finds and tests spreads between related crypto assets, starting with perpetual futures.",
    by: "Robert Yenokyan",
    byHref: "https://robertyenokyan.io",
    note: "I have early developer access to the Hedgicore API.",
  },
};

export const creditList = (ids: string[] = []): Credit[] =>
  ids.flatMap((id) => (credits[id] ? [credits[id]] : []));

/** The people I work with, what they usually live with, and what I build for them. */
export type Client = {
  id: string;
  who: string;
  examples: string;
  signs: string[];
  build: string[];
  guides: string[];
};

export const clients: Client[] = [
  {
    id: "finance-teams",
    who: "Finance teams and accounting firms",
    examples: "Finance teams at growing companies, outsourced accountants, bookkeepers",
    signs: [
      "The first days of every close go to matching payments to invoices",
      "Invoices and statements arrive by email in a dozen formats",
      "Reports are rebuilt by hand from the same exports each month",
    ],
    build: [
      "Invoice and statement intake into one clean format",
      "Payment matching with a review queue and the evidence on screen",
      "Monthly management reports drafted from the ledger",
      "An audit log of every proposal and every human decision",
    ],
    guides: ["invoice-matching-model-proposes"],
  },
  {
    id: "traders",
    who: "Traders, desks and trading groups",
    examples: "Independent traders, small desks, Telegram and Discord communities",
    signs: [
      "Ten tabs open every morning to check the same numbers",
      "Alerts arrive in one app and the news in another",
      "No record of why a trade was taken",
    ],
    build: [
      "A morning market digest in Telegram or Discord",
      "Alert bots on your own rules, including on the Hedgicore API",
      "News lined up next to price moves on one timeline",
      "A trade journal that writes its first draft for you",
    ],
    guides: ["telegram-market-digest-bot", "hedgicore-alerts-telegram-journal"],
  },
  {
    id: "investors",
    who: "Investors and research teams",
    examples: "Family offices, analysts, research desks, newsletter writers",
    signs: [
      "The same story comes from five feeds in five versions",
      "Reading everything is a job and skimming misses things",
      "Research notes live in inboxes nobody can search",
    ],
    build: [
      "A news index: every headline tagged by asset, event and tone",
      "Daily briefs per asset or portfolio, with sources linked",
      "Searchable research notes and filings summaries with citations",
    ],
    guides: ["llm-news-tagger-index"],
  },
  {
    id: "fintech",
    who: "Fintech and personal finance products",
    examples: "Founders and product teams building money apps",
    signs: [
      "Users export their bank data and still cannot read it",
      "An AI feature works in the demo and drifts in production",
      "Nobody knows what each model call costs at scale",
    ],
    build: [
      "Transaction categorisation: rules first, a model for the rest",
      "Subscriptions and recurring payments found automatically",
      "Test sets and cost tracking before a feature ships",
    ],
    guides: ["rules-before-llm-bank-transactions"],
  },
];

/** How people hire me. No public prices; scope first. */
export const engagements = [
  {
    title: "A project",
    body: "One workflow, built and handed over with its code, tests and a short manual. The scope is agreed in writing first.",
  },
  {
    title: "Ongoing work",
    body: "A set number of days each month to build, run and improve automation with your team.",
  },
  {
    title: "A full-time role",
    body: "I am open to joining a team that builds AI for finance.",
  },
];

export const process = [
  { title: "One call", body: "You walk me through one workflow and who does it today." },
  { title: "A written scope", body: "What gets built, what stays with a person, how we know it works." },
  { title: "The build", body: "On your data, in your environment, with tests from real cases." },
  { title: "Handover", body: "Code, tests and a short manual. Your team can run it without me." },
];
