import { createFileRoute, Link } from "@tanstack/react-router";
import { site } from "@/content/site";
import { posts } from "@/content/posts";
import { Page, PageTitle, headFor } from "@/components/site-chrome";

const description =
  "Step-by-step guides to AI automation in finance, with working code: bank data, invoices, market data, news and Telegram bots.";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    ...headFor({ title: `Writing | ${site.name}`, description, path: "/blog" }),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Blog",
          name: `${site.name}, writing`,
          description,
          author: { "@type": "Person", name: site.name },
          blogPost: posts.map((p) => ({
            "@type": "BlogPosting",
            headline: p.title,
            datePublished: p.date,
            description: p.description,
            url: `${site.url}/blog/${p.slug}`,
          })),
        }),
      },
    ],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <Page>
      <PageTitle
        title="Writing"
        intro="Guides to what I build, with the code. Copy it, run it, change it. The same posts go out on Substack and Medium with a link back here."
      />
      <ul className="mt-14 border-t border-border">
        {posts.map((p) => (
          <li key={p.slug} className="border-b border-border">
            <Link
              to="/blog/$slug"
              params={{ slug: p.slug }}
              className="group grid gap-2 py-7 sm:grid-cols-[9rem_1fr] sm:gap-6"
            >
              <span className="label pt-1">{p.draft ? "Draft" : p.date}</span>
              <span>
                <span className="text-lg font-medium group-hover:text-signal">{p.title}</span>
                <span className="mt-2 block text-muted-foreground">{p.description}</span>
                <span className="mt-3 block label">
                  {p.tags.join(" · ")}
                  {p.readingTime ? ` · ${p.readingTime}` : ""}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
