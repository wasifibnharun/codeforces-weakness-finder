# Weakness Finder

A zero-build, single-file Codeforces diagnostic dashboard that exposes your weakest algorithm tags and recommends 3 targeted unsolved problems to practice next.

![License: MIT](https://img.shields.io/badge/License-MIT-00f0ff.svg)
![Zero Build](https://img.shields.io/badge/Build-Zero%20Build%20%2F%20Single%20HTML-ff2bd6.svg)
![Chart.js](https://img.shields.io/badge/Charts-Chart.js%204.4-b6ff3c.svg)
![GitHub Pages Ready](https://img.shields.io/badge/Deploy-GitHub%20Pages%20Ready-00f0ff.svg)

## Features

- **Neon Cyberpunk UI**: Near-black grid/scanline theme (`#0a0a12`) with layered cyan (`#00f0ff`), magenta (`#ff2bd6`), and lime (`#b6ff3c`) glows, glass cards, `Orbitron` + `JetBrains Mono` typography, smooth count-up stats, animated bars, and mobile-first responsive design with no horizontal scroll.
- **Operative Profile Card**: Displays handle, official Codeforces rank color styling, current rating, max rating, country, solved count, and attempted-unsolved count.
- **Tag Strength Radar & Weakest 5**: Radar chart of the top 8–10 most-attempted tags paired with a progress bar list of the 5 weakest explored tags (tags with fewer than 3 attempts are labeled *unexplored* rather than weak).
- **Difficulty Distribution**: Bar chart of unique solved problems grouped into rating buckets from `800` through `2400+`.
- **Next 3 Problems**: Recommends 3 unsolved problems from your weakest tags in your target difficulty window—`(user rating + 100)` to `(user rating + 200)` rounded to the nearest `100` (or `800–1000` if unrated)—preferring distinct tags where possible.
- **Resilient API Client**:
  - Sequential Codeforces API calls paced at ~1 request every 2.1 seconds.
  - 24-hour `localStorage` caching for `problemset.problems` wrapped in `try/catch`.
  - Automatic CORS proxy fallback via `PROXY_URL`.
  - Escapes all untrusted API strings before DOM insertion.
- **Share Diagnostic**: One-click copyable summary card (e.g. `My weakest tag: dp (42% solve rate). Rating: 1342. Solved: 185.`).

## Quick Start

No build step, bundler, or package installation is required.

1. **Open directly**: Double-click `index.html` in your browser.
2. **Or serve locally** (recommended for consistent browser storage/CORS behavior):
   ```bash
   # Python 3
   python -m http.server 8000

   # or Node.js
   npx serve .
   ```
   Then visit `http://localhost:8000`.

## How It Works

1. **API Endpoints** (`https://codeforces.com/api/`):
   - `user.info?handles=HANDLE` — fetches profile metadata, rank, and rating.
   - `user.status?handle=HANDLE` — fetches all user submissions.
   - `problemset.problems` — fetches the full Codeforces problem catalog with ratings, tags, and solve counts (cached in `localStorage` for 24 hours).
2. **Scoring Logic**:
   - A unique problem counts as **solved** if any submission has verdict `"OK"`.
   - **Attempted-but-unsolved** = submitted at least once, never `"OK"`.
   - Per tag, the app computes `solved`, `attempted`, `solveRate = solved / attempted`, and average rating of solved problems.
   - Tags with `< 3` attempts are excluded from weakness ranking and listed as **unexplored**.

## Configuration

At the top of the `<script>` tag in `index.html`, you can customize the CORS fallback proxy:

```js
const PROXY_URL = 'https://corsproxy.io/?url=';
```

Direct requests to Codeforces are always tried first; `PROXY_URL` is only used when a direct browser `fetch` is blocked or unparseable.

## Deploying to GitHub Pages

This repository includes [`.github/workflows/pages.yml`](.github/workflows/pages.yml) for automatic deployment:

1. Push this repository to GitHub on the `main` branch.
2. Go to **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Your site will automatically deploy on every push to `main`.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening an issue or pull request.

## License

Licensed under the [MIT License](LICENSE).

---

*Disclaimer: Weakness Finder uses the public Codeforces API and is not affiliated with Codeforces.*
