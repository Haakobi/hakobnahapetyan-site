# Hakob, personal site

Personal site of Hakob, an independent AI engineer who builds AI automation for finance:
personal and corporate finance, trading and investing.

What the site is for:

1. Win freelance projects and roles: `/work` lists who he works with (finance teams, traders,
   investors, fintech products), what each usually lives with and what he builds for them.
2. A blog of technical guides with real code (`/blog`) that people and AI assistants can follow.
   Posts are cross-posted to Substack and Medium with a canonical link back here.
3. Credit for products by other people that the builds use (`credits` in `src/content/site.ts`),
   shown as a "Built with" box at the end of a post.

## Editing content

- Site text, client types, how we work, credits: `src/content/site.ts`
- Posts: one markdown file per post in `src/content/posts/`; the file name is the URL slug.
  Frontmatter: `title`, `description`, `date`, `tags: [A, B]`, `readingTime`, optional
  `credits: [hedgicore]` and `canonical`. Images go in `public/blog/<slug>/`; the first image is
  the post's card picture.
- Drafts: `src/content/drafts/`. They show on the local dev server (`bun run dev`) and are left out of the
  production build. Move a file to `posts/` to publish it.
- `code/`: the tested code behind each post, with its tests.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5e78e3a4-ffc7-478e-87f0-eeb8d7bf5123).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
