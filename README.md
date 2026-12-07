# Weakness Finder

A zero-build, single-file Codeforces dashboard that shows where submissions ran into judged failures and suggests up to three unsolved problems to practice next.

![License: MIT](https://img.shields.io/badge/License-MIT-00f0ff.svg)
![Zero Build](https://img.shields.io/badge/Build-Zero%20Build%20%2F%20Single%20HTML-ff2bd6.svg)
![Chart.js](https://img.shields.io/badge/Charts-Chart.js%204.4-b6ff3c.svg)
![GitHub Pages Ready](https://img.shields.io/badge/Deploy-GitHub%20Pages%20Ready-00f0ff.svg)

## Features

- **Neon Cyberpunk UI**: Near-black grid/scanline theme (`#0a0a12`) with layered cyan (`#00f0ff`), magenta (`#ff2bd6`), and lime (`#b6ff3c`) glows, glass cards, `Orbitron` + `JetBrains Mono` typography, smooth count-up stats, animated bars, and mobile-first responsive design with no horizontal scroll.
- **Operative Profile Card**: Displays rating, rank, unique problems solved, solutions found after a judged failure, and judged problems still unsolved.
- **Practice Focus**: The radar and ranked list use the share of judged problems with a failure before first acceptance or with a failure and no acceptance yet. The list also shows eventual completion.
- **Difficulty Distribution**: Bar chart of unique solved problems grouped into rating buckets from `800` through `2400+`.
- **Practice Recommendations**: Suggests up to three unsolved problems. The dashboard labels general practice and any suggestions outside the displayed target.
- **Resilient API Client**:
  - Sequential Codeforces API calls paced at ~1 request every 2.1 seconds.
  - 24-hour `localStorage` caching for `problemset.problems` wrapped in `try/catch`.
  - Automatic CORS proxy fallback via `PROXY_URL`.
  - Escapes all untrusted API strings before DOM insertion.
- **Share Diagnostic**: A copyable summary with solved counts and the evidence behind any practice focus.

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
2. **Judged problem history**
   - Group submissions by problem and deduplicate submission IDs. A problem is eventually solved if any submission has verdict `OK`.
   - Track judged failures before the first acceptance by submission order. Wrong answers, compilation and runtime errors, resource-limit failures, partial results, security violations, and challenged solutions count as judged failures. Pending, missing, skipped, and judge-side failures are excluded.
   - **Eventual completion** is solved problems divided by distinct judged problems. **Share with judged failures** also counts eventual solves that followed a failure. A problem contributes once to each tag it carries.
   - Tags need five distinct judged problems to appear in the radar or qualify as a practice focus. The radar needs three eligible tags. These are summaries of observed submissions across practice and contests. Difficulty, editorial use, and unsubmitted work can affect interpretation.
3. **Recommendations**
   - The initial target is current rating +100 to +200, rounded to 100-point steps with an 800 floor, or 800–1000 for unrated handles.
   - Prefer unsolved problems within that window and match the measured practice tags where possible. General picks and wider rating picks are marked on their cards.

Run the deterministic analysis and rendering tests with Node.js 22 or later:

```sh
node --test tests/analysis.test.cjs
```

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
