import { createFileRoute } from "@tanstack/react-router";
import { site, about } from "@/content/site";
import { ContactBand, Page, PageTitle, SectionTitle, headFor } from "@/components/site-chrome";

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
            image: site.url ? `${site.url}${site.avatar}` : undefined,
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
    <>
      <Page>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
          <img
            src={site.avatar}
            alt={site.name}
            className="h-28 w-28 shrink-0 rounded-2xl border border-border object-cover sm:h-36 sm:w-36"
          />
          <PageTitle title={`I'm ${site.name}.`} intro={about.short} />
        </div>
        <div className="mt-10 max-w-3xl space-y-5 text-lg leading-relaxed">
          {about.long.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>

        <section className="mt-24">
          <SectionTitle
            title="How I build"
            intro="The same four rules on every project, whether it is a ledger or a price feed."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {about.principles.map((p, i) => (
              <div key={p.title} className="rounded-2xl bg-surface p-6">
                <span className="font-display text-3xl font-semibold text-primary">{i + 1}</span>
                <h3 className="mt-3 text-lg font-semibold">{p.title}</h3>
                <p className="mt-1 text-muted-foreground">{p.body}</p>
              </div>
            ))}
          </div>
        </section>
      </Page>
      <ContactBand />
    </>
  );
}
