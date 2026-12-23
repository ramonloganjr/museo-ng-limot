# Design review

A review of the redesign, done on 2026-12-23 by the engineer who built it. **This is a self-review, so treat it as a first opinion.** The rules behind the design are in the [design system](../design/system.md), and the reasons are in [decision 0005](../decisions/0005-one-quiet-system.md).

Each sheet shows the first screen at 280, 360, 768, 1440, and 2560 pixels wide. Rebuild them with `npm run review:shots`. The earlier reviews, with the old look, are in the history at commit `76cade9`.

## Page by page

*The swap test: could a software startup use this page by changing only the words?* The owner asked for a calmer and more familiar look, so a few plain pages now come close. They are marked honestly.

| Page | What you see first | Swap test |
|---|---|---|
| [Lobby](lobby.png) | A coin with 11 percent of its ink left, because 11 centavos arrived | Passes |
| [Pork Barrel Room](room.png) | The same coin, then a bar that gets shorter with every deduction | Passes |
| [Ikaw ang Engineer](engineer.png), [an ending](engineer-wakas.png) | A cut through the river, to scale. The dashed line is the wall that was paid for | Passes |
| [Magkano Dapat?](magkano.png) | A price to guess. The slider and both bars share one scale | Passes |
| [Ang Hindi Naitayo](hindi-naitayo.png) | A blueprint with one floor per case, drawn from the sum printed under it | Passes |
| [Boses ng Baha](boses.png) | A title standing in water. The surface is the loudness of the recording | Passes |
| [Bulwagan ng Tapang](tapang.png) | One verb, and under it the work itself: 118 time cards, one by one | Passes |
| [Palusot Bingo](bingo.png) | The card, ready to punch | Passes |
| [Limot Wrapped](wrapped.png) | A tear-off calendar. The cover shows the day the count stopped | Passes |
| [Orasan ng Hustisya](orasan.png) | One number: days without a final decision | Passes |
| [Sa Panahon Mo](panahon.png), [with a year](panahon-1998.png) | A birth year to fill in, then a book with a column for your age | Passes |
| [Case](kaso.png) | One row per person and per charge, each with its own result | Passes |
| [Tricks](paraan.png), [one trick](paraan-ghost.png) | A diagram of how the money leaves | Passes |
| [Nasaan Na Sila?](nasaan.png) | A filtered list. The statuses tie it to the records | Close |
| [Directory](silid.png) | A list of rooms with one icon each | Close |
| [Klase](klase.png), [a lesson](aralin.png), [a quiz](pagsusulit.png) | Lessons by length, and a sheet made for paper | Close |
| [Tanong sa Museo](tanong.png) | A question box. What it answers, and what it refuses, is its own | Close |
| [Metodo](metodo.png), [a memo](memo.png), [search](hanap.png), [offline](offline.png), [not found](404.png) | Plain pages, on purpose | Close |

## Found while checking, and fixed

| Problem | Why it mattered |
|---|---|
| Printing the Pork Barrel Room halfway through its map said ₱1.00 was left, beside a finished journey | A false sum on paper. Every printed drawing is the finished one now, and a test checks it |
| With text at 200%, the receipt in the same room cut off its amounts | The card hid what did not fit, so no test saw it. The tests now look for words that are cut off, on every page, with every fold-out open |
| Until the font arrived, eight pages with text at 200% were wider than the screen | Slow phones wait longest for the font. The tests now cover that moment too |
| Margins grew with the reader's text, and took the room the words needed | At 200%, short words and amounts broke in two. Margins now follow the screen |
| On tablets, the note that explains an amount was squeezed in beside it | "Not proven yet" has to be easy to read |
| On a folded phone, the numbers on the river's ruler fell outside the picture | The ruler is what makes the drawing a chart |
| On paper, closed fold-outs lay over the text, and buttons were printed | A teacher could not hand it out. The Pork Barrel Room also went from 18 sheets of A4 to 13 |
| On paper, Tanong announced all of its answers, with nothing under the heading | A sheet should not promise what it does not hold. Only the drawers you open are printed, and with none open the heading stays off too |
| Case pages did not mark any tab as the current one | Visitors could not tell where they were |
| The current tab was marked by colour, and by letters only slightly heavier | Some people cannot tell those two colours apart. It has a line now, and high contrast mode keeps it |
| The arrow on every fold-out was thinner than the icons beside it | It was drawn with borders, and browsers round those down. It now comes from the same icon set as the rest |
| On folding phones, the top bar broke into two lines | It took twice the room on the smallest screens. A test now walks through more than 100 widths |
| With larger text, the top bar covered the link that the keyboard was on | People who use a keyboard lost their place. The bar now scrolls away when it needs two lines |
| With text at 200% on a tablet, cards stayed in two columns, and words broke | Every page now asks how many letters fit, not how wide the screen is |
| Saving a room showed nothing until it was done, and waited forever if the phone refused | On weak signal it looked broken. It now answers at once, and offers another try |
| In browsers that cannot save pages, such as the ones inside some apps, there was a hole where the button goes | The gap is gone. The rest of the page is the same |

## How it was checked

- **By eye:** these 27 sheets, dark mode, Lite Mode, high contrast, 200% text, and printed pages.
- **By tests, on every page:** contrast, target sizes, sideways scrolling, and words that are cut off or broken, from 280 to 3840 pixels.
- **By keyboard:** the whole walk is a test. Every stop is visible, in order, and never hidden behind a bar.
- **In three browsers:** all tests in Chromium, and the main paths in Firefox and in WebKit, the engine Safari uses.

## Still weak

- **No visitor has tested any of this.** Watch five people use it on their own phones before launch.
- **Nobody has used it with a screen reader, or on a real iPhone.** Only tools checked the structure, and WebKit on Windows is not Safari on a phone. It cannot play the recordings at all.
- **Rooms are harder to tell apart at first glance than before.** The drawings have to carry that, and they are still [placeholders made by code](../art-briefs.md).
- **Nasaan Na Sila is long:** many screens for only six cases. With fifty cases it will need pages.
- **Limot Wrapped has little to say with six cases.**
- **Tanong declines more than a visitor may like.** It prefers silence to a guess. Real questions from real people should be added to it.
- **The three recordings are sounds made by a computer.** The room has no weight until a person speaks in it.
- **The Filipino was written by the engineer.** A native editor should read it aloud, above all the story, the bingo lines, and the refusals in Tanong. A teacher should try the quizzes.
