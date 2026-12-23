# Design review

A review of the redesign, the blue look, and the town audits, done on 2026-12-23 by the engineer who built them. **This is a self-review, so treat it as a first opinion.** The rules behind the design are in the [design system](../design/system.md), and the reasons are in decisions [0005](../decisions/0005-one-quiet-system.md) and [0006](../decisions/0006-blue-two-themes-real-records.md).

Each sheet shows the first screen at 280, 360, 768, 1440, and 2560 pixels wide. Rebuild them with `npm run review:shots`. The earlier reviews are in the history: the first look at commit `76cade9`, and the one before the blue at `fbe3711`.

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
| [Town audits](bayan.png), [one province](bayan-cebu.png) | A box for the name of your town, then nine years of audit opinions as letters | Passes |
| [Tanong sa Museo](tanong.png) | A question box. What it answers, and what it refuses, is its own | Close |
| [Metodo](metodo.png), [a memo](memo.png), [search](hanap.png), [offline](offline.png), [not found](404.png) | Plain pages, on purpose | Close |

Eight pages are here in dark mode too: [lobby](lobby-dark.png), [Pork Barrel Room](room-dark.png), [a case](kaso-dark.png), [town audits](bayan-dark.png), [one province](bayan-cebu-dark.png), [a trick](paraan-ghost-dark.png), [Boses ng Baha](boses-dark.png), and [Tanong](tanong-dark.png).

## Found while checking, and fixed

| Problem | Why it mattered |
|---|---|
| On tablets and desktops, the letters of the town audits were 8 pixels wide instead of 20 | Nobody could read the years there. A test now compares them with the key, on every width |
| At the top of a page, the bar was a stripe of a stronger blue | Its glass changed the blue behind it. In Firefox, and with reduced motion, the label above it was a second stripe. Quiz pages had one under the bar, and pages too short to scroll kept theirs. Label, bar, and page now share one ground |
| With text at 200% on a phone, long words in headings broke in two: "11 sentim", and under it "o lang" | The first line of the museum was hard to read for the people who need large text most. Headlines now stop growing where their longest word still fits, and a test checks every heading, status, and audit opinion |
| The frame around "Napawalang-sala" became an egg with large text, and cut into the words | An acquittal must be as easy to read as a charge. The frame keeps its own shape and stays clear of the words |
| On a folded phone, "Dumating" and "Lighthouse" broke in two, and "pahina 267" took two lines | The columns beside them were wider than what they hold. A test now checks every word on every page at that size |
| On Linux, "administrasyon" broke in two on the bingo card, and two headings in a table came close | Linux sets small words up to 5% longer than Windows, and that left them little or no room. GitHub's own test runs found them. The tests now make letters that much wider on every other computer. That way they found three more tight words, and three headlines that only just fit at 200%. All of them have room now |
| On some widths, the arrow at the end of a link dropped to a line of its own | It pointed at nothing. A test now looks for that on every page |
| The icons of the "not found" and "offline" pages almost vanished into the blue at the top | Those pages have little else to show. The tile behind the icon is white now, and grey in the dark |
| With a phone held sideways, the top bar took three lines, and the appearance menu hung off the left edge | Nobody on a small phone could have used the setting. A test now opens it on short and narrow screens |
| Between 417 and 440 pixels wide, the top bar broke into two lines | The new logo is wider than the old name. The long labels now start a little later |
| Town pages scrolled sideways, and words broke, with text at 200% | Nine tiles in a row do not shrink by themselves. They do now, and the year table stacks |
| Over the dark water in Boses ng Baha, the words on the tab bar were too pale | The bar is see-through. Its glass is thicker now, and the contrast is right over every band |
| In high contrast mode, the key of the audit chart had no colours, and some cards had two frames | The chart could not be read there. It can now |
| On paper, the key of the audit chart was blank, and town rows were as tall as buttons | Nobody taps on paper. The rows closed up, and a town stays on one sheet |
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

- **By eye:** these 37 sheets, all 51 kinds of page in light and dark, Lite Mode, high contrast, 200% text, and printed pages.
- **By tests, on every page:** contrast, target sizes, sideways scrolling, and words that are cut off or broken, from 280 to 3840 pixels. The birth years and the provinces are two templates printed many times, so seven of those pages stand for the rest. All 168 province pages were checked once as well.
- **By comparing:** on every kind of page, light looks the same whether the device or the visitor chose it, and so does dark.
- **By keyboard:** the whole walk is a test. Every stop is visible, in order, and never hidden behind a bar.
- **In three browsers:** all tests in Chromium, and the main paths in Firefox and in WebKit, the engine Safari uses.

## Still weak

- **No visitor has tested any of this.** Watch five people use it on their own phones before launch.
- **Nobody has used it with a screen reader, or on a real iPhone.** Only tools checked the structure, and WebKit on Windows is not Safari on a phone. It cannot play the recordings at all, and it draws every variable font thin, even Microsoft's own. So nobody has seen how heavy the headings look on an iPhone.
- **Rooms are harder to tell apart at first glance than before.** The drawings have to carry that, and they are still [placeholders made by code](../art-briefs.md).
- **In the lobby, the red label says that everything is fictional, above one card with real records.** The owner asked to keep its words, so the card says TOTOONG REKORD itself. The conflict ends when the samples go.
- **No auditor has read how the museum explains an audit opinion.** One should, before launch.
- **Nasaan Na Sila is long:** many screens for only six cases. With fifty cases it will need pages.
- **Limot Wrapped has little to say with six cases.**
- **With text at 200% on a small phone, a few long words in the text still break in two,** above all in the bingo squares. Nothing is lost, but it is not pretty.
- **Tanong declines more than a visitor may like.** It prefers silence to a guess. Real questions from real people should be added to it.
- **The three recordings are sounds made by a computer.** The room has no weight until a person speaks in it.
- **The Filipino was written by the engineer.** A native editor should read it aloud, above all the story, the bingo lines, and the refusals in Tanong. A teacher should try the quizzes.
