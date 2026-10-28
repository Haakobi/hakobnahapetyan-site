import { createFileRoute, Link } from "@tanstack/react-router";
import { site, areas, communityBuilds, creditList } from "@/content/site";
import { getPost } from "@/content/posts";
import { Page, PageTitle, Section, headFor } from "@/components/site-chrome";

const description =
  "Finance automation builds with working code: mine, and ones readers made from the guides. Each lists the tools it uses.";

export const Route = createFileRoute("/builds")({
  head: () => headFor({ title: `Builds | ${site.name}`, description, path: "/builds" }),
  component: BuildsPage,
});

function CreditLine({ ids }: { ids?: string[] | undefined }) {
  const list = creditList(ids);
  if (list.length === 0) return null;
  return (
    <span className="mt-2 block label">
      Uses{" "}
      {list.map((c, i) => (
        <span key={c.id}>
          {i > 0 ? ", " : ""}
          <a href={c.href} target="_blank" rel="noopener" className="link">
            {c.name}
          </a>{" "}
          by {c.by}
        </span>
      ))}
    </span>
  );
}

function BuildsPage() {
  const mine = areas.flatMap((area) => {
    const guide = area.guide ? getPost(area.guide) : undefined;
    return guide ? [{ area, guide }] : [];
  });

  return (
    <Page>
      <PageTitle
        title="Builds"
        intro="Things built from the guides on this site. Every one has its code in the open and names the tools it runs on."
      />

      <Section title="Mine">
        <ul>
          {mine.map(({ area, guide }) => (
            <li key={area.slug} className="border-b border-border py-5">
              <Link
                to="/blog/$slug"
                params={{ slug: guide.slug }}
                className="font-medium hover:text-signal"
              >
                {area.title}
              </Link>
              <span className="mt-1 block text-sm text-muted-foreground">{guide.description}</span>
              <CreditLine ids={area.credits} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="From readers">
        {communityBuilds.length > 0 ? (
          <ul>
            {communityBuilds.map((b) => (
              <li key={b.href} className="border-b border-border py-5">
                <a href={b.href} target="_blank" rel="noopener" className="font-medium link">
                  {b.title}
                </a>
                <span className="text-sm text-muted-foreground"> by {b.by}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{b.note}</span>
                <CreditLine ids={b.credits} />
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-5 max-w-2xl text-muted-foreground">
          Built something from one of these guides? Send me the link and a line on what it does. If
          the code is public, I will list it here with credit to you.{" "}
          <a href={`mailto:${site.email}?subject=My build`} className="link">
            {site.email}
          </a>
        </p>
      </Section>
    </Page>
  );
}
