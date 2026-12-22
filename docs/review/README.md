# Design review

Done on 2026-12-22 by the engineer who built the site. **This is a self-review, so treat it as a first opinion.** Each sheet shows the first screen at 280, 360, 768, 1440, and 2560 pixels wide. Rebuild them with `npm run review:shots`.

## The swap test

*Could a software startup use this layout by changing only the words?* If yes, the page fails.

| Page | Answer | Why |
|---|---|---|
| [Lobby](lobby.png) | No | The coin is a chart. Eleven percent of its ink is left because 11 centavos arrived |
| [Pork Barrel Room](room.png) | No | The folder-coloured strip gets shorter with every deduction, and the scenes follow one coin |
| [Sa Panahon Mo](panahon.png), [with a year](panahon-1998.png) | No | A government form with four boxes, then a ledger with a column for your age |
| [Orasan ng Hustisya](orasan.png) | No | Almost empty except for one number: days without a final decision |
| [Case folder](kaso.png) | No | A folder cover, then one row per person and per charge with stamps |
| [Tricks](paraan.png) | No | The size of each name is the number of cases that used it |
| [Method list](metodo.png), [a memo](memo.png) | No | A memo log, and real memos with PARA SA, MULA SA, and PAKSA |
| [Search](hanap.png) | Closest to failing | An index page is plain by nature. The typed tags (years, "2 sa 6", memo numbers) tie it to the records |
| [Offline](offline.png), [Not found](404.png) | No | The OUT card a records office leaves where a folder was taken |

## The five weakest things, and what changed

1. **At 280 pixels the header took four rows.** It now takes two, tabs included.
2. **In Sa Panahon Mo the button was below the fold on a laptop, and a shared link hid its result.** The headline now yields to the height of the screen, and shared pages use a smaller one.
3. **Search looked like any website.** Each entry now carries its own typed tag.
4. **The offline and not-found pages were empty and generic.** They became the OUT card.
5. **At 2560 pixels the coin was cut off flat, and the lobby headline could split "11" from "sentimo".** Both fixed.

## Found while checking the rest, and fixed

| Problem | Why it mattered |
|---|---|
| In Lite Mode, 4,662 days broke into "4,66" and "2" | A broken number is a different fact |
| If a slow phone jumped past the route scene, the page said ₱1.00 was left instead of ₱0.11 | A wrong fact on screen. It failed 8 times out of 8 |
| At 360 pixels one amount label was squeezed to one letter per line | Unreadable, and no overflow test could see it. There is a test for it now |
| At 200% text, table columns collapsed | The ledger and the letter now rearrange to suit the reader's own text size |
| In dark mode, lines on folders were pale | Low contrast |
| The ink shader froze the page for up to 0.4 seconds, twice, on its first start | On a cheap phone it would be worse. It now runs in a worker, and the page never waits for it |
| The featured case could not be taken down without crashing the build | Safety. It can be now, and a test proves nothing is left behind |

## Keyboard

Walked with real Tab presses at 1280 pixels: 11 pages, 278 stops. Every stop was on screen, had a visible ring, was not covered by anything, and came in reading order. The skip link's ring was cut off at the top, and is fixed.

## Also looked at by eye

Dark mode, Lite Mode, English, Windows-style high contrast (light and dark), and 200% text, all at 360 pixels.

## Still weak

- **Four pages open with a folder-coloured block and a large headline at top left** (room, case, Sa Panahon Mo, tricks). What follows is different on each, but the first glance is similar. The illustrator's work should help most here.
- **There is no paper texture,** because it must come from real scans. See the [art briefs](../art-briefs.md).
- **The room's opening screen on a large monitor is mostly empty colour.** It is deliberate, but an owner may disagree.
- **No visitor has tested any of this.** Watch five people use it on their own phones before launch.
