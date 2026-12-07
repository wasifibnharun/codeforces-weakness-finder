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
3. **API Rate-Limit Respect**: Keep sequential API calls paced (~2 seconds between network requests) and cache `problemset.problems` in `localStorage` for 24 hours wrapped in `try/catch`.
4. **Error Handling**: Always verify `response.status === "OK"` and present friendly error messages using the API's `comment` field.
5. **Responsive Design**: Ensure mobile-first layouts work cleanly down to 320px width with zero horizontal overflow.

## Testing Checklist

Before submitting a PR, manually test the app against:

- A **rated handle** (e.g., `tourist` or any active user) — verify profile, radar chart, weakest 5 tags, difficulty chart, 3 recommended problems, and copy button.
- An **unrated handle** — verify fallback rating range (`800–1000`) and graceful display when no tags have 3+ attempts.
- An **invalid handle** — verify a friendly error banner appears and the loading state resets cleanly.
- **Mobile & desktop viewports** — verify no horizontal scrollbar and readable chart/card layouts.

## Pull Request Process

1. Fork the repository and create a branch from `main`.
2. Make focused, well-commented changes in `index.html` (or docs/workflows).
3. Test using the checklist above.
4. Open a pull request describing what changed and why.
