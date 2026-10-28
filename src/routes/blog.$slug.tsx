import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { site, creditList } from "@/content/site";
import { getPost, posts } from "@/content/posts";
import { Credits, headFor } from "@/components/site-chrome";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Not found" }, { name: "robots", content: "noindex" }] };
    }
    const { post } = loaderData;
    const base = headFor({
      title: `${post.title} | ${site.name}`,
      description: post.description,
      path: `/blog/${params.slug}`,
      type: "article",
    });
    return {
      ...base,
      links: post.canonical ? [{ rel: "canonical", href: post.canonical }] : base.links,
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "TechArticle",
            headline: post.title,
            description: post.description,
            datePublished: post.date,
            keywords: post.tags.join(", "),
            author: { "@type": "Person", name: site.name, url: site.url || undefined },
            mentions: creditList(post.credits).map((c) => ({
              "@type": "SoftwareApplication",
              name: c.name,
              url: c.href,
              creator: { "@type": "Person", name: c.by, url: c.byHref },
            })),
          }),
        },
      ],
    };
  },
  component: PostPage,
});

function PostPage() {
  const { post } = Route.useLoaderData();
  const others = posts.filter((p) => p.slug !== post.slug).slice(0, 4);

  return (
    <article className="mx-auto max-w-[44rem] px-5 pt-16 md:pt-24">
      <Link to="/blog" className="label hover:text-foreground">
        Writing
      </Link>
      {post.draft ? (
        <p className="mt-4 rounded border border-signal px-3 py-2 text-sm text-signal">
          Draft. Visible only on the local dev server.
        </p>
      ) : null}
      <h1 className="mt-4 text-3xl leading-tight font-semibold md:text-[2.4rem]">{post.title}</h1>
      <p className="mt-5 text-lg text-muted-foreground">{post.description}</p>
      <p className="mt-6 label">
        {post.date}
        {post.readingTime ? ` · ${post.readingTime}` : ""} · {post.tags.join(" · ")}
      </p>

      <div className="post mt-12" dangerouslySetInnerHTML={{ __html: post.html }} />

      <Credits ids={post.credits} />

      <div className="mt-16 border-t border-border pt-8">
        <p className="text-lg">Want this built on your data?</p>
        <p className="mt-2 text-muted-foreground">
          I build these for finance teams, traders and founders.{" "}
          <Link to="/contact" className="link">
            Get in touch
          </Link>
          .
        </p>
      </div>

      {others.length > 0 ? (
        <div className="mt-16">
          <p className="text-sm font-semibold">More writing</p>
          <ul className="mt-3 border-t border-border">
            {others.map((p) => (
              <li key={p.slug} className="border-b border-border py-3">
                <Link
                  to="/blog/$slug"
                  params={{ slug: p.slug }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}
