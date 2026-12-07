# Contributing to Weakness Finder

Thank you for your interest in improving **Weakness Finder**!

## Running Locally

Because Weakness Finder is a zero-build static web app, you can run it by opening `index.html` directly or serving the folder locally:

```bash
python -m http.server 8000
```

## Architecture & Engineering Principles

Please preserve these core principles in all pull requests:

1. **Single-File Simplicity**: Everything lives in `index.html` with inline CSS and vanilla JavaScript (no frameworks, no build step). CDN libraries like Chart.js are allowed only when clearly justified.
2. **XSS Safety**: Always escape untrusted Codeforces API fields (handles, problem names, tags, error comments, etc.) before inserting into the DOM.
3. **API Rate-Limit Respect**: Pace direct request starts at least 2.1 seconds apart within the tab and use the validated problem-catalog cache.
4. **Error Handling**: Check both HTTP and Codeforces API status. Keep submission analysis available when the catalog alone is unavailable.
5. **Responsive Design**: Ensure mobile-first layouts work cleanly down to 320px width with zero horizontal overflow.

## Testing Checklist

Run the [automated checks](README.md#tests) before submitting a PR. For changes to API behavior or layout, also check:

- A **rated handle** (e.g., `tourist`) — verify profile, tag metrics, difficulty chart, recommendation labels, and copy button.
- An **unrated handle** — verify the initial rating range (`800–1000`) and general practice when no tags qualify.
- An **invalid handle** — verify a friendly error banner appears and the loading state resets cleanly.
- **Mobile & desktop viewports** — verify no horizontal scrollbar and readable chart/card layouts.

## Pull Request Process

1. Fork the repository and create a branch from `main`.
2. Make focused, well-commented changes in `index.html` (or docs/workflows).
3. Test using the checklist above.
4. Open a pull request describing what changed and why.
