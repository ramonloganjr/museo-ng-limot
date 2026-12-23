# 0005. One quiet system instead of a new look per room

Date: 2026-12-23

The owner asked for a full redesign: clean and minimal, one professional icon set, type in the spirit of Apple's SF Pro, one palette, reusable parts, and restrained motion. This note says what that replaced and why.

## Where it differs from the build prompt

Section 5 of the build prompt asked for a different layout in every room, condensed headlines, folder and paper colours, and **no** soft rounded cards or glass. The owner's later request asks for close to the opposite, so for **looks** the later request wins.

Everything else in the prompt still stands and was tested again: the content rules, the release gate, speed limits, security, accessibility, and the rule that every page works with no script.

## What was wrong before

| Found in the audit | What it caused |
|---|---|
| No type scale. About 25 headline sizes were set by hand | Every page was tuned on its own, and none matched |
| Colours typed into styles, drawings, and share cards | One change of blue meant many edits |
| Seven button styles and four kinds of fold-out | The same action looked different in each room |
| Icons drawn by hand in several stroke widths, and none in the navigation | Pages were harder to scan |
| Search was only in the footer, and the tabs scrolled away | People had to go back to the top to move on |
| One explanation layout written again in seven files | Fixes had to be made seven times |

## Decisions

| Choice | Why |
|---|---|
| **One loud thing, and everything around it quiet** | The coin with 89 percent of its ink gone is what people remember. It only works if nothing else shouts |
| **Inter, not SF Pro** | Apple's licence limits SF Pro to designs for its own platforms. Inter is open, close in spirit, and has its own headline shapes. In Lite Mode each phone uses its own system font, so an iPhone shows SF Pro anyway |
| **One blue and a few greys** | Blue means money that is still there, or something you can press. Black means the piece that was taken. No other colour carries meaning in a drawing |
| **Legal statuses have no colour of their own** | They differ by word, icon, and frame. Green for one and red for another would be a verdict before the reader has read it |
| **Lucide for every icon, written into the page** | One set, one stroke width. Only the shapes in use are built in, so no icon code reaches a phone |
| **Icons are named by meaning, not by shape** | `Icon name="acquitted"` always gives the same picture, and changing it is one edit |
| **Five labelled tabs: at the bottom on a phone, at the top on a wide screen** | Thumbs reach the bottom. An icon alone would have to be guessed |
| **Glass only on the two bars** | It shows that the page continues behind them. Browsers that cannot blur get a solid bar |
| **Depth from flat greys, not shadows** | Shadows cost paint time on cheap phones and disappear in dark mode |
| **No tooltips, pop-ups, or menus** | The site has none and needs none. They are hard to use by touch and by keyboard |
| **Margins follow the screen, and letters follow the reader** | With text at 200%, margins that grew too left so little room that short words and amounts broke in two |
| **Layouts count letters, not pixels** | With text at 200%, a tablet still got two columns, and words broke. Each page now asks how many of the reader's letters fit across it |
| **A stylesheet for paper** | Teachers print. Sources open, cards become lines, and a moving scene prints its finished state, so no sheet can show a sum that is not true |

## New packages

Both are pinned, and neither adds code to a page.

| Package | Licence | Used for |
|---|---|---|
| `lucide` 1.96.0 | ISC | The icon shapes |
| `@fontsource-variable/inter` 5.3.2 | OFL-1.1 | The font, cut down to the letters the site uses |

The Apple design notes the owner pointed to were read as a reference. Nothing was copied from them, because the text in them belongs to Apple.

## What this costs

- **Rooms look more alike.** The old rooms were easier to tell apart in the first second. Now the content has to do that work.
- **It leans on the coin.** Until an illustrator draws it, the most important picture on the site is made by code.
- **Two artist's jobs fell away.** The paper scans and the service window are no longer needed. The [art briefs](../art-briefs.md) list the seven drawings that are.
- **The first design is gone from the code.** It is kept in the history, at commit `76cade9`.
