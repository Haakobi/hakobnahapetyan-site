import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { site, creditList } from "@/content/site";
import { getPost, posts } from "@/content/posts";
import { ContactBand, Credits, PostCard, headFor } from "@/components/site-chrome";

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
              creator: { "@type": "Organization", name: c.by, url: c.byHref },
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
  const others = posts.filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <>
      <article className="mx-auto max-w-[46rem] px-5 pt-14 md:pt-20">
        <Link to="/blog" className="text-sm font-medium text-muted-foreground hover:text-foreground">
          ← Blog
        </Link>
        {post.draft ? (
          <p className="mt-4 rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
            Draft. Visible only on the local dev server.
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-1.5">
          {post.tags.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>
        <h1 className="mt-4 text-[2.1rem] leading-[1.12] font-semibold md:text-[2.8rem]">
          {post.title}
        </h1>
        <p className="mt-5 text-lg text-muted-foreground md:text-xl">{post.description}</p>
        <p className="mt-6 text-sm text-muted-foreground">
          {site.name} · {post.date}
          {post.readingTime ? ` · ${post.readingTime}` : ""}
        </p>

        <div className="post mt-10" dangerouslySetInnerHTML={{ __html: post.html }} />

        <Credits ids={post.credits} />
      </article>

      <ContactBand />

      {others.length > 0 ? (
        <section className="mx-auto mt-24 max-w-6xl px-5">
          <h2 className="text-2xl font-semibold">More from the blog</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {others.map((p) => (
              <PostCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
