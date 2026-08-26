import { createFileRoute, Link } from "@tanstack/react-router";
import { services, site } from "@/content/site";

const title = `Services — AI automation for finance | ${site.name}`;
const description =
  "Financial workflow automation, AI agents and copilots, data integrations and strategic advisory for finance and investment teams.";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/services" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/services" }],
  }),
  component: ServicesPage,
});

function ServicesPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-20">
      <p className="eyebrow">Services</p>
      <h1 className="mt-4 max-w-3xl text-4xl font-semibold md:text-5xl">
        Automation scoped to a workflow, delivered with guardrails.
      </h1>
      <p className="mt-5 max-w-2xl text-muted-foreground">
        Every engagement starts with mapping the process and measuring where time and errors
        actually come from. Then we automate the deterministic majority and design human review for
        the tail.
      </p>

      <div className="mt-14 space-y-4">
        {services.map((s, i) => (
          <article key={s.slug} className="rounded-lg border border-border bg-surface p-7">
            <div className="flex items-baseline gap-4">
              <span className="font-mono text-xs text-signal">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="text-xl font-semibold">{s.title}</h2>
            </div>
            <p className="mt-3 max-w-3xl text-muted-foreground">{s.summary}</p>
            <ul className="mt-5 grid gap-2 text-sm md:grid-cols-3">
              {s.outcomes.map((o) => (
                <li key={o} className="rounded-md bg-surface-2 px-3 py-2 text-muted-foreground">
                  {o}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="mt-14 rounded-lg border border-signal/30 bg-surface p-7">
        <h2 className="text-xl font-semibold">How engagements usually run</h2>
        <ol className="mt-4 grid gap-4 text-sm text-muted-foreground md:grid-cols-3">
          <li>
            <span className="font-mono text-xs text-signal">01 · Discovery</span>
            <p className="mt-1">
              Two weeks. Process mapping, data access, a costed shortlist of automations.
            </p>
          </li>
          <li>
            <span className="font-mono text-xs text-signal">02 · Pilot</span>
            <p className="mt-1">
              One workflow in production with evals, review queue and spend monitoring.
            </p>
          </li>
          <li>
            <span className="font-mono text-xs text-signal">03 · Scale</span>
            <p className="mt-1">
              Adjacent workflows, team enablement, documentation and handover.
            </p>
          </li>
        </ol>
        <Link
          to="/contact"
          className="mt-7 inline-block rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Discuss a workflow
        </Link>
      </div>
    </div>
  );
}
