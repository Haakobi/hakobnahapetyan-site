import { createFileRoute, Link } from "@tanstack/react-router";
import { site, about, areas, credits } from "@/content/site";
import { posts } from "@/content/posts";
import { Page, Section, headFor } from "@/components/site-chrome";

const title = `${site.name}, AI automation for finance`;

export const Route = createFileRoute("/")({
  head: () => ({
    ...headFor({ title, description: site.tagline, path: "/" }),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          name: site.name,
          url: site.url || undefined,
          jobTitle: site.role,
          description: about.short,
          homeLocation: site.location,
          sameAs: site.socials.map((s) => s.href),
          knowsAbout: [
            "AI automation",
            "Finance automation",
            "Bank reconciliation",
            "Transaction categorisation",
            "Telegram bots",
            "News analytics",
            "Machine learning",
          ],
        }),
      },
    ],
  }),
  component: Home,
});

function Home() {
  const latest = posts.slice(0, 5);
  const used = Object.values(credits);

  return (
    <Page>
      <h1 className="max-w-2xl text-3xl leading-[1.2] font-semibold md:text-[2.6rem]">
        {site.tagline}
      </h1>
      <p className="mt-6 max-w-xl text-lg text-muted-foreground">{about.short}</p>
      <p className="mt-6 text-sm">
        <Link to="/contact" className="link">
          Open to projects and roles
        </Link>
        <span className="text-muted-foreground"> · {site.location}</span>
      </p>

      <Section
        title="What I build"
        more={
          <Link to="/work" className="hover:text-foreground">
            All work
          </Link>
        }
      >
        <ul>
          {areas.map((a) => (
            <li key={a.slug} className="border-b border-border">
              <Link
                to="/work/$slug"
                params={{ slug: a.slug }}
                className="group grid gap-1 py-5 sm:grid-cols-[9rem_1fr] sm:gap-6"
              >
                <span className="label pt-1">{a.area}</span>
                <span>
                  <span className="font-medium group-hover:text-signal">{a.title}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{a.problem}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {latest.length > 0 ? (
        <Section
          title="Writing"
          more={
            <Link to="/blog" className="hover:text-foreground">
              All posts
            </Link>
          }
        >
          <ul>
            {latest.map((p) => (
              <li key={p.slug} className="border-b border-border">
                <Link
                  to="/blog/$slug"
                  params={{ slug: p.slug }}
                  className="group grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-6"
                >
                  <span className="label pt-1">{p.date}</span>
                  <span className="group-hover:text-signal">{p.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section title="Tools I build on">
        <p className="mt-5 max-w-2xl text-muted-foreground">
          Some builds use products made by other people. Each one is credited where it is used, with
          how I know the maker.
        </p>
        <ul className="mt-4">
          {used.map((c) => (
            <li key={c.id} className="border-b border-border py-4 text-sm">
              <a href={c.href} target="_blank" rel="noopener" className="link font-medium">
                {c.name}
              </a>{" "}
              by{" "}
              <a href={c.byHref} target="_blank" rel="noopener" className="link">
                {c.by}
              </a>
              <span className="text-muted-foreground">. {c.what}</span>
            </li>
          ))}
        </ul>
      </Section>
    </Page>
  );
}
