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
- **Direct Codeforces access**: Requests are paced per tab, time out after 15 seconds, and allow one bounded retry for a rate-limit response. The dashboard can show submission analysis during a catalog outage.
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
   - `problemset.problems` — fetches the Codeforces problem catalog with ratings, tags, and solve counts. A validated local catalog is fresh for 24 hours and can be used for up to seven days if a refresh fails. Profiles and submissions are held in memory for the current analysis.
2. **Judged problem history**
   - Group submissions by problem and deduplicate submission IDs. A problem is eventually solved if any submission has verdict `OK`.
   - Track judged failures before the first acceptance by submission order. Wrong answers, compilation and runtime errors, resource-limit failures, partial results, security violations, and challenged solutions count as judged failures. Pending, missing, skipped, and judge-side failures are excluded.
   - **Eventual completion** is solved problems divided by distinct judged problems. **Share with judged failures** also counts eventual solves that followed a failure. A problem contributes once to each tag it carries.
   - Tags need five distinct judged problems to appear in the radar or qualify as a practice focus. The radar needs three eligible tags. These are summaries of observed submissions across practice and contests. Difficulty, editorial use, and unsubmitted work can affect interpretation.
3. **Recommendations**
   - The initial target is current rating +100 to +200, rounded to 100-point steps with an 800 floor, or 800–1000 for unrated handles.
   - Prefer unsolved problems within that window and match the measured practice tags where possible. General picks and wider rating picks are marked on their cards.

## Tests

Node.js 24 and Chromium are used for development checks. GitHub Actions runs the checks on pull requests and before a Pages deployment. The smoke test uses controlled Codeforces responses.

```sh
npm ci
npm test
npx playwright-core install chromium
npm run test:browser
```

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
