import { createFileRoute } from "@tanstack/react-router";
import { site } from "@/content/site";
import { posts } from "@/content/posts";
import { Page, PageTitle, PostCard, headFor } from "@/components/site-chrome";

const description =
  "Step-by-step guides to AI automation in finance, with working code: bank data, invoices, market data, news and Telegram bots.";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    ...headFor({ title: `Blog | ${site.name}`, description, path: "/blog" }),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Blog",
          name: `${site.name}, blog`,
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
        title="Blog"
        intro="Guides to what I build, with the code. Copy it, run it, change it. The same posts go out on Substack and Medium with a link back here."
      />
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <PostCard key={p.slug} post={p} />
        ))}
      </div>
    </Page>
  );
}
