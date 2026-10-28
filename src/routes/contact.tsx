import { createFileRoute } from "@tanstack/react-router";
import { site, engagements } from "@/content/site";
import { Page, PageTitle, Section, headFor } from "@/components/site-chrome";

const description =
  "Hire me to automate a finance workflow: a project, ongoing work or a full-time role.";

export const Route = createFileRoute("/contact")({
  head: () => headFor({ title: `Hire me | ${site.name}`, description, path: "/contact" }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <Page>
      <PageTitle
        title="Hire me"
        intro="Write to me about one piece of finance work that takes too long. Say how it is done today and who does it. I will tell you whether automation is the right fix and what it would take."
      />
      <p className="mt-8 text-xl">
        <a href={`mailto:${site.email}`} className="link">
          {site.email}
        </a>
      </p>

      <Section title="Ways to work together">
        <ul>
          {engagements.map((e) => (
            <li
              key={e.title}
              className="grid gap-1 border-b border-border py-5 sm:grid-cols-[9rem_1fr] sm:gap-6"
            >
              <span className="font-medium">{e.title}</span>
              <span className="text-muted-foreground">{e.body}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Elsewhere">
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          {site.socials.map((s) => (
            <li key={s.label}>
              <a href={s.href} target="_blank" rel="me noopener" className="link">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </Page>
  );
}
