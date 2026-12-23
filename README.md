<picture>
  <source media="(prefers-color-scheme: dark)" srcset="branding/museo-logo_dark-background.svg">
  <img src="branding/museo-logo_light-background.svg" alt="Museo ng Limot" width="380">
</picture>

# Museo ng Limot

**The Museum of Forgetting.** An online museum of documented corruption in the Philippines, built so that people remember. Filipino first, with a full English version.

*An initiative of **Ramon Logan Jr.***

[![License: MIT](https://img.shields.io/badge/License-MIT-0F1D2E)](LICENSE)
![Status: preview](https://img.shields.io/badge/Status-Preview_with_sample_data-0064E0)
![Languages: Filipino and English](https://img.shields.io/badge/Languages-Filipino_%7C_English-0064E0)
![Accessibility target: WCAG 2.2 AA](https://img.shields.io/badge/Target-WCAG_2.2_AA-0064E0)

![The museum lobby. A headline says that out of every peso, only 11 centavos reached the fields. Below it is a large coin with 11 percent of its ink left.](docs/images/lobby.png)

> [!IMPORTANT]
> **This is a preview.** The cases are fictional, with every person, place, and amount in them, and they are labelled SAMPLE DATA. Only the [town audits](#real-public-records) are real, and they are labelled TOTOONG REKORD. The site has not been published, and a Philippine lawyer has not reviewed it yet.

## Contents

[About](#about) · [What is inside](#what-is-inside) · [Real public records](#real-public-records) · [Tech stack](#tech-stack) · [How it works](#how-it-works) · [Get started](#get-started) · [Quality](#quality) · [Security](#security) · [Contributing](#contributing) · [Documents](#documents) · [License](#license)

## About

Corruption cases last for years, and people forget them. Museo ng Limot turns court rulings, official audits, and public records into rooms that anyone can walk through on a cheap phone with a weak signal.

It follows a few firm rules:

- **Nothing is invented.** Every fact needs a source, with a page or paragraph.
- **Nobody carries a single label.** Results are recorded per person and per charge. An acquittal is shown as large as a conviction.
- **Every party and administration is treated the same,** by one published set of criteria.
- **Private people are protected.** Only public officials and people formally charged are named.
- **Visitors are not tracked.** There are no accounts, cookies, ads, or analytics.

This project does not accept tips or accusations. Each room links to an official channel instead.

## What is inside

![Four rooms on a phone: a price to guess, the story of an auditor who kept asking, a title standing in flood water, and, in dark mode, a box for questions.](docs/images/rooms.png)

| Room | What a visitor does there | Path |
|---|---|---|
| **Lobby** | Learns one sourced fact and picks a way in | `/` |
| **Ang Silid ng Pork Barrel** | Follows one peso through seven scenes | `/silid/pork-barrel/` |
| **Ikaw ang Engineer** | Plays a fictional engineer who is handed an envelope | `/silid/ikaw-ang-engineer/` |
| **Magkano Dapat?** | Guesses a fair price, then opens the receipt | `/silid/magkano-dapat/` |
| **Ang Hindi Naitayo** | Sees what the money in each case could have built | `/silid/hindi-naitayo/` |
| **Boses ng Baha** | Listens to short recordings, or reads every word | `/silid/boses-ng-baha/` |
| **Bulwagan ng Tapang** | Meets people who counted, spoke, and wrote | `/silid/bulwagan-ng-tapang/` |
| **Palusot Bingo** | Punches an excuse, and gets the question to ask next | `/silid/palusot-bingo/` |
| **Limot Wrapped** | Tears off the year, one number per page | `/silid/limot-wrapped/` |
| **Nasaan Na Sila?** | Looks up the result of every charge | `/nasaan-na-sila/` |
| **Sa Panahon Mo** | Enters a birth year and sees the cases of that lifetime | `/panahon/` |
| **Orasan ng Hustisya** | Sees how long each case has waited for a final decision | `/orasan/` |
| **Mga Paraan** | Learns the signs of a trick, and what to ask | `/paraan/` |
| **Klase sa museo** | Takes a lesson, a one-page quiz, and an offline pack | `/klase/` |
| **Tanong sa Museo** | Asks a question, and gets only sentences printed in the museum | `/tanong/` |
| **Kumusta ang audit ng bayan mo?** | Types a town, and sees what COA said about its books each year | `/bayan/` |
| **Metodo** | Checks the criteria, corrections, right of reply, data, and privacy | `/metodo/` |

The English version is at the same address under `/en/`. Every page follows the device's light or dark setting, and visitors can choose their own in the top bar.

## Real public records

![The town audits on a phone: Siquijor typed into the search box, its opinions from 2017 to 2025 with a page of COA's report for each, and, in dark mode, a chart of all the years and the two sources.](docs/images/bayan.png)

*Kumusta ang audit ng bayan mo?* shows the opinion of the Commission on Audit (COA) on the books of 1,724 provinces, cities, and towns, from 2017 to 2025. Each one links to its page in COA's report.

| | |
|---|---|
| **Official record** | COA, [Annual Financial Report on Local Government, Volume II](https://www.coa.gov.ph/reports/annual-financial-reports/) |
| **Open dataset** | [COA Annual Financial Reports, by BetterGov.PH](https://data.bettergov.ph/datasets/45), CC0 1.0, updated 2026-12-03. It is not official, and COA does not endorse it |
| **How it is checked** | A second program reads the same reports. An opinion is shown only when both readings agree: 14,766 of 15,013 rows |
| **When it is fetched** | Only when an editor runs `npm run data:audits`. The site and its visitors never call an outside service |

An opinion is about the books. It is not a finding of corruption, and a good one does not prove there was none. [Decision 0006](docs/decisions/0006-blue-two-themes-real-records.md) explains why this dataset came in, and why the others on the portal did not.

## Tech stack

| Area | Tools |
|---|---|
| **Site** | ![Astro](https://img.shields.io/badge/Astro_7-BC52EE?logo=astro&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript_6-3178C6?logo=typescript&logoColor=white) ![MDX](https://img.shields.io/badge/MDX-0F1D2E?logo=mdx&logoColor=white) ![HTML5](https://img.shields.io/badge/HTML-E34F26?logo=html5&logoColor=white) ![CSS](https://img.shields.io/badge/CSS-663399?logo=css&logoColor=white) |
| **Interaction** | ![Preact](https://img.shields.io/badge/Preact_11-673AB8?logo=preact&logoColor=white) ![GSAP](https://img.shields.io/badge/GSAP_3-0B7A2B?logo=gsap&logoColor=white) ![WebGL with OGL](https://img.shields.io/badge/WebGL_with_OGL-990000?logo=webgl&logoColor=white) ![Service worker](https://img.shields.io/badge/Offline_pages-5A0FC8?logo=pwa&logoColor=white) |
| **Design** | ![Inter](https://img.shields.io/badge/Inter-0F1D2E) ![Lucide](https://img.shields.io/badge/Lucide_icons-C53030?logo=lucide&logoColor=white) |
| **Data and search** | ![Zod](https://img.shields.io/badge/Zod_4-3068B7?logo=zod&logoColor=white) ![JSON](https://img.shields.io/badge/JSON_records-0F1D2E?logo=json&logoColor=white) ![Pagefind](https://img.shields.io/badge/Pagefind-0F1D2E?logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAyNCAyNCcgZmlsbD0nbm9uZScgc3Ryb2tlPSd3aGl0ZScgc3Ryb2tlLXdpZHRoPSczJz48Y2lyY2xlIGN4PScxMCcgY3k9JzEwJyByPSc3Jy8%2BPHBhdGggZD0nTTE1IDE1bDcgNycvPjwvc3ZnPg%3D%3D) |
| **Images** | ![SVG](https://img.shields.io/badge/SVG-8A5200?logo=svg&logoColor=white) ![sharp](https://img.shields.io/badge/sharp-3F7A00?logo=sharp&logoColor=white) ![resvg](https://img.shields.io/badge/resvg-0F1D2E?logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAyNCAyNCcgZmlsbD0nbm9uZScgc3Ryb2tlPSd3aGl0ZScgc3Ryb2tlLXdpZHRoPSczJz48cmVjdCB4PScyJyB5PSc0JyB3aWR0aD0nMjAnIGhlaWdodD0nMTYnLz48cGF0aCBkPSdNMyAxOGw2LTcgNSA1IDMtMyA0IDQnLz48L3N2Zz4%3D) |
| **Testing** | ![Vitest](https://img.shields.io/badge/Vitest_5-4B7A10?logo=vitest&logoColor=white) ![Playwright](https://img.shields.io/badge/Playwright-0F1D2E?logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAyNCAyNCcgZmlsbD0nbm9uZScgc3Ryb2tlPSd3aGl0ZScgc3Ryb2tlLXdpZHRoPSczJz48cmVjdCB4PScyJyB5PSczJyB3aWR0aD0nMjAnIGhlaWdodD0nMTgnLz48cGF0aCBkPSdNMiA4aDIwTTEwIDExdjdsNi0zLjUwMHonLz48L3N2Zz4%3D) ![axe-core](https://img.shields.io/badge/axe--core-0F1D2E?logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAyNCAyNCcgZmlsbD0nbm9uZScgc3Ryb2tlPSd3aGl0ZScgc3Ryb2tlLXdpZHRoPSczJz48Y2lyY2xlIGN4PScxMicgY3k9JzQnIHI9JzInLz48cGF0aCBkPSdNMyA5aDE4TTEyIDl2Nk0xMiAxNWwtNCA3TTEyIDE1bDQgNycvPjwvc3ZnPg%3D%3D) ![Lighthouse](https://img.shields.io/badge/Lighthouse-C5221F?logo=lighthouse&logoColor=white) |
| **Tooling** | ![Node.js](https://img.shields.io/badge/Node.js_24-3C7A34?logo=nodedotjs&logoColor=white) ![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?logo=githubactions&logoColor=white) ![Dependabot](https://img.shields.io/badge/Dependabot-025E8C?logo=dependabot&logoColor=white) |
| **Hosting (planned)** | ![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers_static_assets-B34700?logo=cloudflareworkers&logoColor=white) |

Every package is pinned to an exact version. The reasons are in the [decision records](docs/decisions/).

## How it works

The site is a folder of finished files. There is no server code, database, login, or upload form. Records pass through a series of checks, and a failed check stops the build.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"lineColor": "#6c7b8b", "edgeLabelBackground": "#f4f7fb", "textColor": "#0f1d2e", "nodeTextColor": "#0f1d2e"}, "flowchart": {"wrappingWidth": 420, "rankSpacing": 32, "nodeSpacing": 60}}}%%
flowchart TD
  R["<b>1. Records</b><br/>Rulings, audits, and their sources"]
  V["<b>2. Check the facts</b><br/>Valid, sourced, and consistent"]
  G["<b>3. Release gate</b><br/>Real records only, two approvals each"]
  P["<b>4. Build the pages</b><br/>Two languages, share cards, dataset, class pack"]
  C["<b>5. Check the pages</b><br/>Links, labels, and security policy"]
  S["<b>6. Static site</b><br/>Saved pages open again with no signal"]
  X["<b>The build stops</b><br/>and lists every reason"]

  R --> V
  V -->|"passes"| G
  G -->|"passes"| P
  P --> C
  C -->|"passes"| S
  V -.->|"fails"| X
  G -.->|"fails"| X
  C -.->|"fails"| X

  classDef step fill:#e4efff,stroke:#0064e0,color:#0f1d2e
  classDef gate fill:#0064e0,stroke:#0064e0,color:#ffffff
  classDef stop fill:#ffffff,stroke:#0f1d2e,color:#0f1d2e,stroke-width:3px
  class R,P,S step
  class V,G,C gate
  class X stop
```

A preview build skips only the release gate, so sample records can be shown with their label.

**No result is typed by hand.** A status is worked out from rulings, a clock from dates, and a piece of the peso from an amount.

**Tanong sa Museo is not an AI model.** It finds sentences that are already printed in the museum. The page exists only when it passes its test, which includes attempts to make it accuse someone.

### Three levels, one page

Everyone gets the complete text first. Movement is added only when the device can handle it.

| Level | Who gets it | What it adds |
|---|---|---|
| **Core** | Everyone, including Lite Mode, reduced motion, and no JavaScript | All text, sources, and still drawings |
| **Full** | Phones and computers that can run it | Animated scenes, loaded after the text |
| **Enhanced** | Strong devices only | An ink effect on the coin, dropped if it slows down |

### Project structure

```text
branding/        The official logo files, used as they are
content/         Every published fact, plus the method memos
src/
  data/          Schemas, the release gate, and rules for status, clocks, and totals
  ask/           Tanong sa Museo: its cards, matching, and test
  integrations/  Checks and the classroom pack, run inside every build
  motion/        The Full and Enhanced levels
  pages/         One file per kind of page
  components/, layouts/, styles/, art/, cards/, i18n/, scripts/, sw/
tests/           Unit, release, and browser tests
scripts/         Tools for editors and maintainers
docs/            Guides, decisions, measurements, and reviews
```

## Get started

You need **Node.js 24**. Run these from the project folder.

```powershell
npm ci
```

```powershell
npm run dev
```

To see the site as visitors will, with its real security headers:

```powershell
npm run build:preview
```

```powershell
npm run serve
```

> [!NOTE]
> `npm run build` is the production build. **It fails today, and it should.** It refuses sample records, records without two approvals, and a missing reply address.

<details>
<summary><strong>All commands</strong></summary>

| Command | What it does |
|---|---|
| `npm run check` | Checks types and templates |
| `npm test` | Runs the unit tests |
| `npm run test:release` | Runs the real production build, and proves that it refuses and opens correctly |
| `npm run test:e2e` | Runs the browser tests on the built preview. Run `build:preview` first |
| `npm run budgets` | Measures size and speed, and rewrites [docs/measurements.md](docs/measurements.md) |
| `npm run lighthouse` | Runs Lighthouse on sixteen pages. Set `CHROME_PATH` if Chrome is not installed |
| `npm run review:hash` | Lists every record, its hash, and the approvals it still needs |
| `npm run voice -- <id>` | Measures a recording: length, hash, and loudness |
| `npm run archive` | Packs the finished site. Add `-- drill` to restore it and check every file |
| `npm run secrets` | Looks for passwords and keys before you commit |
| `npm run review:shots` | Takes screenshots at five widths, into [docs/review](docs/review/README.md) |
| `npm run fonts` | Rebuilds the fonts |
| `npm run licenses` | Rebuilds the third-party license file |
| `npm run data:cpi` | Rebuilds the price index |
| `npm run data:audits` | Reads COA's opinions on each town again, and compares two readings. Add `-- --sample 20` to print rows to check by hand |

The browser tests need their browsers once: `npx playwright install chromium firefox webkit`.

</details>

## Quality

Lab measurements from 2026-12-23, on a computer slowed down to act like a cheap phone. The full list is in [docs/measurements.md](docs/measurements.md).

| What | Measured | Limit |
|---|---|---|
| First visit to the lobby | 59 KB | 100 KB |
| JavaScript on first load, heaviest page | 21 KB | 35 KB |
| Main content visible at 400 Kbps, slowest page | 2.2 s | 4.0 s |
| Layout shift, worst page | 0.001 | 0.050 |
| Lighthouse accessibility, 16 pages | 100 | 100 |

The automatic checks also cover the keyboard, 200% text, high contrast, reduced motion, no JavaScript, and widths from 280 pixels. **Not tested yet:** a real iPhone, a person using a screen reader, and real visitors. The [quality audit](docs/qa-audit.md) and the [design review](docs/review/README.md) list what was found and fixed.

## Security

- **Small target.** Static files only, with a strict content security policy, no third-party scripts, and the standard security headers.
- **Reviewed content.** A record needs two approvals tied to its exact text. Changing one letter cancels them.
- **Careful supply chain.** Exact versions, no install scripts, a secret scan, and a package audit on every change and every week. CodeQL starts once the repository is public, because GitHub charges for it on private ones.
- **Recovery.** Each release can be packed, restored, and checked file by file.

**Found a vulnerability? Please do not open a public issue.** Follow the [security policy](SECURITY.md). The [threat model](docs/threat-model.md) says what is built, and what still needs the owner.

## Contributing

Developers, Filipino editors, illustrators, teachers, and accessibility testers are welcome. Start with the [contribution guide](CONTRIBUTING.md).

1. Open an issue for anything larger than a small fix.
2. Create a branch, and keep the change small.
3. Run `npm run check`, `npm test`, and `npm run secrets`.
4. Open a pull request that says what you tested.

**Never post an accusation, a tip, or private details about a real person** in an issue or a pull request. Real records are not accepted until a lawyer has reviewed the approach.

## Documents

| For | Read |
|---|---|
| **Editors** | [Editor guide](docs/editor-guide.md): add, review, correct, and publish a record |
| **Maintainers** | [Deployment guide](docs/deployment.md), [threat model](docs/threat-model.md), [decision records](docs/decisions/) |
| **Designers** | [Design system](docs/design/system.md), [design review with screenshots](docs/review/README.md), [art briefs](docs/art-briefs.md), and the [first directions](docs/design/directions.md) |
| **Anyone curious** | Plans for [Phase 1](docs/plan.md), [Phase 2](docs/plan-phase-2.md), and [Phase 3](docs/plan-phase-3.md) |

## License

Released under the [MIT License](LICENSE). Copyright © 2026 Ramon Logan Jr.

It covers the code, documents, and sample dataset made for this project. It does **not** cover:

- **Packages and fonts by others.** Each keeps its own terms, listed in [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt). GSAP is free to use here, but it is not open source.
- **Documents that records cite,** such as rulings, audits, and news reports. They belong to their owners.
- **The town audits.** They come from COA's reports and from BetterGov.PH's table, which is CC0.
- **Future recordings and artwork by other people.** Those follow the written agreement with each person.
