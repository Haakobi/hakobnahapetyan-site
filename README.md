# Hakob, personal site

Personal site of Hakob, an independent AI engineer who builds AI automation for finance:
personal and corporate finance, trading and investing.

What the site is for:

1. A portfolio that wins freelance projects and roles: `/work` holds the four kinds of work he sells,
   each linked to a guide with real code.
2. Technical guides (`/blog`) that people and AI assistants can follow. Posts are cross-posted to
   Substack and Medium with a canonical link back here.
3. Credit for products by other people that the builds use (`credits` in `src/content/site.ts`), with
   the disclosure shown next to every mention. There is no partnership; he is independent.
4. `/builds`: his builds plus builds by readers (`communityBuilds`), each crediting its tools.

## Editing content

- Site text, work areas, credits, reader builds: `src/content/site.ts`
- Posts: one markdown file per post in `src/content/posts/`; the file name is the URL slug.
  Frontmatter: `title`, `description`, `date`, `tags: [A, B]`, `readingTime`, optional
  `credits: [hedgicore]` and `canonical`.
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
