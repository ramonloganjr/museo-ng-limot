# 0006. A blue identity, a choice of light or dark, and the first real records

Date: 2026-12-23

The owner asked for an appearance setting, a modern blue identity in the spirit of Meta's, a red sample label, the official logo, and useful open data from BetterGov.PH. This note says what was decided, and what was left out on purpose.

For **looks**, this request wins over [decision 0005](0005-one-quiet-system.md) and section 5 of the build prompt where they differ. The content rules, the release gate, the speed limits, security, and accessibility did not change.

## Looks

| Choice | Why |
|---|---|
| **One blue, on cool white and deep navy** | The blue family is close to Meta's. The layouts, icons, and drawings are the museum's own |
| **White cards with a soft shadow, and a breath of blue at the top of each page** | It gives order without lines everywhere. In the dark a shadow cannot be seen, so a thin edge does its work. Gradients stay few and quiet: the top of a page, the deep blue sheets, the featured room, and the card that leads to the real records |
| **Blue still means "what the records show"** | It stands for money that is still there. Black is the piece that was taken, and grey is already gone. Legal statuses still have no colour |
| **Red has one job on the site: a warning that something is not real** | The sample label is strong red with white text, in its old words. A form error uses a red of its own |
| **System, Light, or Dark, in a small sheet beside the language button** | Three radio buttons, so arrow keys and screen readers already know them. Decision 0005 allowed no menus. This is the one exception, because a setting that is used once should not take a permanent place in the bar |
| **Both schemes are written on one line of the stylesheet** | `var(--day, …) var(--night, …)`. Both values are read and changed together, and the unit tests check the contrast of each pair in both |
| **A kept choice is applied before the first paint** | A short script in the page head does it, so the page never flashes. It is allowed by its hash, like every script written into a page |
| **Paper is always light** | Nobody should print a page of navy |

### The logo

The files in `branding/` are used exactly as they were given: one for light grounds, one for dark, and the icon alone where the name does not fit. Nothing is redrawn or recoloured. The app icon and the share cards are cut from the same files. A test compares what the site serves with the originals, byte for byte.

## Data

The portal lists 45 datasets. Each entry was weighed against one question: **what could a visitor do with this here, that they cannot do now?**

| Dataset | Decision |
|---|---|
| **COA Annual Financial Reports** (no. 45) | **Used.** The audit opinion on the books of each province, city, and town. It is official, local, and easy to act on, and the museum already teaches people to ask for audits |
| The same, audit findings | Left out. 40,487 passages of legal text, some of which may name people. Each would need the two reviews that any record needs |
| Flood control projects (no. 2) and DPWH projects (no. 19) | Left out. A list of projects shows no wrongdoing, and beside corruption cases it would look like an accusation |
| Officials' salaries (no. 44), political dynasties (no. 3), Congress and politicians (nos. 4 and 6), elections (no. 25) | Left out. They would put names, families, and parties next to cases that have nothing to do with them. The museum does not rank people |
| PhilGEPS (no. 5) and budgets (nos. 1 and 27) | Left out for now. Prices would suit Magkano Dapat, but a fair price needs a matching official document for the same item and year, and these do not give one |
| Legal documents (no. 24) | Left out. It is a converted copy, and the museum cites the court's own document |
| Maps, places, transport, weather, taxes, debt, statistics | Left out. No exhibit asks for them |

### How the opinions get in

1. An editor runs `npm run data:audits`. It downloads the open table and COA's nine yearly reports, 2017 to 2025.
2. A second program, written here, reads the same reports on its own.
3. An opinion goes in only when both readings agree on the place, the page, and the word. That is 14,766 of 15,013 printed rows. The rest show "Hindi nagtugma" with the page number, or "Hindi nakita".
4. The result is one file, `content/reference/audits.json`. It needs two approvals like any record, and the release gate stops without them.

**The site never calls BetterGov.PH or COA.** Not when it is built, and not from a visitor's phone. So an outage or a changed table there cannot break or alter a page here, and nobody outside learns which town a visitor looked up. The price is that an editor has to run the command when a new report comes out.

The **official record** and the **open dataset** made from it are always named apart, with their dates, licence, and links.

### What the second reading caught

These are examples from the version of 2026-12-03. The report prints one thing, and the table says another.

| Report | What the table did |
|---|---|
| 2017, page 225 | Two towns of Romblon were merged into "Concepcion Corcuera", marked Unmodified. The report prints Disclaimer for Concepcion |
| 2020, page 589 | Madalum and Madamba sit inside a row marked Unmodified. The report prints Disclaimer |
| 2019, page 12 | Blank rows took the opinion of the next town |
| 2017 to 2025 | 1,297 of 15,000 rows have no place code, 47 places appear twice in one year, and some towns of Palawan are filed under other provinces |

This is normal for tables read from PDFs, and it is why one reading is not enough. **BetterGov.PH has not been told yet.** That is for the owner to decide.

### What it does not say

- An opinion is about the books. It is **not** a finding of corruption, and Unmodified does not prove there was none. The page, the town pages, and Tanong all say so.
- There is no ranking, map, or score. The only chart counts opinions per year for the whole country.
- COA's own copies could not be compared with the ones linked here, because COA's site refuses automated visits. The page says this too.
- The meanings are our own words, after paragraphs 5 and 7 to 9 of the auditing standard ISA 705. An auditor should read them before launch.

## What this costs

- **The site is bigger to build:** 425 pages instead of 255. A visitor still downloads only the pages they open.
- **The lobby is a little heavier:** 59 KB instead of 50 on the first visit. The limit is 100.
- **Real and sample records now live side by side.** The labels keep them apart, and the build stops if one page carries both.
- **The class pack grew to 1.5 MB,** because it holds every province for schools without a signal.
- **A new report needs an editor,** and sometimes a new line in `scripts/audits-places.ts` when COA spells a town differently.
