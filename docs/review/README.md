# Design review

Phase 1 pages first, then the [Phase 2 rooms](#phase-2-rooms) and the [Phase 3 rooms](#phase-3-rooms).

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

# Phase 2 rooms

Also a self-review, on 2026-12-22.

## The swap test

| Page | Answer | Why |
|---|---|---|
| [Directory of rooms](silid.png) | No | A drawer of folders, each tab in its own place. It would fail without the folder tabs |
| [One trick](paraan-ghost.png) | No | A diagram of the trick, then each sign beside the question to ask |
| [Ikaw ang Engineer](engineer.png), [an ending](engineer-wakas.png) | No | A cut through the river, to scale. The dashed line is the wall that was paid for |
| [Magkano Dapat?](magkano.png) | No | Receipts on a rail. The ruler on each one is also the scale of the two bars |
| [Ang Hindi Naitayo](hindi-naitayo.png) | No | A blueprint with one floor per case, drawn from the sum printed under it |
| [Nasaan Na Sila?](nasaan.png) | Closest to failing | It is a filtered list. The stamps, and the tally that no filter can hide, tie it to the records |

## Found while checking, and fixed

| Problem | Why it mattered |
|---|---|
| **Sa Panahon Mo had no five-minute action,** since Phase 1 | The brief asks for one in every room. A test now checks every room |
| The Unbuilt Wing counted an amount that was only charged | It drew buildings from money nobody has proven missing. Only court and audit amounts count now |
| "6 times the fair price" was really 5.97 | A rounded figure now says "about" |
| In high contrast, the trick diagram was white on white | It could not be read at all. The Unbuilt Wing had the same problem on light themes |
| In the story, "Skip to content" closed the open page and went back to page one | A keyboard user lost their place |
| The Pork Barrel animation bundle grew to 61.4 KB when rooms began to share code | Over the 60 KB budget. It is 58.5 KB now |
| Three links on the Playbook index were 35 pixels tall | Too small for a thumb. They are at least 44 now |
| Magkano Dapat scrolled sideways with 200% text | One long price pushed the page wide |

## How it was checked

Each new room was run with no script, in Lite Mode, with reduced motion, in dark mode, in high contrast, at 200% text, and at 280 to 3840 pixels wide. The keyboard test walks 14 pages with real Tab presses. The story test follows every road to every ending, with and without a script. **No screen reader was used by a person.** The structure was checked by tools only.

## Still weak

- **Every room opens with a very large headline at top left.** The colour and what follows differ, but the first second feels alike.
- **On a laptop, the first choice in Ikaw ang Engineer is below the fold.** The river fills the first screen. Later pages open on the picture and the text together.
- **Nasaan Na Sila is long:** about ten screens with only six cases. With fifty cases it will need pages, or a list that starts closed.
- **The Filipino was written by the engineer.** A native editor should read it aloud, above all the story.
- **The river, the houses, and the diagrams are placeholders** drawn by code. See the [art briefs](../art-briefs.md).

# Phase 3 rooms

Also a self-review, on 2026-12-22.

## The swap test

| Page | Answer | Why |
|---|---|---|
| [Limot Wrapped](wrapped.png) | No | A tear-off wall calendar with a bound edge. The cover shows the day the count stopped |
| [Palusot Bingo](bingo.png) | No | The page is the card, ruled from edge to edge. A mark is a hole, and the folder shows through it |
| [Boses ng Baha](boses.png) | No | The title stands in the water, and the surface of the water is the loudness of the recording |
| [Bulwagan ng Tapang](tapang.png) | No | One verb fills the wall. Under it hangs the work itself: 118 time cards, one by one |
| [Klase](klase.png), [a lesson](aralin.png) | Closest to failing | A ruled schedule is a common shape. The minutes, the quiz, and the key tie it to a classroom, but an artist could take it further |
| [A quiz](pagsusulit.png) | No | A sheet of paper on a manila desk, with lines for a name and section |
| [Tanong sa Museo](tanong.png) | No | A government service window: glass, speaking holes, a slot, and a slip to hand over |

## Found while checking, and fixed

| Problem | Why it mattered |
|---|---|
| The part of the Boses ng Baha title under water had a contrast of 1.5 to 1 | Large text needs 3 to 1. The tools could not see it, because the water is a drawing on top of the words. A test now measures the pixels |
| In high contrast, the water covered the same title, and "Pakinggan" had no border | It did not look like a button |
| In Lite Mode, the big verb in the Hall of Courage and the Tanong title ran off the page | Lite Mode has no narrow font, so words are wider there |
| At 200% text, Klase and Palusot Bingo scrolled sideways, and one name in the search list was squeezed to a letter per line | Readers who need large text lost words |
| Tanong answered "when" with "how much" for some questions, and pinned a word like "charges" to a person | Found by its own test. A wrong answer with a citation looks true |
| 25 of the lines Tanong could say were not printed on the page it cited | A citation must lead to the sentence |
| Long questions were cut off in the slip | A visitor could not see what they had written |

## How it was checked

As in Phase 2, and also: every quiz and key printed to one sheet of A4 and Letter; the pack opened from a folder with no connection in three browsers; saved recordings played with no signal, and gone when the room is removed; every winning line in Bingo with no script. Tanong answered several batches of questions it had never seen. None led to an accusation or a link that does not exist.

## Still weak

- **Tanong declines more than a visitor may like.** It prefers silence to a guess. Real questions from real people should be added to it.
- **Nobody has heard the recordings on an iPhone.** The Safari engine used for testing cannot play MP3.
- **The three sounds are made by a computer** and are only there to prove the room. The room has no weight until a person speaks in it.
- **Limot Wrapped has little to say with six cases.** It will feel thin until there are more.
- **The quizzes were not tried by a teacher or a class,** and are not matched to official learning standards.
- **The Filipino was written by the engineer.** The Palusot Bingo lines and the Tanong refusals need a native editor most, because tone matters there.
