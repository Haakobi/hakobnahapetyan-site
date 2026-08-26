import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { caseStudies, site } from "@/content/site";

export const Route = createFileRoute("/work/$slug")({
  loader: ({ params }) => {
    const study = caseStudies.find((c) => c.slug === params.slug);
    if (!study) throw notFound();
    return { study };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Unavailable" }, { name: "robots", content: "noindex" }],
      };
    }
    const t = `${loaderData.study.title} | ${site.name}`;
    return {
      meta: [
        { title: t },
        { name: "description", content: loaderData.study.problem },
        { property: "og:title", content: t },
        { property: "og:description", content: loaderData.study.problem },
        { property: "og:type", content: "article" },
        { property: "og:url", content: `/work/${params.slug}` },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: `/work/${params.slug}` }],
    };
  },
  component: CaseStudyPage,
});

function CaseStudyPage() {
  const { study } = Route.useLoaderData();

  return (
    <article className="mx-auto max-w-3xl px-5 py-20">
      <Link to="/work" className="font-mono text-xs text-signal">
        ← All case studies
      </Link>
      <p className="eyebrow mt-8">{study.client}</p>
      <h1 className="mt-3 text-3xl font-semibold md:text-4xl">{study.title}</h1>

      <h2 className="mt-12 text-lg font-semibold">The problem</h2>
      <p className="mt-3 text-muted-foreground">{study.problem}</p>

      <h2 className="mt-10 text-lg font-semibold">Approach</h2>
      <ul className="mt-3 space-y-2 text-muted-foreground">
        {study.approach.map((a) => (
          <li key={a} className="border-l border-signal/50 pl-4">
            {a}
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-lg font-semibold">Result</h2>
      <ul className="mt-3 space-y-2 text-muted-foreground">
        {study.result.map((r) => (
          <li key={r} className="border-l border-signal/50 pl-4">
            {r}
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-wrap gap-2">
        {study.stack.map((s) => (
          <span
            key={s}
            className="rounded-md bg-surface-2 px-3 py-1 font-mono text-xs text-muted-foreground"
          >
            {s}
          </span>
        ))}
      </div>

      <div className="hairline mt-14 pt-8">
        <Link
          to="/contact"
          className="inline-block rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Have a similar workflow?
        </Link>
      </div>
    </article>
  );
}
