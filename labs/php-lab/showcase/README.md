# showcase — static portfolio page for php-lab

Cloudflare Pages cannot run PHP, so this folder builds a **static** site that
presents the four projects: descriptions, screenshots, links to the code and
the notes from [`../notes`](../notes) rendered as HTML. Everything is available
in Italian (the default, at `/`), English (`/en/`) and Chinese (`/zh/`).

```bash
cd showcase
npm install
npm run build      # writes dist/
npx serve dist     # optional local preview
```

- `public/` — the hand-written home page in three languages (`index.html`,
  `en/index.html`, `zh/index.html`), `style.css`, `demo.js` (shared by the three
  pages) and screenshots (resized WebP copies of each project's
  `docs/screenshot-*.png`). When the home page changes, change all three files.
- `build.mjs` — copies `public/` to `dist/` and renders the Markdown notes from
  `notes/<lang>/` into `/notes/`, `/en/notes/` and `/zh/notes/`.

## Deployment

[`.github/workflows/php-lab-showcase.yml`](../../../.github/workflows/php-lab-showcase.yml)
builds the site and deploys it to Cloudflare Pages on every push to `main` that
touches `showcase/` or `notes/`, or when run manually. Pull requests only build
it (the `showcase` job in `php-lab.yml`).

It reads the repository variables `CLOUDFLARE_ACCOUNT_ID` (the account to deploy
to) and `CLOUDFLARE_PAGES_PROJECT` (default `php-lab`), and the repository secret
`CLOUDFLARE_API_TOKEN`: an account API token with the **Cloudflare Pages: Edit**
permission. Without them the deploy step is skipped. `setup-cloudflare.ps1` sets
all three with `gh` and starts the first deployment; in a fork, set
`$env:CHIMERA_REPO` to the fork first.
