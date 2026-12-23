# Measurements

Written by `npm run budgets` on 2026-12-23. Chromium at 360 by 740, 4 times slower processor for all timings, median of 3 runs. Sizes are gzip and include response headers.

| What | Measured | Budget | Result |
|---|---|---|---|
| Lobby, whole first load | 59.2 KB | 100.0 KB | pass |
| JavaScript on first load, heaviest page | 21.4 KB | 35.0 KB | pass |
| Fonts on first load, heaviest page | 30.9 KB | 45.0 KB | pass |
| Pork Barrel, read to the end, every tier | 155.6 KB | 350.0 KB | pass |
| Magkano Dapat, read to the end, every tier | 110.9 KB | 350.0 KB | pass |
| Ikaw ang Engineer, read to the end, every tier | 109.2 KB | 350.0 KB | pass |
| Hindi Naitayo, read to the end, every tier | 62.6 KB | 350.0 KB | pass |
| Limot Wrapped, read to the end, every tier | 58.0 KB | 350.0 KB | pass |
| Palusot Bingo, read to the end, every tier | 60.8 KB | 350.0 KB | pass |
| Boses ng Baha, without audio, read to the end, every tier | 65.6 KB | 350.0 KB | pass |
| Bulwagan ng Tapang, read to the end, every tier | 59.0 KB | 350.0 KB | pass |
| Klase, read to the end, every tier | 55.0 KB | 350.0 KB | pass |
| Tanong sa Museo, read to the end, every tier | 87.0 KB | 350.0 KB | pass |
| Town audits, with the list of towns, read to the end, every tier | 76.4 KB | 350.0 KB | pass |
| Pork Barrel, GSAP bundle, loaded after the text | 58.6 KB | 60.0 KB | pass |
| Magkano Dapat, GSAP bundle, loaded after the text | 43.7 KB | 60.0 KB | pass |
| Ikaw ang Engineer, GSAP bundle, loaded after the text | 42.7 KB | 60.0 KB | pass |
| Enhanced tier extra (shader) | 18.1 KB | 75.0 KB | pass |
| LCP / at 1.6 Mbps, 150 ms | 1160 ms | 2500 ms | pass |
| LCP /silid/pork-barrel/ at 1.6 Mbps, 150 ms | 1212 ms | 2500 ms | pass |
| LCP /panahon/ at 1.6 Mbps, 150 ms | 1152 ms | 2500 ms | pass |
| LCP /orasan/ at 1.6 Mbps, 150 ms | 1252 ms | 2500 ms | pass |
| LCP /kaso/binhing-hindi-dumating/ at 1.6 Mbps, 150 ms | 1232 ms | 2500 ms | pass |
| LCP /paraan/ at 1.6 Mbps, 150 ms | 1068 ms | 2500 ms | pass |
| LCP /metodo/ at 1.6 Mbps, 150 ms | 1068 ms | 2500 ms | pass |
| LCP /hanap/ at 1.6 Mbps, 150 ms | 1128 ms | 2500 ms | pass |
| LCP /silid/ at 1.6 Mbps, 150 ms | 1148 ms | 2500 ms | pass |
| LCP /nasaan-na-sila/ at 1.6 Mbps, 150 ms | 1300 ms | 2500 ms | pass |
| LCP /paraan/ghost-project/ at 1.6 Mbps, 150 ms | 1060 ms | 2500 ms | pass |
| LCP /silid/magkano-dapat/ at 1.6 Mbps, 150 ms | 1036 ms | 2500 ms | pass |
| LCP /silid/hindi-naitayo/ at 1.6 Mbps, 150 ms | 1116 ms | 2500 ms | pass |
| LCP /silid/ikaw-ang-engineer/ at 1.6 Mbps, 150 ms | 1032 ms | 2500 ms | pass |
| LCP /silid/limot-wrapped/ at 1.6 Mbps, 150 ms | 1180 ms | 2500 ms | pass |
| LCP /silid/palusot-bingo/ at 1.6 Mbps, 150 ms | 1036 ms | 2500 ms | pass |
| LCP /silid/boses-ng-baha/ at 1.6 Mbps, 150 ms | 1060 ms | 2500 ms | pass |
| LCP /silid/bulwagan-ng-tapang/ at 1.6 Mbps, 150 ms | 1132 ms | 2500 ms | pass |
| LCP /klase/ at 1.6 Mbps, 150 ms | 1180 ms | 2500 ms | pass |
| LCP /tanong/ at 1.6 Mbps, 150 ms | 1120 ms | 2500 ms | pass |
| LCP /bayan/ at 1.6 Mbps, 150 ms | 1308 ms | 2500 ms | pass |
| LCP /bayan/cebu/ at 1.6 Mbps, 150 ms | 1176 ms | 2500 ms | pass |
| LCP / at 400 Kbps, 400 ms | 2092 ms | 4000 ms | pass |
| LCP /silid/pork-barrel/ at 400 Kbps, 400 ms | 2104 ms | 4000 ms | pass |
| LCP /panahon/ at 400 Kbps, 400 ms | 1912 ms | 4000 ms | pass |
| LCP /orasan/ at 400 Kbps, 400 ms | 2164 ms | 4000 ms | pass |
| LCP /kaso/binhing-hindi-dumating/ at 400 Kbps, 400 ms | 2160 ms | 4000 ms | pass |
| LCP /paraan/ at 400 Kbps, 400 ms | 2076 ms | 4000 ms | pass |
| LCP /metodo/ at 400 Kbps, 400 ms | 1920 ms | 4000 ms | pass |
| LCP /hanap/ at 400 Kbps, 400 ms | 2004 ms | 4000 ms | pass |
| LCP /silid/ at 400 Kbps, 400 ms | 2032 ms | 4000 ms | pass |
| LCP /nasaan-na-sila/ at 400 Kbps, 400 ms | 2252 ms | 4000 ms | pass |
| LCP /paraan/ghost-project/ at 400 Kbps, 400 ms | 2112 ms | 4000 ms | pass |
| LCP /silid/magkano-dapat/ at 400 Kbps, 400 ms | 1924 ms | 4000 ms | pass |
| LCP /silid/hindi-naitayo/ at 400 Kbps, 400 ms | 2028 ms | 4000 ms | pass |
| LCP /silid/ikaw-ang-engineer/ at 400 Kbps, 400 ms | 2056 ms | 4000 ms | pass |
| LCP /silid/limot-wrapped/ at 400 Kbps, 400 ms | 2188 ms | 4000 ms | pass |
| LCP /silid/palusot-bingo/ at 400 Kbps, 400 ms | 2036 ms | 4000 ms | pass |
| LCP /silid/boses-ng-baha/ at 400 Kbps, 400 ms | 1976 ms | 4000 ms | pass |
| LCP /silid/bulwagan-ng-tapang/ at 400 Kbps, 400 ms | 2044 ms | 4000 ms | pass |
| LCP /klase/ at 400 Kbps, 400 ms | 2040 ms | 4000 ms | pass |
| LCP /tanong/ at 400 Kbps, 400 ms | 1904 ms | 4000 ms | pass |
| LCP /bayan/ at 400 Kbps, 400 ms | 2304 ms | 4000 ms | pass |
| LCP /bayan/cebu/ at 400 Kbps, 400 ms | 2016 ms | 4000 ms | pass |
| CLS, worst page (/silid/hindi-naitayo/), read to the end | 0.001 | 0.050 | pass |
| Slowest tap in the lab (/silid/magkano-dapat/), a stand-in for INP | 104 ms | 200 ms | pass |

- Heaviest page outside the rooms: /panahon/ 75.2 KB.
- Pork Barrel Room before any motion code: 78.9 KB.
- The offline worker adds its own downloads in the background, after the page has loaded: a first visit to the lobby then totals 91.1 KB, and to the Pork Barrel Room 197.1 KB. Lite Mode and data saving skip it.
- These are lab numbers from a desktop computer slowed down to act like a phone. INP is a field target and has not been measured with real visitors.
