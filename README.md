# rawwa.ly

Static site for Rawaa (رواء). There is no build step: the files here are the files that are served.

This repository is public. Never commit service keys, patient data, uploads or backups.

| Path | What it is |
| --- | --- |
| `index.html`, `about.html`, `contact.html`, `privacy.html` | Public site |
| `<doctor-name>/index.html` | One page for each specialist |
| `data/team.js` | Specialist list; each `id` must match the `doctors` table in Supabase |
| `config.js`, `app/config.js` | Public settings, including the Supabase anon key (public by design) |
| `app/` | Patient app (PWA) |
| `app/native.js`, `app/native.css` | The app's native feel: bottom sheets, springs, skeletons, haptics, safe areas. After changing them, raise `?v=` in `app/index.html` and `app/sw.js` |
| `css/base.css`, `css/page.css`, `css/theme.css` | Shared tokens (colors, shadows, focus rings, status icons), the inner pages, the home page. After changing one, raise its `?v=` in the pages that link it |
| `fonts/rawaa-icons.woff2`, `app/fonts/rawaa-icons.woff2` | Line icons, a subset of [Lucide](https://lucide.dev) (ISC license). Icons are private-use characters (U+E000 to U+F8FF) typed in the HTML, so an editor may show them as empty boxes |
| `img/og/` | Share preview images, 1200×630 |
| `portal/` | Doctor and admin portal |
| `call.html` | Video session room |
| `index.md`, `llms.txt`, `robots.txt`, `sitemap.xml` | Files for search engines and AI agents |

The Supabase database schema and edge functions are not in this repository. `MYPAY.md` lists the payment secrets by name; their values are set in Supabase.

## Deploy

**Pushing or merging to `main` deploys to the live site.** Hostinger auto-deployment is connected to `main` and publishes to `public_html`.

1. Make the change on a branch and open a pull request. Branches do not deploy.
2. Before merging, make sure nobody has edited files directly on Hostinger. A deployment replaces the site folder, so edits that are not in `main` are lost.
3. If `app/` changed, increase the cache version in `app/sw.js`.
4. Merge. Check the deployment in hPanel (Websites > rawwa.ly > Git), then open https://rawwa.ly, `/app/` and `/portal/`.

## Roll back

1. On GitHub, open the merged pull request and choose **Revert**, then merge the revert. This deploys the previous version. From a terminal: `git revert <commit>` and push to `main`.
2. If Git cannot fix it, restore `domains/rawwa.ly/public_html` from a daily backup in hPanel (Files > Backups). Then bring `main` in line with the restored files, or the next deployment will overwrite them.

Rolling back files does not undo changes to the Supabase database or edge functions.
