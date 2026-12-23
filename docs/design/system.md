# The design system

How the museum looks and behaves, and where to change it. [Decision 0005](../decisions/0005-one-quiet-system.md) explains why it is built this way, and [decision 0006](../decisions/0006-blue-two-themes-real-records.md) explains the blue, the two schemes, and the logo.

## Five rules

1. **One loud thing per page.** Usually a number, a drawing, or a single button. Everything else stays quiet.
2. **The record comes first.** If a decoration and a fact want the same space, the fact gets it.
3. **Never tell people something with colour alone.** Always add a word, an icon, or a shape.
4. **Make it work with no script first,** at 360 pixels wide. Then add the rest.
5. **Use a part that exists** before drawing a new one.

## Where things live

| File | What it holds |
|---|---|
| `src/styles/tokens.css` | Every value: type, space, corners, motion, and each colour in light and dark |
| `src/styles/base.css` | Plain HTML: headings, links, focus rings, and the page column |
| `src/styles/parts.css` | Shared parts: buttons, cards, rows, fold-outs, statuses, forms, tables |
| `src/styles/frame.css` | The top bar, the tabs, the footer, the appearance sheet, and the two labels |
| `src/styles/print.css` | How any page looks on paper |
| `src/styles/<page>.css` | Only what one room needs, such as the river or the bingo card |
| `src/art/icons.ts` | Every icon, named by what it means |
| `src/components/` | Logo, appearance, page head, icon, coin, legal status, sources, and the five-minute action |
| `branding/` | The official logo files. The site uses them as they are |

Share cards read their colours from `tokens.css` too, so one edit changes everything.

## Type

One family, **Inter**, in weights 400 to 700. Use a token, not a size of your own.

| Token | Use it for | Size |
|---|---|---|
| `--type-hero` | The one big line in the lobby or at the start of a room | 40 to 84 px |
| `--type-title` | The page title | 34 to 56 px |
| `--type-head` | A section heading | 26 to 36 px |
| `--type-sub` | A heading inside a section | 20 to 23 px |
| `--type-lede` | The first sentence under a title | 19 to 22 px |
| `--type-strong`, `--type-body` | A label, and reading text | 17 px |
| `--type-small`, `--type-note` | Details, and the smallest print | 15 and 13 px |
| `--figure-xs` to `--figure-l` | Numbers, from an amount in a list to the one figure of a scene | 20 to 88 px |

- Sizes are in `rem`, so they follow the reader's own text setting. Lines stay near 62 characters.
- A number or word that is itself the picture, such as the clock or a calendar leaf, is fitted to its own box instead. So are the tab labels and the bingo squares.
- A word longer than its column breaks, and an amount never does. Give a long amount a limit in `cqi`, so it shrinks to fit.
- **A heading never breaks a word.** When a reader on a phone enlarges the text, the four headline sizes stop growing where the longest word still fits: at 17.5, 14.8, 11.2, and 10.6 percent of the screen's width. Inside a card, set the limit in `cqi`. A test checks every heading, fold-out label, legal status, and audit opinion at 200%.
- **Leave a small word 10% of room.** The same text is not equally long everywhere: Linux, as GitHub runs it, sets a letter up to about half a pixel wider than Windows. A test makes every letter that much wider, adds 2%, and expects each word to stay whole. With text at 200%, it expects the same of every headline.
- The font file holds only the characters in `scripts/glyphs.ts`. A new character needs `npm run fonts`, and the build stops if one is missing.
- Lite Mode downloads no font and uses the phone's own.

## Colour

| Token | Light | Dark | Use it for |
|---|---|---|---|
| `--canvas` | `#f4f7fb` | `#0b1018` | The page |
| `--fill` | `#ffffff` | `#151c27` | Cards |
| `--fill-2` | `#e0e8f2` | `#232d3b` | The quiet button, and a box inside a card |
| `--raised` | `#ffffff` | `#1e2734` | What lies on top of everything, such as the appearance sheet |
| `--ink`, `--ink-2` | `#0f1d2e`, `#475769` | `#ebf1f8`, `#a9b6c6` | Text, and quieter text |
| `--edge` | `#6c7b8b` | `#7d8c9e` | The outline of a field |
| `--accent` | `#0064e0` | `#1469eb` | The main button, under white text |
| `--link` | `#0057c7` | `#6db1ff` | Links, and what the records show |
| `--tint` | `#e4efff` | `#11294c` | The one place where the visitor is asked to act |
| `--warn` | `#c9182b` | `#c9182b` | The sample label, under white text. Nothing else |
| `--caution`, `--alert` | `#704600`, `#b8172a` | `#ffcf70`, `#ff9a9f` | A note that needs care, and a mistake in a form |

Text needs a contrast of at least 4.5 to 1, and outlines need 3 to 1. A unit test checks every pair in each scheme, and the browser tests check the finished pages.

In light mode `--fill` and `--raised` are both white, so a `--raised` box inside a card cannot be seen. Use `--fill-2` there.

**In drawings,** blue is the money that is still there, or what should be. Black is the piece that was taken, or what was paid. Grey is already gone.

**Legal statuses have no colour.** Each has its own word, icon, and frame, all at the same size.

**Audit opinions** are small tiles with a letter: U, Q, A, D, or a dash. The letter carries the meaning, and the shade only helps the eye.

## Light and dark

The visitor chooses **System** (Auto in Filipino), **Light**, or **Dark** in the top bar.

| To do this | Do it like this |
|---|---|
| Add a colour | Write both values on one line in `tokens.css`: `--name: var(--day, #light) var(--night, #dark);` |
| Use a colour | Use the token. Never write a colour in a page, and never ask `prefers-color-scheme` outside `tokens.css` |
| Keep a sheet white in both schemes, such as a quiz | Add the class `paper` |
| Draw outside the stylesheet, such as in WebGL | Read the token, and read it again on the `museo:theme` event |

- With no choice, the page follows the device, even while it is open. Nothing is stored then.
- A choice is kept on the phone and applied before the first paint. It also works when the browser refuses to store anything, for that page.
- Paper is always light. In high contrast mode the system picks the colours.
- A browser test compares every element of every page: light must look the same whether the device or the visitor chose it, and so must dark.

## The logo

`<Logo />` shows the right file from `branding/` for the ground it stands on. Do not redraw, recolour, stretch, or crop it. Where the name does not fit, `<Logo narrow />` shows the icon alone.

## The two labels

| Label | When |
|---|---|
| **SAMPLE DATA**, white on red | Any page or share card with invented records. The words may not change |
| **TOTOONG REKORD**, white card | Real records, while other pages still hold samples. It goes away with the last sample |

The build stops if a page carries both.

## Space, corners, and depth

- Space goes in steps of 4 pixels, from `--s1` to `--s16`. `--section` separates sections, `--gutter` is the edge of the page, and `--pad-s` to `--pad-l` are the insides of boxes.
- **Space beside words follows the screen, not the reader's text size.** `--gutter` and the `--pad` tokens do this. A side margin in plain `rem` doubles with 200% text and takes the room the words need. The same goes for an indent, a number badge, and the icon of a list item, so each has a limit in `vw`.
- Corners go from `--r-s` for a small tile to `--r-xl` for a panel. Buttons are pills.
- Cards lie on the page with `--lift`, and what floats above them has `--lift-2`. In light mode these are soft shadows. In dark mode they are thin edges, because a shadow cannot be seen there.
- Gradients are few and quiet: `--wash` at the top of a page, the deep blue sheets, the featured room, and the card that leads to the real records. Do not add one to a button or behind small text.
- Only the top bar and the phone's tab bar are see-through. At the very top of a page the top bar has no ground at all, and it takes one as the page passes under it. On a page too short to scroll it never needs one. Where a browser cannot do that, the bar and the label above it have the same ground from the start. The blur is one token, `--frost`, and it is `none` wherever the glass is solid: in Lite Mode, with more contrast, and with less transparency.
- A tile that stands in the wash is `--raised`. A tint on the same tint cannot be seen.

## Icons

All of them come from [Lucide](https://lucide.dev), with one stroke weight at every size.

```astro
<Icon name="acquitted" />
```

- Ask by meaning, such as `acquitted`, `save`, or `back`. The shape behind the name is chosen once, in `src/art/icons.ts`.
- An icon sits beside a word. The search button is the one exception, and screen readers still hear its word.
- Never draw an arrow or a tick with borders. Browsers round a border down to whole pixels, so it comes out thinner than the icons beside it. A unit test looks for this.
- No emoji, and no second icon set.

## Parts

| Class | What it is |
|---|---|
| `.btn`, `.btn--quiet` | The main button, one per view, and the quiet ones |
| `.go`, `.open` | A link on its own line, and a heading that opens a page. End each with one icon, right after the last word. The styles keep the two together |
| `.card`, `.group`, `.row` | A box, a list in a box, and one line of it |
| `<Drawer>`, `.source` | A fold-out, and the source inside one. The component adds the arrow and the words for screen readers |
| `.stamp`, `.finality` | A legal status, and whether it can still change |
| `.pick`, `.field`, `.wrong` | A choice, a text field, and a clear error |
| `.panel`, `.plate` | Where the visitor is asked to act, and a coloured sheet |
| `.part`, `.part--split` | A section, and one with its heading at the side |
| `.remark`, `.promise` | A note set apart, and a promise about privacy |
| `<Look>`, `<Logo>` | The appearance setting, and the logo |

A typical page:

```astro
<Base lang={lang} path="/paraan/" title={title} description={description} tab="tricks">
  <PageHead lang={lang} title={title} lede={lede} back={null} />
  <section class="part part--split" aria-labelledby="bakit">
    <h2 id="bakit">…</h2>
    <div class="prose">…</div>
  </section>
  <FiveMinutes id="ombudsman-info" lang={lang} />
</Base>
```

## Touch, keyboard, and screens

- Everything you can press is at least 44 by 44 pixels, even when it looks smaller.
- Focus is a 3-pixel ring on every control, and a pinned bar never covers it.
- The top bar stays in view while it fits on one line. With much larger text it needs two, so it scrolls away, and it comes back when the keyboard reaches it. For anything that sticks or scrolls into place, use `--pin`, the height the bar really covers, and not `--bar`.
- The five tabs sit at the bottom below 900 pixels, and in the top bar above that. The current one has a line as well as a colour.
- Nothing scrolls sideways from 280 pixels up, or with text at 200%.
- Inside a page, every layout asks `@container page (min-width: …)` how many of the reader's own letters fit across, not `@media` how wide the screen is. Large text then gets the narrow layout, even on a wide screen. A unit test keeps it that way. The two bars belong to the screen, so they use `@media`, and so does the Pork Barrel story, because its script shares the breakpoint. Paper always gets the plain layout.

## Motion

| Level | Who gets it | What moves |
|---|---|---|
| **Core** | Lite Mode, reduced motion, or no script | No scenes load, and the page is complete. In Lite Mode and with reduced motion, nothing moves at all |
| **Full** | Most phones and computers | Drawings follow the scroll, and buttons answer in `--fast` or `--calm` |
| **Enhanced** | Strong devices | The coin in the Pork Barrel Room gets an ink effect |

Motion must explain something, such as money leaving or water rising. It never plays by itself for show, never takes over the scroll, and never hides text while it loads.

## Paper

`print.css` handles every page. Buttons and tabs are left out, sources are open, and web addresses are printed. A charge is never cut away from its result. Printing in the middle of an animation gives the finished drawing, so the numbers are always right.

Every size of paper gets the same plain layout. No title is left alone at the end of a sheet, and no label is parted from its amount. Where two columns save paper, as on the receipts and the tricks, the page's own style file says so.

## Before you call it done

1. `npm run build:preview`, then `npm run test:e2e`. This checks contrast, target sizes, words cut off or pushed off the screen, large text, the keyboard, and paper.
2. `npm run budgets`, if you added a script, a font, or an image.
3. `npm run review:shots`, then **look at the pictures.** Tools do not see that something is ugly.
