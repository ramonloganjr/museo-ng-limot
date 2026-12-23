# Quality audit

> **This audit is from before the redesign of 2026-12-23.** The fixes and their tests are still in place. What was checked after the redesign is in the [design review](review/README.md).

Done on 2026-12-22 and 23, against the preview build with sample data. It covered the code, all 255 pages, offline use, search, privacy, the release gate, and the GitHub checks.

**Result: 25 problems found, all 25 fixed.** No security hole was found in the site itself. Two of the problems could have left a visitor with a broken page, and one drew the Justice Clock wrongly.

## What was found and fixed

"Test" means a new or stricter automatic test now fails if the problem returns. "Partly" means the shared code is tested, but not every page that uses it. Fourteen of the browser tests were also run without the fixes, and all fourteen failed there, as they should.

### Serious

| # | Problem | Cause | Fix | Test |
|---|---|---|---|---|
| 1 | On a phone with no space left, pages lost their styles | The offline worker waited for its copy to be written, and passed the failure on to the page | The page gets its file first. Keeping a copy is separate, and may fail quietly | Yes |
| 2 | If the phone's storage was broken, pages did not open at all | The worker looked in storage before it asked the network, with nothing to catch an error | A failed look now means "nothing kept", and the network answers | Yes |
| 3 | When a correction did not fit on the phone, the outdated copy stayed | Only the write was tried | The outdated copy is removed, then the new one is tried again | Yes |
| 4 | On the Justice Clock, rows still running were drawn up to 60 pixels off the shared scale of years | Those rows were made wider so that the bar could run off the page, which also stretched their years | Every row has the same width. The part past the edge is drawn separately | Yes |
| 5 | "Erase everything" said nothing was left, but the worker could write again while the page stayed open | The worker lives until the page closes, and did not know it had been told to stop | Without its own first file, which erasing removes, the worker writes nothing | Yes |

### Moderate

| # | Problem | Fix | Test |
|---|---|---|---|
| 6 | After "Erase everything", Lite Mode turned off but its switch still said on | The switch follows the page's real state | Yes |
| 7 | Two quick searches mixed their results | An answer to an older question is thrown away | Yes |
| 8 | Search said "38 pages" and showed 12, with no way to the rest | A "Show more" button, which moves the keyboard to the first new result | Yes |
| 9 | Labels and values were indexed as one word, such as "PETSADisyembre", so neither could be found. There were 155 of these | The index gets a space wherever one element ends and the next begins | Yes |
| 10 | Search results were titled with headings such as "4,663 days, and still no final decision" | Results use the page's name | Yes |
| 11 | Spaces beside highlighted words disappeared | The excerpt is read in one piece | Yes |
| 12 | A phone with its clock set to the past showed negative days | A count never goes below the number printed when the page was built | Yes |
| 13 | Lite Mode chosen in one tab did not reach other open tabs | Open tabs follow the choice | Yes |
| 14 | Screen readers could miss "You are offline" and "Link copied" | The box for the message is always on the page, and only its words change | Yes |
| 15 | A text file or picture opened in a tab was kept as a page, and downloaded again at every update | Only pages are kept as pages | Yes |
| 16 | The build accepted a date in the future, and two rulings on one charge on the same day | Both stop the build | Yes |
| 17 | If the server was busy for one page during an update, the phone called the update finished, and that page stayed outdated until the next release | The update counts as finished only when every page has answered. Otherwise the next visit tries again | Yes |

### Minor

| # | Problem | Fix | Test |
|---|---|---|---|
| 18 | "1 cases in the museum" in the link previews of six shared year pages | One rule for English plurals, used wherever a count can be one | Partly |
| 19 | The Filipino Pork Barrel page counted charges but called them "kaso" (cases) | It says "charge", like the rest of the museum | No |
| 20 | The link to the full case folder was 19 pixels tall on a phone | At least 44 pixels. The test that missed it now covers links that stand alone | Yes |
| 21 | The date in Manila relied on how browsers write Canadian English dates | It is put together from named parts | Partly |
| 22 | Memo headings almost touched the line above, and summaries touched the underline | More space | No |
| 23 | The "no signal" page had no way to try again | A "Try again" button | Yes |
| 24 | No icon for an iPhone home screen. In high contrast, the clock's bars kept their own colour | Both added | No |
| 25 | The test server stopped on a broken address. One function and one style were used by nothing | Fixed, and removed | No |

## How it was checked

| Check | Result |
|---|---|
| Browser tests in Chrome (phone and desktop), Firefox, and WebKit | 453 passed. 5 are skipped on purpose, because another browser runs them |
| Unit tests | 160 passed |
| Release gate tests | 5 passed |
| Every page at 7 widths from 320 to 1920 pixels, with accessibility rules in light and dark | No problem left |
| Size and speed budgets | 59 of 59 passed |
| Lighthouse | 14 pages, three runs each: accessibility and best practices 100, performance 99 to 100 |
| Restore drill | 657 files matched |
| Secrets, types | None found, no errors |
| Package audit | 9 moderate warnings, all from `css-what`. [Accepted for now](decisions/0002-pinned-tools.md), because it runs only during the build |

## Looked at, and left as it is

- **Recordings are checked with the server each time** instead of being kept for long. This costs a little data, but a withdrawn story then disappears at once.
- **A date can still break across two lines.** Joining the month and the day was tried, and at 200% text it split day numbers in half, which is worse.
- **Kept pages have no limit.** All of them together are small, and a visitor can erase them.

## Not checked

- **A real phone.** All tests ran in browsers on a computer. An iPhone and a cheap Android phone should be tried before launch.
- **A person using a screen reader.** The automatic rules pass, but they cannot hear the page.
- **Real visitors, and real traffic.** The site has not been deployed.
- **The Filipino text.** A native editor should still read it.
