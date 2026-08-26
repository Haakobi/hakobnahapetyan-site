import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { posts, site } from "@/content/site";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = posts.find((p) => p.slug === params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Unavailable" }, { name: "robots", content: "noindex" }] };
    }
    const { post } = loaderData;
    const t = `${post.title} | ${site.name}`;
    return {
      meta: [
        { title: t },
        { name: "description", content: post.description },
        { property: "og:title", content: t },
        { property: "og:description", content: post.description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: `/blog/${params.slug}` },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: post.canonical ?? `/blog/${params.slug}` }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.title,
            description: post.description,
            datePublished: post.date,
            keywords: post.tags.join(", "),
            author: { "@type": "Person", name: site.name },
          }),
        },
      ],
    };
  },
  component: PostPage,
});

function PostPage() {
  const { post } = Route.useLoaderData();
  const others = posts.filter((p) => p.slug !== post.slug);

  return (
    <article className="mx-auto max-w-3xl px-5 py-20">
      <Link to="/blog" className="font-mono text-xs text-signal">
        ← All posts
      </Link>
      <div className="mt-8 flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
        <span>{post.date}</span>
        <span>·</span>
        <span>{post.readingTime}</span>
        {post.tags.map((t) => (
          <span key={t} className="rounded bg-surface-2 px-2 py-0.5">
            {t}
          </span>
        ))}
      </div>
      <h1 className="mt-4 text-3xl font-semibold md:text-4xl">{post.title}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{post.description}</p>

      <div className="mt-10 space-y-5 text-[1.05rem] leading-relaxed text-foreground/90">
        {post.body.map((para) => (
          <p key={para.slice(0, 24)}>{para}</p>
        ))}
      </div>

      <div className="hairline mt-14 pt-8">
        <p className="eyebrow">Keep reading</p>
        <ul className="mt-4 space-y-3">
          {others.map((p) => (
            <li key={p.slug}>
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
    </article>
  );
}
