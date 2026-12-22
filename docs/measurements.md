# Measurements

Written by `npm run budgets` on 2026-12-22. Chromium at 360 by 740, 4 times slower processor for all timings, median of 3 runs. Sizes are gzip and include response headers.

| What | Measured | Budget | Result |
|---|---|---|---|
| Lobby, whole first load | 58.2 KB | 100.0 KB | pass |
| JavaScript on first load, heaviest page | 20.1 KB | 35.0 KB | pass |
| Fonts on first load, heaviest page | 44.1 KB | 45.0 KB | pass |
| Pork Barrel, read to the end, every tier | 156.9 KB | 350.0 KB | pass |
| Magkano Dapat, read to the end, every tier | 112.2 KB | 350.0 KB | pass |
| Ikaw ang Engineer, read to the end, every tier | 110.5 KB | 350.0 KB | pass |
| Hindi Naitayo, read to the end, every tier | 64.1 KB | 350.0 KB | pass |
| Limot Wrapped, read to the end, every tier | 59.6 KB | 350.0 KB | pass |
| Palusot Bingo, read to the end, every tier | 55.0 KB | 350.0 KB | pass |
| Boses ng Baha, without audio, read to the end, every tier | 67.2 KB | 350.0 KB | pass |
| Bulwagan ng Tapang, read to the end, every tier | 53.5 KB | 350.0 KB | pass |
| Klase, read to the end, every tier | 49.6 KB | 350.0 KB | pass |
| Tanong sa Museo, read to the end, every tier | 86.2 KB | 350.0 KB | pass |
| Pork Barrel, GSAP bundle, loaded after the text | 58.6 KB | 60.0 KB | pass |
| Magkano Dapat, GSAP bundle, loaded after the text | 43.7 KB | 60.0 KB | pass |
| Ikaw ang Engineer, GSAP bundle, loaded after the text | 42.7 KB | 60.0 KB | pass |
| Enhanced tier extra (shader) | 18.0 KB | 75.0 KB | pass |
| LCP / at 1.6 Mbps, 150 ms | 1068 ms | 2500 ms | pass |
| LCP /silid/pork-barrel/ at 1.6 Mbps, 150 ms | 1316 ms | 2500 ms | pass |
| LCP /panahon/ at 1.6 Mbps, 150 ms | 1092 ms | 2500 ms | pass |
| LCP /orasan/ at 1.6 Mbps, 150 ms | 1128 ms | 2500 ms | pass |
| LCP /kaso/binhing-hindi-dumating/ at 1.6 Mbps, 150 ms | 1144 ms | 2500 ms | pass |
| LCP /paraan/ at 1.6 Mbps, 150 ms | 1104 ms | 2500 ms | pass |
| LCP /metodo/ at 1.6 Mbps, 150 ms | 964 ms | 2500 ms | pass |
| LCP /hanap/ at 1.6 Mbps, 150 ms | 1004 ms | 2500 ms | pass |
| LCP /silid/ at 1.6 Mbps, 150 ms | 928 ms | 2500 ms | pass |
| LCP /nasaan-na-sila/ at 1.6 Mbps, 150 ms | 1184 ms | 2500 ms | pass |
| LCP /paraan/ghost-project/ at 1.6 Mbps, 150 ms | 1080 ms | 2500 ms | pass |
| LCP /silid/magkano-dapat/ at 1.6 Mbps, 150 ms | 1044 ms | 2500 ms | pass |
| LCP /silid/hindi-naitayo/ at 1.6 Mbps, 150 ms | 1120 ms | 2500 ms | pass |
| LCP /silid/ikaw-ang-engineer/ at 1.6 Mbps, 150 ms | 1040 ms | 2500 ms | pass |
| LCP /silid/limot-wrapped/ at 1.6 Mbps, 150 ms | 1156 ms | 2500 ms | pass |
| LCP /silid/palusot-bingo/ at 1.6 Mbps, 150 ms | 972 ms | 2500 ms | pass |
| LCP /silid/boses-ng-baha/ at 1.6 Mbps, 150 ms | 1096 ms | 2500 ms | pass |
| LCP /silid/bulwagan-ng-tapang/ at 1.6 Mbps, 150 ms | 1152 ms | 2500 ms | pass |
| LCP /klase/ at 1.6 Mbps, 150 ms | 1072 ms | 2500 ms | pass |
| LCP /tanong/ at 1.6 Mbps, 150 ms | 1056 ms | 2500 ms | pass |
| LCP / at 400 Kbps, 400 ms | 1764 ms | 4000 ms | pass |
| LCP /silid/pork-barrel/ at 400 Kbps, 400 ms | 2100 ms | 4000 ms | pass |
| LCP /panahon/ at 400 Kbps, 400 ms | 1892 ms | 4000 ms | pass |
| LCP /orasan/ at 400 Kbps, 400 ms | 1900 ms | 4000 ms | pass |
| LCP /kaso/binhing-hindi-dumating/ at 400 Kbps, 400 ms | 1960 ms | 4000 ms | pass |
| LCP /paraan/ at 400 Kbps, 400 ms | 1904 ms | 4000 ms | pass |
| LCP /metodo/ at 400 Kbps, 400 ms | 1724 ms | 4000 ms | pass |
| LCP /hanap/ at 400 Kbps, 400 ms | 1796 ms | 4000 ms | pass |
| LCP /silid/ at 400 Kbps, 400 ms | 1696 ms | 4000 ms | pass |
| LCP /nasaan-na-sila/ at 400 Kbps, 400 ms | 2004 ms | 4000 ms | pass |
| LCP /paraan/ghost-project/ at 400 Kbps, 400 ms | 1904 ms | 4000 ms | pass |
| LCP /silid/magkano-dapat/ at 400 Kbps, 400 ms | 1856 ms | 4000 ms | pass |
| LCP /silid/hindi-naitayo/ at 400 Kbps, 400 ms | 1904 ms | 4000 ms | pass |
| LCP /silid/ikaw-ang-engineer/ at 400 Kbps, 400 ms | 1872 ms | 4000 ms | pass |
| LCP /silid/limot-wrapped/ at 400 Kbps, 400 ms | 1928 ms | 4000 ms | pass |
| LCP /silid/palusot-bingo/ at 400 Kbps, 400 ms | 1820 ms | 4000 ms | pass |
| LCP /silid/boses-ng-baha/ at 400 Kbps, 400 ms | 1904 ms | 4000 ms | pass |
| LCP /silid/bulwagan-ng-tapang/ at 400 Kbps, 400 ms | 1924 ms | 4000 ms | pass |
| LCP /klase/ at 400 Kbps, 400 ms | 1840 ms | 4000 ms | pass |
| LCP /tanong/ at 400 Kbps, 400 ms | 1740 ms | 4000 ms | pass |
| CLS, worst page (/silid/palusot-bingo/), read to the end | 0.017 | 0.050 | pass |
| Slowest tap in the lab, a stand-in for INP | 136 ms | 200 ms | pass |

- Heaviest page outside the rooms: /panahon/ 76.4 KB.
- Pork Barrel Room before any motion code: 80.3 KB.
- The offline worker adds its own downloads in the background, after the page has loaded: a first visit to the lobby then totals 76.7 KB, and to the Pork Barrel Room 185.2 KB. Lite Mode and data saving skip it.
- These are lab numbers from a desktop computer slowed down to act like a phone. INP is a field target and has not been measured with real visitors.
