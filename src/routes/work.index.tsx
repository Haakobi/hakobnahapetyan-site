import { createFileRoute, Link } from "@tanstack/react-router";
import { caseStudies, site } from "@/content/site";

const title = `Case studies — AI automation in finance | ${site.name}`;
const description =
  "Reconciliation agents, diligence copilots and automated underwriting intake: problem, approach and measured result.";

export const Route = createFileRoute("/work/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/work" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/work" }],
  }),
  component: WorkIndex,
});

function WorkIndex() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-20">
      <p className="eyebrow">Case studies</p>
      <h1 className="mt-4 max-w-3xl text-4xl font-semibold md:text-5xl">
        Work that removed manual steps from real finance processes.
      </h1>
      <div className="mt-14 grid gap-4 md:grid-cols-3">
        {caseStudies.map((c) => (
          <Link
            key={c.slug}
            to="/work/$slug"
            params={{ slug: c.slug }}
            className="flex flex-col rounded-lg border border-border bg-surface p-6 transition-colors hover:border-signal/50"
          >
            <span className="font-mono text-xs text-signal">{c.client}</span>
            <h2 className="mt-3 text-lg font-semibold">{c.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{c.problem}</p>
            <span className="mt-5 text-sm text-signal">Read case study →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
