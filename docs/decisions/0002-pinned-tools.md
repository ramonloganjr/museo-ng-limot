# 0002. Pinned tools, and changes from the default choices

Date: 2026-12-22

Every version in `package.json` is exact, and install scripts are off (`.npmrc`).

| Choice | Why |
|---|---|
| **Playwright stays at 1.63.0** | It matches the browsers already installed. A new version needs new browsers and may change measurements. Upgrade on purpose: change the version, run `npx playwright install`, then run all tests and budgets |
| **TypeScript 6.0** | The version Astro's checker supported on this date |
| **CSS `position: sticky`, not ScrollTrigger pinning** | The route scene works without a script, and GSAP cannot take over scrolling |
| **Animated text is never hidden first** | If GSAP is blocked or slow, every word is already there. A test blocks and delays it |
| **Words and stamps move, and do not fade in** | A legal result must not be invisible for even a moment |
| **Search has its own security policy** | Pagefind uses WebAssembly. Only `/hanap/` and `/pagefind/` allow it |
| **No `upgrade-insecure-requests`** | It breaks local testing in Safari's engine. HSTS already does this job |
| **Fallback fonts are resized to match** | Text used to jump when the real font arrived on a slow network (layout shift 0.32, now 0.05 or less). Lite Mode uses only these |
| **The ink shader runs in a worker** | Starting the graphics chip on the page froze it for up to 0.4 seconds, on a fast laptop. A browser without `OffscreenCanvas` keeps the ordinary ink |
| **Lighthouse runs three times and uses the middle run** | One cold start is too noisy. It also hid the problem above once |
| **GSAP is not open source** | Its own terms apply. They are recorded in `THIRD-PARTY-LICENSES.txt`, and its notices stay in the shipped file. Read the terms again before upgrading |
