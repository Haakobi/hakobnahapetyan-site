import { createFileRoute, Link } from "@tanstack/react-router";
import { site } from "@/content/site";
import { Page, PageTitle, headFor } from "@/components/site-chrome";

const description =
  "Write to me about finance work you want automated: a project, ongoing work or a full-time role.";

const include = [
  "The work, in a few lines: what goes in and what comes out",
  "Who does it today and roughly how long it takes",
  "Where the data lives: email, a bank export, an ERP, an exchange",
];

export const Route = createFileRoute("/contact")({
  head: () => headFor({ title: `Contact | ${site.name}`, description, path: "/contact" }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <Page>
      <div className="grid gap-12 md:grid-cols-[1.2fr_1fr]">
        <div>
          <PageTitle
            title="Let's talk about the work."
            intro="Write to me about one piece of finance work that takes too long. I will tell you whether automation is the right fix and what it would take."
          />
          <a href={`mailto:${site.email}`} className="btn mt-10 !px-7 !py-3.5 !text-lg">
            {site.email}
          </a>
          <p className="mt-8 text-sm text-muted-foreground">
            Hiring for a role?{" "}
            <Link to="/about" className="link">
              Read about me
            </Link>{" "}
            and write to the same address.
          </p>
        </div>
        <div className="rounded-3xl bg-surface p-7">
          <p className="font-semibold">A useful first message has</p>
          <ul className="mt-4 space-y-3">
            {include.map((i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                {i}
              </li>
            ))}
          </ul>
          <p className="mt-8 font-semibold">Elsewhere</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {site.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="me noopener" className="link">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Page>
  );
}
