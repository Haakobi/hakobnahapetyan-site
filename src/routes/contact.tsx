import { createFileRoute } from "@tanstack/react-router";
import { site, partners } from "@/content/site";

const title = `Contact — work with ${site.name}`;
const description =
  "Get in touch about AI automation for financial workflows, partnerships, or a technical review of an existing pipeline.";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/contact" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-20">
      <p className="eyebrow">Contact</p>
      <h1 className="mt-4 text-4xl font-semibold md:text-5xl">Let's look at the workflow.</h1>
      <p className="mt-5 max-w-2xl text-muted-foreground">
        The most useful first message describes one process that takes too long and who touches it
        today. I'll reply with whether automation is the right answer.
      </p>

      <div className="mt-12 grid gap-4 md:grid-cols-2">
        <a
          href={`mailto:${site.email}`}
          className="rounded-lg border border-border bg-surface p-6 transition-colors hover:border-signal/50"
        >
          <p className="eyebrow">Email</p>
          <p className="mt-2 font-display text-lg font-semibold">{site.email}</p>
        </a>
        <div className="rounded-lg border border-border bg-surface p-6">
          <p className="eyebrow">Elsewhere</p>
          <ul className="mt-3 flex flex-wrap gap-3 text-sm">
            {site.socials.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="me noopener"
                  className="text-muted-foreground hover:text-foreground"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-12 rounded-lg border border-border bg-surface p-6">
        <p className="eyebrow">Partnerships</p>
        <p className="mt-3 text-sm text-muted-foreground">
          I collaborate as a strategic partner with:
        </p>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {partners.map((p) => (
            <li key={p.name} className="rounded-md bg-surface-2 px-3 py-1 text-muted-foreground">
              {p.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
