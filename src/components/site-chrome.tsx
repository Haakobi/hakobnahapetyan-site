import { Link } from "@tanstack/react-router";
import { site, creditList } from "@/content/site";

const nav = [
  { to: "/work", label: "Work" },
  { to: "/blog", label: "Writing" },
  { to: "/builds", label: "Builds" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Hire me" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-3xl flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-5 py-5">
        <Link to="/" className="text-[0.95rem] font-semibold tracking-tight">
          {site.name}
        </Link>
        <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-28 border-t border-border">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-5 py-10 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <p>
          {site.name} · {site.location} ·{" "}
          <a href={`mailto:${site.email}`} className="link">
            {site.email}
          </a>
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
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
  return <div className="mx-auto max-w-3xl px-5 pt-16 md:pt-24">{children}</div>;
}

export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <>
      <h1 className="text-3xl leading-tight font-semibold md:text-[2.5rem]">{title}</h1>
      {intro ? <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{intro}</p> : null}
    </>
  );
}

export function Section({
  title,
  children,
  more,
}: {
  title: string;
  children: React.ReactNode;
  more?: React.ReactNode;
}) {
  return (
    <section className="mt-20">
      <div className="flex items-baseline justify-between border-b border-border pb-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {more ? <div className="text-sm text-muted-foreground">{more}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Credit and disclosure for products by other people that a build uses. */
export function Credits({ ids }: { ids: string[] }) {
  const list = creditList(ids);
  if (list.length === 0) return null;
  return (
    <aside className="mt-14 rounded border border-border bg-surface p-5 text-sm">
      <p className="label">Built with</p>
      <ul className="mt-3 space-y-3">
        {list.map((c) => (
          <li key={c.id}>
            <a href={c.href} className="link font-semibold" target="_blank" rel="noopener">
              {c.name}
            </a>{" "}
            by{" "}
            <a href={c.byHref} className="link" target="_blank" rel="noopener">
              {c.by}
            </a>
            . {c.what}
            <span className="mt-1 block text-muted-foreground">{c.disclosure}</span>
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
