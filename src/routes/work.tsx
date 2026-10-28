import { createFileRoute, Link } from "@tanstack/react-router";
import { site, clients, engagements, process } from "@/content/site";
import { getPost } from "@/content/posts";
import { ContactBand, Page, PageTitle, SectionTitle, headFor } from "@/components/site-chrome";

const description =
  "AI automation for finance teams, traders, investors and fintech products: what I build for each and how we work.";

export const Route = createFileRoute("/work")({
  head: () => headFor({ title: `Work | ${site.name}`, description, path: "/work" }),
  component: WorkPage,
});

function WorkPage() {
  return (
    <>
      <Page>
        <PageTitle
          title="What I build, and for whom"
          intro="I automate the money work that eats hours: matching, sorting, watching and reading. Each kind of work below links to a guide with the code, so you can see how I build before we talk."
        />

        <div className="mt-10 flex flex-wrap gap-2">
          {clients.map((c) => (
            <a key={c.id} href={`#${c.id}`} className="btn-ghost !px-4 !py-2 !text-sm">
              {c.who}
            </a>
          ))}
        </div>

        <div className="mt-16 space-y-6">
          {clients.map((c) => {
            const guides = c.guides.flatMap((slug) => {
              const p = getPost(slug);
              return p ? [p] : [];
            });
            return (
              <section
                key={c.id}
                id={c.id}
                className="scroll-mt-24 rounded-3xl border border-border p-6 md:p-10"
              >
                <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
                  <div>
                    <h2 className="text-2xl font-semibold md:text-3xl">{c.who}</h2>
                    <p className="mt-2 text-muted-foreground">{c.examples}</p>
                    <p className="mt-8 text-sm font-semibold">You may know this</p>
                    <ul className="mt-3 space-y-2 text-muted-foreground">
                      {c.signs.map((s) => (
                        <li key={s} className="flex gap-2.5">
                          <span className="mt-2.5 h-px w-3 shrink-0 bg-muted-foreground" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl bg-surface p-6">
                    <p className="text-sm font-semibold">What I build for you</p>
                    <ul className="mt-4 space-y-3">
                      {c.build.map((b) => (
                        <li key={b} className="flex gap-3">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          {b}
                        </li>
                      ))}
                    </ul>
                    {guides.length > 0 ? (
                      <div className="mt-6 border-t border-border pt-5">
                        <p className="text-sm font-semibold">See how it works</p>
                        <ul className="mt-2 space-y-1.5">
                          {guides.map((g) => (
                            <li key={g.slug}>
                              <Link
                                to="/blog/$slug"
                                params={{ slug: g.slug }}
                                className="link text-[0.95rem]"
                              >
                                {g.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <section className="mt-28">
          <SectionTitle title="How we work" />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {process.map((step, i) => (
              <li key={step.title} className="rounded-2xl bg-surface p-6">
                <span className="font-display text-3xl font-semibold text-primary">{i + 1}</span>
                <h3 className="mt-3 font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-24">
          <SectionTitle title="Ways to hire me" />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {engagements.map((e) => (
              <div key={e.title} className="rounded-2xl border border-border p-6">
                <h3 className="text-lg font-semibold">{e.title}</h3>
                <p className="mt-2 text-muted-foreground">{e.body}</p>
              </div>
            ))}
          </div>
        </section>
      </Page>
      <ContactBand />
    </>
  );
}
