import { createFileRoute, Link } from "@tanstack/react-router";
import { posts, posted, site } from "@/content/site";

const title = `Blog — AI in financial workflows | ${site.name}`;
const description =
  "Technical writing on AI automation for finance: reconciliation architecture, human-in-the-loop design and the unit economics of AI workflows.";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/blog" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/blog" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Blog",
          name: `${site.name} — Technical notes`,
          description,
          blogPost: posts.map((p) => ({
            "@type": "BlogPosting",
            headline: p.title,
            datePublished: p.date,
            description: p.description,
            url: `/blog/${p.slug}`,
          })),
        }),
      },
    ],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-20">
      <p className="eyebrow">Blog</p>
      <h1 className="mt-4 text-4xl font-semibold md:text-5xl">Technical notes</h1>
      <p className="mt-5 max-w-2xl text-muted-foreground">{posted.note}</p>

      <div className="mt-14 divide-y divide-border border-y border-border">
        {posts.map((p) => (
          <Link
            key={p.slug}
            to="/blog/$slug"
            params={{ slug: p.slug }}
            className="block py-7 transition-colors hover:bg-surface"
          >
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
              <span>{p.date}</span>
              <span>·</span>
              <span>{p.readingTime}</span>
              {p.tags.map((t) => (
                <span key={t} className="rounded bg-surface-2 px-2 py-0.5">
                  {t}
                </span>
              ))}
            </div>
            <h2 className="mt-3 text-xl font-semibold">{p.title}</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">{p.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
