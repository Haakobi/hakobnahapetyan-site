import { createFileRoute, Link } from "@tanstack/react-router";
import { site, areas } from "@/content/site";
import { Page, PageTitle, headFor } from "@/components/site-chrome";

const description =
  "AI automation for personal finance, corporate finance, trading and investing. Each piece of work links to a guide with the code.";

export const Route = createFileRoute("/work/")({
  head: () => headFor({ title: `Work | ${site.name}`, description, path: "/work" }),
  component: WorkIndex,
});

function WorkIndex() {
  return (
    <Page>
      <PageTitle
        title="Work"
        intro="Four kinds of finance work I automate. Each one has a written guide with the code, so you can see how I build before we talk."
      />
      <ul className="mt-14 border-t border-border">
        {areas.map((a) => (
          <li key={a.slug} className="border-b border-border">
            <Link
              to="/work/$slug"
              params={{ slug: a.slug }}
              className="group grid gap-2 py-7 sm:grid-cols-[9rem_1fr] sm:gap-6"
            >
              <span className="label pt-1">{a.area}</span>
              <span>
                <span className="text-lg font-medium group-hover:text-signal">{a.title}</span>
                <span className="mt-2 block text-muted-foreground">{a.problem}</span>
                <span className="mt-3 block text-sm text-muted-foreground">For: {a.who}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
