## Description
Briefly describe what this PR changes and why.

## Related Issue
Closes #(issue number, if applicable)

## Checklist
- [ ] Keeps the app self-contained in `index.html` (no build step or frameworks)
- [ ] All untrusted Codeforces API text is escaped before DOM insertion
- [ ] Preserves sequential API rate-limit pacing and 24h `localStorage` caching (`try/catch`)
- [ ] Tested on desktop and mobile viewports with no horizontal scroll
- [ ] Tested with rated, unrated, and invalid Codeforces handles
