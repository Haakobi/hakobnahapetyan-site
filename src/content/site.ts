/**
 * Single source of truth for site content.
 * Posts live in src/content/posts/*.md (see posts.ts). Everything else is here.
 */

export const site = {
  // TODO(Hakob): full name, email, domain and profile links.
  name: "Hakob",
  url: "",
  role: "AI engineer, finance automation",
  tagline:
    "I build AI automation for money work: bank statements, invoices, market data and the news that moves it.",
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
    "Data scientist with a finance and accounting background. I work on machine learning and business automation, and I write up what I build so other people can use it.",
  long: [
    "I came to AI from finance and accounting, so I start where the money is counted: a statement, a ledger, an invoice, a price feed. Most of the work is getting numbers to tie. The model is the smaller part.",
    "My rule for every build is the same. Deterministic steps carry the load, a model handles the messy tail, and a person makes the decisions that move money. Every model output carries the evidence it used, so it can be checked.",
    "I work independently, on freelance projects and longer engagements. I am also open to the right full-time role.",
  ],
};

/**
 * Products by other people that my builds use. Credit is shown wherever a
 * post or build lists the product in `credits`. Disclosure travels with it.
 */
export type Credit = {
  id: string;
  name: string;
  href: string;
  what: string;
  by: string;
  byHref: string;
  disclosure: string;
};

export const credits: Record<string, Credit> = {
  hedgicore: {
    id: "hedgicore",
    name: "Hedgicore",
    href: "https://hedgicore.com",
    what: "Finds and tests spreads between related crypto assets, starting with perpetual futures.",
    by: "Robert Yenokyan",
    byHref: "https://robertyenokyan.io",
    disclosure: "Robert is a friend and I have early access.",
  },
};

export const creditList = (ids: string[] = []): Credit[] =>
  ids.flatMap((id) => (credits[id] ? [credits[id]] : []));

export type Area = {
  slug: string;
  area: string;
  title: string;
  who: string;
  problem: string;
  build: string[];
  human: string;
  stack: string[];
  guide?: string;
  credits?: string[];
};

/**
 * Case studies are the four kinds of work I sell. Each one links to a guide
 * on the blog with the working code, so the claim can be checked.
 */
export const areas: Area[] = [
  {
    slug: "bank-transactions",
    area: "Personal finance",
    title: "A year of bank transactions, sorted and summarised",
    who: "Individuals, accountants who serve them, personal finance apps",
    problem:
      "A bank export is a list of merchant strings nobody can read. Sorting it by hand takes an evening a month, and most people stop doing it.",
    build: [
      "Clean the export: dates, signs, merchant names",
      "Rules first, from a merchant map you own",
      "A model sorts only what the rules miss, into your fixed list of categories",
      "Anything it is unsure of goes to a short review list, and every fix becomes a rule",
      "A monthly summary, with recurring subscriptions found by amount and interval",
    ],
    human: "You confirm the short review list. The rules get better each month.",
    stack: ["Python", "pandas", "Claude", "SQLite"],
    guide: "rules-before-llm-bank-transactions",
  },
  {
    slug: "invoice-matching",
    area: "Corporate finance",
    title: "Invoices matched to bank lines, with the evidence on screen",
    who: "Finance teams, accounting firms, bookkeepers",
    problem:
      "Matching payments to invoices eats the first days of every close. Partial payments, bank fees and typos in references are where the time goes.",
    build: [
      "Exact reference match, then amount and date window, then counterparty name",
      "Partial payments and one payment covering several invoices",
      "A model proposes matches for the remaining lines and shows why",
      "A review queue: one item, its evidence, one action",
      "Every proposal and decision logged, for audit and for testing the next version",
    ],
    human: "Nothing posts to the ledger without a person. The model only proposes.",
    stack: ["Python", "Postgres", "Claude", "Review queue"],
    guide: "invoice-matching-model-proposes",
  },
  {
    slug: "telegram-market-digest",
    area: "Trading",
    title: "A market digest in Telegram every morning",
    who: "Traders, trading groups, desks that live in chat",
    problem:
      "Checking moves, funding and volume across a watchlist is ten tabs every morning. In chat it takes one message.",
    build: [
      "Public exchange data for your watchlist, pulled on a schedule",
      "A plain table of the numbers that matter to you",
      "One model call writes a short summary from that table and nothing else",
      "Sent to your Telegram chat or group, and the table goes out even if the model fails",
    ],
    human: "The bot reports. It never trades and it never gives advice.",
    stack: ["Python", "Telegram Bot API", "Claude", "cron"],
    guide: "telegram-market-digest-bot",
    credits: ["hedgicore"],
  },
  {
    slug: "news-index",
    area: "Investing",
    title: "A news index: every headline tagged, counted and searchable",
    who: "Investors, research teams, newsletter writers",
    problem:
      "The same story arrives from five feeds in five versions. Reading all of it is a job, and skimming misses the one item that mattered.",
    build: [
      "Headlines from public feeds, with the same story merged once",
      "A model tags each one: asset, event type from a fixed list, tone",
      "A daily index per asset, stored where you can query it",
      "Checked against headlines labelled by hand before it runs",
    ],
    human: "It is a reading tool. You decide what the news means.",
    stack: ["Python", "RSS", "Claude", "SQLite"],
    guide: "llm-news-tagger-index",
  },
];

/** How people hire me. No public prices; scope first. */
export const engagements = [
  {
    title: "A project",
    body: "One workflow, built and handed over with its code, tests and a short manual. We agree the scope in writing first.",
  },
  {
    title: "Ongoing work",
    body: "A set number of days each month to build, run and improve automation with your team.",
  },
  {
    title: "A role",
    body: "I am open to a full-time role on a team building AI for finance.",
  },
];

/**
 * Builds by readers that use the same tools. Shown on /builds once the list
 * has entries. Each entry links out and credits the tools it uses.
 */
export type CommunityBuild = {
  title: string;
  by: string;
  href: string;
  note: string;
  credits?: string[];
};

export const communityBuilds: CommunityBuild[] = [];
