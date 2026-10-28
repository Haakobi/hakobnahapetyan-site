import { Link } from "@tanstack/react-router";
import { site, creditList } from "@/content/site";
import type { Post } from "@/content/posts";

const nav = [
  { to: "/work", label: "Work" },
  { to: "/blog", label: "Blog" },
  { to: "/about", label: "About" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary font-display text-sm font-bold text-primary-foreground">
            {site.name.slice(0, 1)}
          </span>
          <span className="hidden font-display text-[1.05rem] font-semibold sm:inline">{site.name}</span>
        </Link>
        <nav className="flex items-center gap-0.5 text-[0.95rem] sm:gap-1">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-full px-2.5 py-1.5 font-medium text-muted-foreground sm:px-3 transition-colors hover:text-foreground"
              activeProps={{ className: "bg-secondary text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
          <Link to="/contact" className="btn ml-1 !px-4 !py-2 !text-sm sm:ml-2">
            Contact
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-28 bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-[1fr_auto]">
        <div>
          <p className="font-display text-lg font-semibold">{site.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {site.role} · {site.location}
          </p>
          <a href={`mailto:${site.email}`} className="link mt-3 inline-block text-sm">
            {site.email}
          </a>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          {site.socials.map((s) => (
            <li key={s.label}>
              <a href={s.href} rel="me noopener" target="_blank" className="hover:text-foreground">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

export function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl px-5 pt-14 md:pt-20">{children}</div>;
}

export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="max-w-3xl">
      <h1 className="text-4xl leading-[1.08] font-semibold md:text-[3.2rem]">{title}</h1>
      {intro ? <p className="mt-5 text-lg text-muted-foreground md:text-xl">{intro}</p> : null}
    </div>
  );
}

export function SectionTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-semibold md:text-3xl">{title}</h2>
      {intro ? <p className="mt-3 text-muted-foreground">{intro}</p> : null}
    </div>
  );
}

export function PostCard({ post }: { post: Post }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: post.slug }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/40"
    >
      <div className="aspect-[16/9] overflow-hidden border-b border-border bg-surface">
        {post.cover ? (
          <img
            src={post.cover}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap gap-1.5">
          {post.tags.slice(0, 2).map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>
        <h3 className="mt-3 text-lg leading-snug font-semibold group-hover:text-primary">
          {post.title}
        </h3>
        <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{post.description}</p>
        <p className="mt-auto pt-4 text-xs text-muted-foreground">
          {post.date}
          {post.readingTime ? ` · ${post.readingTime}` : ""}
        </p>
      </div>
    </Link>
  );
}

export function ContactBand() {
  return (
    <section className="mx-auto mt-24 max-w-6xl px-5">
      <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-primary px-8 py-10 text-primary-foreground md:flex-row md:items-center md:px-12">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold md:text-3xl">Have finance work that eats hours?</h2>
          <p className="mt-2 opacity-85">
            Tell me how it is done today and who does it. I will say whether automation is the right
            fix.
          </p>
        </div>
        <Link
          to="/contact"
          className="rounded-full bg-primary-foreground px-6 py-3 font-semibold text-primary hover:opacity-90"
        >
          Get in touch
        </Link>
      </div>
    </section>
  );
}

/** Credit for products by other people that a post's build uses. */
export function Credits({ ids }: { ids: string[] }) {
  const list = creditList(ids);
  if (list.length === 0) return null;
  return (
    <aside className="mt-14 rounded-2xl bg-accent p-6 text-[0.95rem]">
      <p className="text-sm font-semibold text-accent-foreground">Built with</p>
      <ul className="mt-2 space-y-3">
        {list.map((c) => (
          <li key={c.id}>
            <a href={c.href} className="link font-semibold" target="_blank" rel="noopener">
              {c.name}
            </a>
            , built by{" "}
            <a href={c.byHref} className="link" target="_blank" rel="noopener">
              {c.by}
            </a>
            . {c.what} {c.note}
          </li>
        ))}
      </ul>
    </aside>
  );
}

export function headFor(opts: { title: string; description: string; path: string; type?: string }) {
  const url = `${site.url}${opts.path}`;
  return {
    meta: [
      { title: opts.title },
      { name: "description", content: opts.description },
      { property: "og:title", content: opts.title },
      { property: "og:description", content: opts.description },
      { property: "og:type", content: opts.type ?? "website" },
      { property: "og:url", content: url },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
