import { createFileRoute, Link } from "@tanstack/react-router";
import { site, about, clients } from "@/content/site";
import { posts, getPost } from "@/content/posts";
import { ContactBand, Page, PostCard, SectionTitle, headFor } from "@/components/site-chrome";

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
          image: site.url ? `${site.url}${site.avatar}` : undefined,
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
  const hero = getPost("telegram-market-digest-bot")
    ? "/blog/telegram-market-digest-bot/digest-message.webp"
    : undefined;

  return (
    <>
      <Page>
        <section className="grid items-center gap-12 md:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <img
                src={site.avatar}
                alt={site.name}
                className="h-10 w-10 rounded-full border border-border object-cover"
              />
              <span className="chip">{site.role}</span>
            </div>
            <h1 className="mt-5 text-[2.6rem] leading-[1.04] font-semibold md:text-[3.6rem]">
              {site.headline}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground md:text-xl">{site.tagline}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/work" className="btn">
                What I build
              </Link>
              <Link to="/blog" className="btn-ghost">
                Read the guides
              </Link>
            </div>
          </div>
          {hero ? (
            <div className="rounded-3xl bg-surface p-4 md:p-6">
              <img
                src={hero}
                alt="A market digest message in Telegram, sent by a bot"
                className="w-full rounded-2xl border border-border bg-background"
              />
            </div>
          ) : null}
        </section>

        <section className="mt-28">
          <SectionTitle
            title="Who I work with"
            intro="Four kinds of teams, one kind of problem: money work that takes hours and should take minutes."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {clients.map((c) => (
              <Link
                key={c.id}
                to="/work"
                hash={c.id}
                className="group rounded-2xl bg-surface p-6 transition-colors hover:bg-accent"
              >
                <h3 className="text-xl font-semibold group-hover:text-accent-foreground">{c.who}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{c.examples}</p>
                <ul className="mt-5 space-y-2 text-[0.95rem]">
                  {c.build.slice(0, 3).map((b) => (
                    <li key={b} className="flex gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      {b}
                    </li>
                  ))}
                </ul>
              </Link>
            ))}
          </div>
        </section>

        {posts.length > 0 ? (
          <section className="mt-28">
            <div className="flex items-end justify-between gap-4">
              <SectionTitle
                title="From the blog"
                intro="Step-by-step guides to what I build, with code you can run."
              />
              <Link to="/blog" className="link shrink-0 text-sm font-medium">
                All posts
              </Link>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {posts.slice(0, 3).map((p) => (
                <PostCard key={p.slug} post={p} />
              ))}
            </div>
          </section>
        ) : null}
      </Page>
      <ContactBand />
    </>
  );
}
