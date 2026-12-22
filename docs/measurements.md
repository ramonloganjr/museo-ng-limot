# Measurements

Written by `npm run budgets` on 2026-12-22. Chromium at 360 by 740, 4 times slower processor for all timings, median of 3 runs. Sizes are gzip and include response headers.

| What | Measured | Budget | Result |
|---|---|---|---|
| Lobby, whole first load | 56.7 KB | 100.0 KB | pass |
| JavaScript on first load, heaviest page | 18.8 KB | 35.0 KB | pass |
| Fonts on first load, heaviest page | 44.0 KB | 45.0 KB | pass |
| Pork Barrel, read to the end, every tier | 155.1 KB | 350.0 KB | pass |
| Magkano Dapat, read to the end, every tier | 110.6 KB | 350.0 KB | pass |
| Ikaw ang Engineer, read to the end, every tier | 108.8 KB | 350.0 KB | pass |
| Hindi Naitayo, read to the end, every tier | 62.5 KB | 350.0 KB | pass |
| Pork Barrel, GSAP bundle, loaded after the text | 58.5 KB | 60.0 KB | pass |
| Magkano Dapat, GSAP bundle, loaded after the text | 43.7 KB | 60.0 KB | pass |
| Ikaw ang Engineer, GSAP bundle, loaded after the text | 42.7 KB | 60.0 KB | pass |
| Enhanced tier extra (shader) | 18.0 KB | 75.0 KB | pass |
| LCP / at 1.6 Mbps, 150 ms | 952 ms | 2500 ms | pass |
| LCP /silid/pork-barrel/ at 1.6 Mbps, 150 ms | 1272 ms | 2500 ms | pass |
| LCP /panahon/ at 1.6 Mbps, 150 ms | 1080 ms | 2500 ms | pass |
| LCP /orasan/ at 1.6 Mbps, 150 ms | 1064 ms | 2500 ms | pass |
| LCP /kaso/binhing-hindi-dumating/ at 1.6 Mbps, 150 ms | 1104 ms | 2500 ms | pass |
| LCP /paraan/ at 1.6 Mbps, 150 ms | 1044 ms | 2500 ms | pass |
| LCP /metodo/ at 1.6 Mbps, 150 ms | 920 ms | 2500 ms | pass |
| LCP /hanap/ at 1.6 Mbps, 150 ms | 976 ms | 2500 ms | pass |
| LCP /silid/ at 1.6 Mbps, 150 ms | 876 ms | 2500 ms | pass |
| LCP /nasaan-na-sila/ at 1.6 Mbps, 150 ms | 1152 ms | 2500 ms | pass |
| LCP /paraan/ghost-project/ at 1.6 Mbps, 150 ms | 992 ms | 2500 ms | pass |
| LCP /silid/magkano-dapat/ at 1.6 Mbps, 150 ms | 984 ms | 2500 ms | pass |
| LCP /silid/hindi-naitayo/ at 1.6 Mbps, 150 ms | 1032 ms | 2500 ms | pass |
| LCP /silid/ikaw-ang-engineer/ at 1.6 Mbps, 150 ms | 1020 ms | 2500 ms | pass |
| LCP / at 400 Kbps, 400 ms | 1776 ms | 4000 ms | pass |
| LCP /silid/pork-barrel/ at 400 Kbps, 400 ms | 2080 ms | 4000 ms | pass |
| LCP /panahon/ at 400 Kbps, 400 ms | 1784 ms | 4000 ms | pass |
| LCP /orasan/ at 400 Kbps, 400 ms | 1804 ms | 4000 ms | pass |
| LCP /kaso/binhing-hindi-dumating/ at 400 Kbps, 400 ms | 1920 ms | 4000 ms | pass |
| LCP /paraan/ at 400 Kbps, 400 ms | 1792 ms | 4000 ms | pass |
| LCP /metodo/ at 400 Kbps, 400 ms | 1644 ms | 4000 ms | pass |
| LCP /hanap/ at 400 Kbps, 400 ms | 1732 ms | 4000 ms | pass |
| LCP /silid/ at 400 Kbps, 400 ms | 1624 ms | 4000 ms | pass |
| LCP /nasaan-na-sila/ at 400 Kbps, 400 ms | 1984 ms | 4000 ms | pass |
| LCP /paraan/ghost-project/ at 400 Kbps, 400 ms | 1800 ms | 4000 ms | pass |
| LCP /silid/magkano-dapat/ at 400 Kbps, 400 ms | 1772 ms | 4000 ms | pass |
| LCP /silid/hindi-naitayo/ at 400 Kbps, 400 ms | 1876 ms | 4000 ms | pass |
| LCP /silid/ikaw-ang-engineer/ at 400 Kbps, 400 ms | 1844 ms | 4000 ms | pass |
| CLS, worst page, read to the end | 0.002 | 0.050 | pass |
| Slowest tap in the lab, a stand-in for INP | 64 ms | 200 ms | pass |

- Heaviest page outside the rooms: /panahon/ 74.9 KB.
- Pork Barrel Room before any motion code: 78.6 KB.
- The offline worker adds its own downloads in the background, after the page has loaded: a first visit to the lobby then totals 74.5 KB, and to the Pork Barrel Room 182.8 KB. Lite Mode and data saving skip it.
- These are lab numbers from a desktop computer slowed down to act like a phone. INP is a field target and has not been measured with real visitors.
