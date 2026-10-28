import { createFileRoute, Link } from "@tanstack/react-router";
import { site, about, credits } from "@/content/site";
import { Page, PageTitle, Section, headFor } from "@/components/site-chrome";

export const Route = createFileRoute("/about")({
  head: () => ({
    ...headFor({ title: `About | ${site.name}`, description: about.short, path: "/about" }),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          mainEntity: {
            "@type": "Person",
            name: site.name,
            jobTitle: site.role,
            description: about.short,
            homeLocation: site.location,
            sameAs: site.socials.map((s) => s.href),
          },
        }),
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <Page>
      <PageTitle title="About" />
      <div className="mt-8 max-w-2xl space-y-5 text-lg leading-relaxed">
        {about.long.map((p) => (
          <p key={p.slice(0, 24)}>{p}</p>
        ))}
      </div>

      <Section title="Disclosures">
        <ul>
          {Object.values(credits).map((c) => (
            <li key={c.id} className="border-b border-border py-4 text-muted-foreground">
              Some of my builds use{" "}
              <a href={c.href} target="_blank" rel="noopener" className="link">
                {c.name}
              </a>
              , made by{" "}
              <a href={c.byHref} target="_blank" rel="noopener" className="link">
                {c.by}
              </a>
              . {c.disclosure} I am not paid to write about it.
            </li>
          ))}
        </ul>
      </Section>

      <p className="mt-14">
        <Link to="/contact" className="link">
          Work with me
        </Link>
      </p>
    </Page>
  );
}
