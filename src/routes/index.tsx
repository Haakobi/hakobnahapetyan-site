import { createFileRoute, Link } from "@tanstack/react-router";
import { site, services, caseStudies, partners, posts } from "@/content/site";
import { Section } from "@/components/site-chrome";

const title = `${site.name} — AI Automation for Financial Workflows`;
const description =
  "AI automation for financial workflows: reconciliation, diligence, underwriting intake and analyst copilots. Case studies, technical writing and partnership work.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          name: site.name,
          jobTitle: site.role,
          description: site.tagline,
          knowsAbout: [
            "AI automation",
            "Financial workflows",
            "Reconciliation",
            "Retrieval augmented generation",
          ],
        }),
      },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <>
      <section className="grid-backdrop border-b border-border">
        <div className="mx-auto max-w-6xl px-5 py-24 md:py-32">
          <p className="eyebrow">Strategic partner · AI systems</p>
          <h1 className="mt-5 max-w-4xl text-4xl leading-[1.05] font-semibold md:text-6xl">
            AI automation for financial workflows that survive audit, scale and month-end.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">{site.tagline}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              to="/contact"
              className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Start a conversation
            </Link>
            <Link
              to="/work"
              className="rounded-md border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
            >
              See case studies
            </Link>
          </div>
          <dl className="mt-16 grid max-w-3xl gap-6 sm:grid-cols-3">
            {[
              ["~70%", "less manual matching at close"],
              ["Hours", "not days, for first-pass diligence"],
              ["100%", "AI decisions with evidence trails"],
            ].map(([k, v]) => (
              <div key={v} className="border-l border-border pl-4">
                <dt className="font-display text-2xl font-semibold text-signal">{k}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Section
        eyebrow="What I do now"
        title="Four ways I work"
        intro="Engagements are scoped around a workflow, not a technology. The goal is fewer manual steps with a clear audit trail."
      >
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {services.map((s) => (
            <Link
              key={s.slug}
              to="/services"
              className="group rounded-lg border border-border bg-surface p-6 transition-colors hover:border-signal/50"
            >
              <h3 className="text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.summary}</p>
              <span className="mt-4 inline-block text-sm text-signal">Details →</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="Selected work"
        title="Case studies"
        intro="Anonymised where required, specific where it counts."
      >
        <div className="mt-10 divide-y divide-border border-y border-border">
          {caseStudies.map((c) => (
            <Link
              key={c.slug}
              to="/work/$slug"
              params={{ slug: c.slug }}
              className="flex flex-col gap-2 py-6 transition-colors hover:bg-surface md:flex-row md:items-baseline md:justify-between"
            >
              <div className="max-w-2xl">
                <h3 className="text-lg font-semibold">{c.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{c.problem}</p>
              </div>
              <span className="shrink-0 font-mono text-xs text-signal">{c.client}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="Partners"
        title="Who I build alongside"
        intro="I work as a strategic partner with teams across product, financial infrastructure and delivery."
      >
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {partners.map((p) => (
            <div key={p.name} className="rounded-lg border border-border bg-surface p-5">
              <p className="font-display font-semibold">{p.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{p.note}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="Writing"
        title="Technical notes"
        intro="Long-form posts on building AI systems in finance — cross-published to Substack and Medium with canonical links here."
      >
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {posts.map((p) => (
            <Link
              key={p.slug}
              to="/blog/$slug"
              params={{ slug: p.slug }}
              className="rounded-lg border border-border bg-surface p-6 transition-colors hover:border-signal/50"
            >
              <p className="font-mono text-xs text-muted-foreground">{p.date}</p>
              <h3 className="mt-3 text-base font-semibold">{p.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.description}</p>
            </Link>
          ))}
        </div>
      </Section>
    </>
  );
}
