import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { areas, site } from "@/content/site";
import { getPost } from "@/content/posts";
import { Credits, Page, headFor } from "@/components/site-chrome";

export const Route = createFileRoute("/work/$slug")({
  loader: ({ params }) => {
    const area = areas.find((a) => a.slug === params.slug);
    if (!area) throw notFound();
    const guide = area.guide ? getPost(area.guide) : undefined;
    return { area, guide: guide ? { slug: guide.slug, title: guide.title } : null };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Not found" }, { name: "robots", content: "noindex" }] };
    }
    return headFor({
      title: `${loaderData.area.title} | ${site.name}`,
      description: loaderData.area.problem,
      path: `/work/${params.slug}`,
      type: "article",
    });
  },
  component: AreaPage,
});

function AreaPage() {
  const { area, guide } = Route.useLoaderData();

  return (
    <Page>
      <Link to="/work" className="label hover:text-foreground">
        Work / {area.area}
      </Link>
      <h1 className="mt-4 text-3xl leading-tight font-semibold md:text-[2.4rem]">{area.title}</h1>
      <p className="mt-5 text-sm text-muted-foreground">For: {area.who}</p>

      <h2 className="mt-14 text-sm font-semibold">The problem</h2>
      <p className="mt-3 text-lg">{area.problem}</p>

      <h2 className="mt-12 text-sm font-semibold">What I build</h2>
      <ol className="mt-4 border-t border-border">
        {area.build.map((step, i) => (
          <li key={step} className="grid grid-cols-[2rem_1fr] border-b border-border py-3">
            <span className="label pt-0.5">{String(i + 1).padStart(2, "0")}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      <h2 className="mt-12 text-sm font-semibold">What stays with a person</h2>
      <p className="mt-3">{area.human}</p>

      <p className="mt-10 label">{area.stack.join(" · ")}</p>

      {guide ? (
        <p className="mt-12 border-l-2 border-signal pl-4">
          The full guide with code:{" "}
          <Link to="/blog/$slug" params={{ slug: guide.slug }} className="link">
            {guide.title}
          </Link>
        </p>
      ) : null}

      {area.credits ? <Credits ids={area.credits} /> : null}

      <div className="mt-16 border-t border-border pt-8">
        <p className="text-lg">Want this on your own data?</p>
        <p className="mt-2 text-muted-foreground">
          Tell me how the work is done today and who does it.{" "}
          <Link to="/contact" className="link">
            Get in touch
          </Link>
          .
        </p>
      </div>
    </Page>
  );
}
