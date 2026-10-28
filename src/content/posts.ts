import { marked } from "marked";

/**
 * Posts are markdown files in ./posts with a small frontmatter block:
 *
 *   ---
 *   title: ...
 *   description: ...
 *   date: 2026-10-28
 *   tags: [Telegram, Trading]
 *   readingTime: 9 min
 *   credits: [hedgicore]      # optional, keys of `credits` in site.ts
 *   canonical: https://...    # optional
 *   ---
 *
 * The file name is the slug. Drafts go in ./drafts: they show on the local
 * dev server only and are left out of the production build entirely.
 */

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string;
  readingTime: string;
  tags: string[];
  credits: string[];
  canonical: string | undefined;
  draft: boolean;
  html: string;
  /** First image in the post, used as its card picture. */
  cover: string | undefined;
};

const published = import.meta.glob("./posts/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const drafts = import.meta.env.DEV
  ? (import.meta.glob("./drafts/*.md", { query: "?raw", import: "default" }) as Record<
      string,
      () => Promise<string>
    >)
  : {};

function parseValue(raw: string): string | string[] | boolean {
  const v = raw.trim();
  if (v === "true") return true;
  if (v === "false") return false;
  if (v.startsWith("[") && v.endsWith("]")) {
    return v
      .slice(1, -1)
      .split(",")
      .map((s) => s.trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean);
  }
  return v.replace(/^["']|["']$/g, "");
}

function parse(slug: string, source: string): Post {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const meta = new Map<string, string | string[] | boolean>();
  const body = match?.[2] ?? source;
  for (const line of (match?.[1] ?? "").split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0) meta.set(line.slice(0, i).trim(), parseValue(line.slice(i + 1)));
  }
  const text = (k: string, fallback = "") => {
    const v = meta.get(k);
    return typeof v === "string" ? v : fallback;
  };
  const list = (k: string) => {
    const v = meta.get(k);
    return Array.isArray(v) ? v : [];
  };
  const html = marked.parse(body, { async: false }) as string;
  return {
    slug,
    title: text("title", slug),
    description: text("description"),
    date: text("date"),
    readingTime: text("readingTime"),
    tags: list("tags"),
    credits: list("credits"),
    canonical: text("canonical") || undefined,
    draft: false,
    html,
    cover: html.match(/<img[^>]+src="([^"]+)"/)?.[1],
  };
}

const slugOf = (path: string) => path.replace(/^.*\/(.*)\.md$/, "$1");

const draftPosts = await Promise.all(
  Object.entries(drafts).map(async ([path, load]) => ({
    ...parse(slugOf(path), await load()),
    draft: true,
  })),
);

export const posts: Post[] = [
  ...Object.entries(published).map(([path, source]) => parse(slugOf(path), source)),
  ...draftPosts,
].sort((a, b) => b.date.localeCompare(a.date));

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
