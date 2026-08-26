/**
 * Single source of truth for site content.
 * Swap the placeholder name/contact details here and the whole site updates.
 */

export const site = {
  name: "Your Name",
  role: "AI Automation for Financial Workflows",
  tagline:
    "I design and ship AI automation that removes manual work from finance teams — reconciliation, reporting, underwriting, diligence and back-office ops.",
  email: "hello@example.com",
  location: "Remote / Yerevan",
  socials: [
    { label: "LinkedIn", href: "https://linkedin.com" },
    { label: "GitHub", href: "https://github.com" },
    { label: "Substack", href: "https://substack.com" },
    { label: "Medium", href: "https://medium.com" },
    { label: "X", href: "https://x.com" },
  ],
};

export const services = [
  {
    slug: "workflow-automation",
    title: "Financial Workflow Automation",
    summary:
      "Map a finance process end to end, then automate the 80% that never needed a human: intake, extraction, matching, approvals, exports.",
    outcomes: [
      "Invoice, statement and contract extraction with review queues",
      "Reconciliation and exception routing",
      "Month-end close acceleration",
    ],
  },
  {
    slug: "ai-agents",
    title: "AI Agents & Copilots",
    summary:
      "Retrieval-grounded agents that answer from your own ledgers, policies and documents — with citations, guardrails and audit trails.",
    outcomes: [
      "Analyst copilots over internal data rooms",
      "Deterministic tool-calling pipelines",
      "Evaluation harnesses before anything ships",
    ],
  },
  {
    slug: "data-plumbing",
    title: "Data Plumbing & Integrations",
    summary:
      "The unglamorous layer that makes automation real: connectors, schemas, idempotent jobs, observability and cost control.",
    outcomes: [
      "ERP / CRM / banking API integrations",
      "Event-driven pipelines with replay",
      "Model routing and spend monitoring",
    ],
  },
  {
    slug: "advisory",
    title: "Strategic Partner & Advisory",
    summary:
      "Embedded partner for teams building AI products: architecture reviews, roadmap sequencing, build-vs-buy, and hands-on delivery.",
    outcomes: [
      "90-day automation roadmap",
      "Risk, compliance and human-in-the-loop design",
      "Team enablement and handover",
    ],
  },
];

export const partners = [
  { name: "Bonton AI", note: "Applied AI product delivery" },
  { name: "Hedgecore", note: "Financial systems & infrastructure" },
  { name: "Robert Yenookyan", note: "Strategy & growth" },
  { name: "Sevangate", note: "Engineering & operations" },
];

export type CaseStudy = {
  slug: string;
  title: string;
  client: string;
  problem: string;
  approach: string[];
  result: string[];
  stack: string[];
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "invoice-reconciliation-agent",
    title: "Reconciliation agent for a multi-entity finance team",
    client: "Financial operations group",
    problem:
      "Three analysts spent the first ten days of every month matching bank lines to invoices across four entities and two currencies.",
    approach: [
      "Mapped the close process and instrumented where time actually went",
      "Built deterministic matching first, then used an LLM only for the unmatched tail",
      "Added a review queue where every AI suggestion carries its evidence",
    ],
    result: [
      "Manual matching effort reduced by roughly 70%",
      "Exceptions triaged the same day instead of at close",
      "Full audit trail per decision",
    ],
    stack: ["Python", "Postgres", "LLM tool-calling", "Event queue"],
  },
  {
    slug: "diligence-copilot",
    title: "Diligence copilot over a private data room",
    client: "Investment team",
    problem:
      "Every deal restarted the same document archaeology: terms, covenants, revenue quality, buried risks.",
    approach: [
      "Chunked and indexed the data room with document-level permissions",
      "Grounded answers with citations back to page and clause",
      "Shipped an eval set of real analyst questions before launch",
    ],
    result: [
      "First-pass memo drafting cut from days to hours",
      "Zero uncited answers in production",
      "Reusable template per deal type",
    ],
    stack: ["Vector search", "RAG", "Structured outputs", "Access control"],
  },
  {
    slug: "underwriting-intake",
    title: "Automated underwriting intake",
    client: "Lending operations",
    problem:
      "Applications arrived as email attachments in twelve formats and were re-typed into the core system.",
    approach: [
      "Normalised intake into one schema with confidence scores",
      "Routed low-confidence fields to humans, auto-posted the rest",
      "Monitored drift and per-document cost",
    ],
    result: [
      "Turnaround time down from days to under an hour",
      "Re-keying errors effectively eliminated",
      "Throughput scaled without new headcount",
    ],
    stack: ["Document AI", "Workflow engine", "Webhooks", "Observability"],
  },
];

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string;
  readingTime: string;
  tags: string[];
  canonical?: string;
  body: string[];
};

export const posts: Post[] = [
  {
    slug: "llms-are-bad-at-reconciliation",
    title: "LLMs are bad at reconciliation — and that's fine",
    description:
      "Why deterministic matching should carry the load in financial automation, and where a language model actually earns its place.",
    date: "2026-07-14",
    readingTime: "7 min",
    tags: ["Reconciliation", "Architecture", "Finance"],
    body: [
      "The fastest way to lose trust in an AI finance project is to point a language model at a bank statement and ask it to balance the books. Models are probabilistic; reconciliation is not. The numbers either tie or they don't.",
      "The pattern that works is boring: run deterministic matching first — exact reference, amount plus date window, fuzzy vendor name with a tight threshold. In most books of business that clears the large majority of lines with zero inference cost and perfect reproducibility.",
      "What remains is the interesting tail: partial payments, netted invoices, FX drift, typo'd references. That's where a model helps, not by deciding, but by proposing. Each suggestion should arrive with the evidence that produced it and a confidence score, and land in a review queue where a human confirms in one click.",
      "Two rules keep this honest. First, never let the model mutate a ledger directly. Second, log the proposal, the evidence and the human decision — that log is both your audit trail and your evaluation set for the next iteration.",
    ],
  },
  {
    slug: "human-in-the-loop-that-scales",
    title: "Designing human-in-the-loop that actually scales",
    description:
      "Review queues, confidence thresholds and escalation paths that reduce work instead of adding a second job.",
    date: "2026-06-02",
    readingTime: "6 min",
    tags: ["HITL", "Ops design", "Automation"],
    body: [
      "Most human-in-the-loop designs fail because they ask a person to check everything the machine did. That is not oversight, it is duplicate labour with extra latency.",
      "Better: define per-field confidence thresholds and only surface what falls below them. A vendor name at 0.99 does not need eyes. A payment amount at 0.72 absolutely does.",
      "Then make the review interface fast — keyboard-first, evidence rendered next to the field, one action per decision. If a reviewer spends more than a few seconds per item, the design is wrong, not the reviewer.",
      "Finally, close the loop. Every correction becomes a labelled example. After a few weeks the threshold moves and the queue shrinks on its own.",
    ],
  },
  {
    slug: "cost-model-for-ai-workflows",
    title: "A cost model for AI workflows before you build them",
    description:
      "Unit economics per document, per query and per exception — so an automation project survives its own success.",
    date: "2026-04-21",
    readingTime: "8 min",
    tags: ["Unit economics", "Model routing", "Engineering"],
    body: [
      "Pilots die at scale for a predictable reason: nobody priced the workflow per unit. Ten thousand documents a month at an unexamined token spend is a conversation with finance you do not want to have.",
      "Write the model down before writing code. Cost per document equals extraction tokens plus retries plus embedding plus storage plus the human minutes on exceptions. Human minutes usually dominate, which is why exception rate is the metric that matters most.",
      "Route by difficulty. A small model handles structured, high-confidence work; the expensive model is reserved for the tail. Cache aggressively — in finance the same policy text is retrieved thousands of times.",
      "Instrument spend per pipeline stage from day one. Without it, optimisation becomes guesswork and the first invoice spike becomes a fire drill.",
    ],
  },
];

export const posted = {
  note: "Posts are cross-published to Substack, Medium and dev communities with canonical links pointing back here.",
};
