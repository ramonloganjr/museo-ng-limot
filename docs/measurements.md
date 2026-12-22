# Measurements

Written by `npm run budgets` on 2026-12-22. Chromium at 360 by 740, 4 times slower processor for all timings, median of 3 runs. Sizes are gzip and include response headers.

| What | Measured | Budget | Result |
|---|---|---|---|
| Lobby, whole first load | 56.6 KB | 100.0 KB | pass |
| JavaScript on first load, heaviest page | 18.8 KB | 35.0 KB | pass |
| Fonts on first load, heaviest page | 44.0 KB | 45.0 KB | pass |
| Pork Barrel Room, read to the end, every tier | 153.4 KB | 350.0 KB | pass |
| GSAP bundle, loaded after the text | 59.2 KB | 60.0 KB | pass |
| Enhanced tier extra (shader) | 18.0 KB | 75.0 KB | pass |
| LCP / at 1.6 Mbps, 150 ms | 1084 ms | 2500 ms | pass |
| LCP /silid/pork-barrel/ at 1.6 Mbps, 150 ms | 1404 ms | 2500 ms | pass |
| LCP /panahon/ at 1.6 Mbps, 150 ms | 1172 ms | 2500 ms | pass |
| LCP /orasan/ at 1.6 Mbps, 150 ms | 1164 ms | 2500 ms | pass |
| LCP /kaso/binhing-hindi-dumating/ at 1.6 Mbps, 150 ms | 1220 ms | 2500 ms | pass |
| LCP /paraan/ at 1.6 Mbps, 150 ms | 1116 ms | 2500 ms | pass |
| LCP /metodo/ at 1.6 Mbps, 150 ms | 1008 ms | 2500 ms | pass |
| LCP /hanap/ at 1.6 Mbps, 150 ms | 1028 ms | 2500 ms | pass |
| LCP / at 400 Kbps, 400 ms | 1800 ms | 4000 ms | pass |
| LCP /silid/pork-barrel/ at 400 Kbps, 400 ms | 2244 ms | 4000 ms | pass |
| LCP /panahon/ at 400 Kbps, 400 ms | 1804 ms | 4000 ms | pass |
| LCP /orasan/ at 400 Kbps, 400 ms | 1860 ms | 4000 ms | pass |
| LCP /kaso/binhing-hindi-dumating/ at 400 Kbps, 400 ms | 1940 ms | 4000 ms | pass |
| LCP /paraan/ at 400 Kbps, 400 ms | 1824 ms | 4000 ms | pass |
| LCP /metodo/ at 400 Kbps, 400 ms | 1644 ms | 4000 ms | pass |
| LCP /hanap/ at 400 Kbps, 400 ms | 1660 ms | 4000 ms | pass |
| CLS, worst page, read to the end | 0.002 | 0.050 | pass |
| Slowest tap in the lab, a stand-in for INP | 128 ms | 200 ms | pass |

- Heaviest page outside the room: /panahon/ 73.2 KB.
- Room before any motion code: 76.3 KB.
- The offline worker adds its own downloads in the background, after the page has loaded: a first visit to the lobby then totals 74.0 KB, and to the room 180.8 KB. Lite Mode and data saving skip it.
- These are lab numbers from a desktop computer slowed down to act like a phone. INP is a field target and has not been measured with real visitors.
