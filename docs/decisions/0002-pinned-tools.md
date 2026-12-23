# 0002. Pinned tools, and changes from the default choices

Date: 2026-12-22

Every version in `package.json` is exact, and install scripts are off (`.npmrc`).

| Choice | Why |
|---|---|
| **Playwright is upgraded on purpose, not by itself** | A new version needs new browsers and may change measurements. Change the version, run `npx playwright install`, then run all tests and budgets. Done on 2026-12-23, from 1.63.0 to 1.66.0. Its newer Firefox logged an error on every page change, which the site now answers |
| **GitHub's own tools are pinned to a commit, never to a tag** | A tag can be moved to other code. Until 2026-12-23 the two CodeQL lines held the number of the tag itself, which looks the same but is not a commit. Look up the commit behind a version with `gh api repos/github/codeql-action/commits/v4.39.7 --jq .sha` |
| **TypeScript 6.0** | The version Astro's checker supported on this date |
| **CSS `position: sticky`, not ScrollTrigger pinning** | The route scene works without a script, and GSAP cannot take over scrolling |
| **Animated text is never hidden first** | If GSAP is blocked or slow, every word is already there. A test blocks and delays it |
| **Words and stamps move, and do not fade in** | A legal result must not be invisible for even a moment |
| **Search has its own security policy** | Pagefind uses WebAssembly. Only `/hanap/` and `/pagefind/` allow it |
| **No `upgrade-insecure-requests`** | It breaks local testing in Safari's engine. HSTS already does this job |
| **Fallback fonts are resized to match** | Text used to jump when the real font arrived on a slow network (layout shift 0.32, now 0.05 or less). Lite Mode uses only these |
| **The ink shader runs in a worker** | Starting the graphics chip on the page froze it for up to 0.4 seconds, on a fast laptop. A browser without `OffscreenCanvas` keeps the ordinary ink |
| **Lighthouse runs three times and uses the middle run** | One cold start is too noisy. It also hid the problem above once |
| **What the rooms share of GSAP is one file** | Split into small files it compressed worse, and the Pork Barrel bundle went over 60 KB. A second room now downloads only its own few KB |
| **SplitText was replaced by 20 lines of our own** | It cost 5 KB to move one sentence. The brief allows it for one line per room and does not require it. The words are split only while they land, then put back |
| **Moderate warnings about `css-what` are accepted for now** | Found by `npm audit` on 2026-12-22. It reads CSS selectors while Astro builds, from our own files only, and never reaches a visitor. The offered fix goes back two major versions of Astro. CI still fails on high and critical. Check again when Astro updates |
| **`domutils` is set to 4.1.2 by an override in `package.json`** | Serious warnings about older versions came out on 2026-12-22, and the newest Astro still asked for 3.2.2 through `svgo`. It runs only while building, and the finished site is the same, file for file. Remove the override once `npm ls domutils` shows 4.1.0 or later without it |
| **GSAP is not open source** | Its own terms apply. They are recorded in `THIRD-PARTY-LICENSES.txt`, and its notices stay in the shipped file. Read the terms again before upgrading |
