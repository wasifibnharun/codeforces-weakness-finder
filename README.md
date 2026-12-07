# Weakness Finder

A free, zero-build Codeforces dashboard that shows which problems took retries and suggests up to three unsolved problems to practice next.

[Open the live demo](https://wasifibnharun.github.io/codeforces-weakness-finder/)

![Weakness Finder showing a live analysis of tourist, with rated profile, judged failures by tag, and solved problems by difficulty](assets/dashboard.png)

## Features

- A profile summary of unique solved problems, solutions found after a judged failure, and judged problems still unsolved.
- A tag radar, practice focus list, and difficulty chart. Chart data is available in tables, including a compact tag table on narrow screens.
- Up to three practice recommendations near the target rating, with wider picks and general picks labeled on each card.
- A copyable text summary and optional downloadable PNG generated in the browser.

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

## Methodology

1. **Data** comes from the public Codeforces API:
   - `user.info?handles=HANDLE` — fetches profile metadata, rank, and rating.
   - `user.status?handle=HANDLE` — fetches all user submissions.
   - `problemset.problems` — fetches the Codeforces problem catalog with ratings, tags, and solve counts. A validated local catalog is fresh for 24 hours and can be used for up to seven days if a refresh fails. Profiles and submissions are held in memory for the current analysis.
2. **Judged problem history**
   - Group submissions by problem and deduplicate submission IDs. A problem is eventually solved if any submission has verdict `OK`.
   - Track judged failures before the first acceptance by submission order. Wrong answers, compilation and runtime errors, resource-limit failures, partial results, security violations, and challenged solutions count as judged failures. Pending, missing, skipped, and judge-side failures are excluded.
   - **Eventual completion** is solved problems divided by distinct judged problems. **Share with judged failures** also counts eventual solves that followed a failure. A problem contributes once to each tag it carries.
   - Tags need five distinct judged problems to appear in the tag data or qualify as a practice focus. The radar needs three eligible tags. Five is a display threshold. These are summaries of observed submissions across practice and contests. Difficulty, editorial use, and unsubmitted work can affect interpretation.
3. **Recommendations**
   - The initial target is current rating +100 to +200, rounded to 100-point steps with an 800 floor, or 800–1000 for unrated handles.
   - Prefer unsolved problems within that window and match the measured practice tags where possible. General picks and wider rating picks are marked on their cards.

## Reliability and privacy

The browser sends the handle directly to Codeforces. Requests are paced per tab, time out after 15 seconds, and can retry a rate-limit response once when the required wait is short. A catalog outage leaves profile and submission analysis available. Chart data remains readable in tables during a chart-script outage. PNG exports are generated locally when requested.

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
