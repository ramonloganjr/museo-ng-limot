# Measurements

Written by `npm run budgets` on 2026-12-23. Chromium at 360 by 740, 4 times slower processor for all timings, median of 3 runs. Sizes are gzip and include response headers.

| What | Measured | Budget | Result |
|---|---|---|---|
| Lobby, whole first load | 59.4 KB | 100.0 KB | pass |
| JavaScript on first load, heaviest page | 21.4 KB | 35.0 KB | pass |
| Fonts on first load, heaviest page | 30.9 KB | 45.0 KB | pass |
| Pork Barrel, read to the end, every tier | 155.8 KB | 350.0 KB | pass |
| Magkano Dapat, read to the end, every tier | 111.1 KB | 350.0 KB | pass |
| Ikaw ang Engineer, read to the end, every tier | 109.4 KB | 350.0 KB | pass |
| Hindi Naitayo, read to the end, every tier | 62.7 KB | 350.0 KB | pass |
| Limot Wrapped, read to the end, every tier | 58.3 KB | 350.0 KB | pass |
| Palusot Bingo, read to the end, every tier | 61.0 KB | 350.0 KB | pass |
| Boses ng Baha, without audio, read to the end, every tier | 65.8 KB | 350.0 KB | pass |
| Bulwagan ng Tapang, read to the end, every tier | 59.2 KB | 350.0 KB | pass |
| Klase, read to the end, every tier | 55.2 KB | 350.0 KB | pass |
| Tanong sa Museo, read to the end, every tier | 87.2 KB | 350.0 KB | pass |
| Town audits, with the list of towns, read to the end, every tier | 76.7 KB | 350.0 KB | pass |
| Pork Barrel, GSAP bundle, loaded after the text | 58.6 KB | 60.0 KB | pass |
| Magkano Dapat, GSAP bundle, loaded after the text | 43.7 KB | 60.0 KB | pass |
| Ikaw ang Engineer, GSAP bundle, loaded after the text | 42.7 KB | 60.0 KB | pass |
| Enhanced tier extra (shader) | 18.1 KB | 75.0 KB | pass |
| LCP / at 1.6 Mbps, 150 ms | 1120 ms | 2500 ms | pass |
| LCP /silid/pork-barrel/ at 1.6 Mbps, 150 ms | 1204 ms | 2500 ms | pass |
| LCP /panahon/ at 1.6 Mbps, 150 ms | 1008 ms | 2500 ms | pass |
| LCP /orasan/ at 1.6 Mbps, 150 ms | 1244 ms | 2500 ms | pass |
| LCP /kaso/binhing-hindi-dumating/ at 1.6 Mbps, 150 ms | 1200 ms | 2500 ms | pass |
| LCP /paraan/ at 1.6 Mbps, 150 ms | 1004 ms | 2500 ms | pass |
| LCP /metodo/ at 1.6 Mbps, 150 ms | 964 ms | 2500 ms | pass |
| LCP /hanap/ at 1.6 Mbps, 150 ms | 976 ms | 2500 ms | pass |
| LCP /silid/ at 1.6 Mbps, 150 ms | 1120 ms | 2500 ms | pass |
| LCP /nasaan-na-sila/ at 1.6 Mbps, 150 ms | 1180 ms | 2500 ms | pass |
| LCP /paraan/ghost-project/ at 1.6 Mbps, 150 ms | 1032 ms | 2500 ms | pass |
| LCP /silid/magkano-dapat/ at 1.6 Mbps, 150 ms | 1012 ms | 2500 ms | pass |
| LCP /silid/hindi-naitayo/ at 1.6 Mbps, 150 ms | 1128 ms | 2500 ms | pass |
| LCP /silid/ikaw-ang-engineer/ at 1.6 Mbps, 150 ms | 1012 ms | 2500 ms | pass |
| LCP /silid/limot-wrapped/ at 1.6 Mbps, 150 ms | 1164 ms | 2500 ms | pass |
| LCP /silid/palusot-bingo/ at 1.6 Mbps, 150 ms | 1040 ms | 2500 ms | pass |
| LCP /silid/boses-ng-baha/ at 1.6 Mbps, 150 ms | 1036 ms | 2500 ms | pass |
| LCP /silid/bulwagan-ng-tapang/ at 1.6 Mbps, 150 ms | 1092 ms | 2500 ms | pass |
| LCP /klase/ at 1.6 Mbps, 150 ms | 1136 ms | 2500 ms | pass |
| LCP /tanong/ at 1.6 Mbps, 150 ms | 1036 ms | 2500 ms | pass |
| LCP /bayan/ at 1.6 Mbps, 150 ms | 1196 ms | 2500 ms | pass |
| LCP /bayan/cebu/ at 1.6 Mbps, 150 ms | 1096 ms | 2500 ms | pass |
| LCP / at 400 Kbps, 400 ms | 2040 ms | 4000 ms | pass |
| LCP /silid/pork-barrel/ at 400 Kbps, 400 ms | 2056 ms | 4000 ms | pass |
| LCP /panahon/ at 400 Kbps, 400 ms | 1876 ms | 4000 ms | pass |
| LCP /orasan/ at 400 Kbps, 400 ms | 2096 ms | 4000 ms | pass |
| LCP /kaso/binhing-hindi-dumating/ at 400 Kbps, 400 ms | 2088 ms | 4000 ms | pass |
| LCP /paraan/ at 400 Kbps, 400 ms | 2032 ms | 4000 ms | pass |
| LCP /metodo/ at 400 Kbps, 400 ms | 1888 ms | 4000 ms | pass |
| LCP /hanap/ at 400 Kbps, 400 ms | 1928 ms | 4000 ms | pass |
| LCP /silid/ at 400 Kbps, 400 ms | 1972 ms | 4000 ms | pass |
| LCP /nasaan-na-sila/ at 400 Kbps, 400 ms | 2136 ms | 4000 ms | pass |
| LCP /paraan/ghost-project/ at 400 Kbps, 400 ms | 2016 ms | 4000 ms | pass |
| LCP /silid/magkano-dapat/ at 400 Kbps, 400 ms | 2024 ms | 4000 ms | pass |
| LCP /silid/hindi-naitayo/ at 400 Kbps, 400 ms | 2052 ms | 4000 ms | pass |
| LCP /silid/ikaw-ang-engineer/ at 400 Kbps, 400 ms | 2032 ms | 4000 ms | pass |
| LCP /silid/limot-wrapped/ at 400 Kbps, 400 ms | 2124 ms | 4000 ms | pass |
| LCP /silid/palusot-bingo/ at 400 Kbps, 400 ms | 2048 ms | 4000 ms | pass |
| LCP /silid/boses-ng-baha/ at 400 Kbps, 400 ms | 2032 ms | 4000 ms | pass |
| LCP /silid/bulwagan-ng-tapang/ at 400 Kbps, 400 ms | 2080 ms | 4000 ms | pass |
| LCP /klase/ at 400 Kbps, 400 ms | 2004 ms | 4000 ms | pass |
| LCP /tanong/ at 400 Kbps, 400 ms | 1880 ms | 4000 ms | pass |
| LCP /bayan/ at 400 Kbps, 400 ms | 2224 ms | 4000 ms | pass |
| LCP /bayan/cebu/ at 400 Kbps, 400 ms | 1964 ms | 4000 ms | pass |
| CLS, worst page (/silid/hindi-naitayo/), read to the end | 0.001 | 0.050 | pass |
| Slowest tap in the lab (/silid/magkano-dapat/), a stand-in for INP | 80 ms | 200 ms | pass |

- Heaviest page outside the rooms: /panahon/ 75.4 KB.
- Pork Barrel Room before any motion code: 79.1 KB.
- The offline worker adds its own downloads in the background, after the page has loaded: a first visit to the lobby then totals 91.2 KB, and to the Pork Barrel Room 197.3 KB. Lite Mode and data saving skip it.
- These are lab numbers from a desktop computer slowed down to act like a phone. INP is a field target and has not been measured with real visitors.
