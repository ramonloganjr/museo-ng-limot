# Phase 1 plan

> **The look was replaced on 2026-12-23.** Where this plan describes layouts, type, or colours, read the [design system](design/system.md) instead. The reasons are in [decision 0005](decisions/0005-one-quiet-system.md).

**Goal.** In 60 seconds a first-time visitor learns one true thing they can repeat. In 5 minutes they can recognise one trick.

## Site map

Filipino lives at the root. The full English version mirrors it under `/en/`.

| Path | Page |
|---|---|
| `/` | Lobby: one sourced fact, one action, three ways in |
| `/silid/pork-barrel/` | Pork Barrel Room, seven scenes and one five-minute action |
| `/panahon/` | Sa Panahon Mo. `/panahon/1998/` exists only as a share link with its own card |
| `/orasan/` | Orasan ng Hustisya |
| `/paraan/` | Tricks index (the "by trick" way in, not the Phase 2 Playbook) |
| `/kaso/<slug>/` | Case folder: outcomes per person and per charge, amounts, sources |
| `/metodo/` | Inclusion, amounts, corrections, right of reply, dataset, privacy |
| `/hanap/`, `/offline/`, `404` | Support pages |

## Data flow

`content/*.json` → Zod schemas → cross-reference checks → **release gate** → derived facts (status, clocks, totals) → static HTML, share cards, CSV/JSON → header and size checks → `dist/`.

No derived fact is typed by hand. A legal status comes from outcomes, a clock from filing and finality dates, a torn piece of the peso from an amount record.

## Main risks

| Risk | Answer |
|---|---|
| A sample or unreviewed record goes public | Gate runs inside the build, so it cannot be skipped. An approval is tied to a hash of the record, so an edit voids it |
| A person is reduced to one label | No field for it exists. Status is stored per charge only |
| A birth year leaks | It never enters a URL, request, or log. The visitor sees it in a link only if they choose to share |
| Slow phone, weak signal | Every page is finished HTML first. GSAP comes after the text, WebGL after idle |
| Looks like a template | Layout comes from the data: paper width is the balance, coin pieces are the amounts |
| Legal exposure | Flagged for a Philippine lawyer. Nothing here is legal clearance |

## Tasks

1. Three design directions, critique, choice
2. Schemas, validation, gate, fictional sample set, tokens, fonts, CI
3. Scene 1 complete: Core, then GSAP, then ink shader
4. Scenes 2 to 7, lobby
5. Sa Panahon Mo, Orasan, case folders, tricks, method pages
6. Offline, Lite Mode, share cards, dataset, headers
7. Tests, budgets, screenshots, self-review, docs. Then stop.

## Assumptions

- No source files were supplied, so all people, places, cases, and amounts are fictional and labelled SAMPLE DATA. **`npm run build` is meant to fail today.** `npm run build:preview` makes the labelled, no-index version.
- Two things are real because I opened the source: the PSA consumer price index, and the links to official channels.
- "Case status" means publishing status (`draft` or `published`). The legal state is computed.
- No party or administration field is stored, so the site cannot be sorted into a scoreboard. Decade coverage is published instead.
- Every legal stamp uses the same red and size. Shape, icon, and words tell them apart, so red never means guilty.
- Illustrations are labelled placeholders until a Filipino illustrator draws them.
- Nothing is deployed, pushed, or published without the owner's go-ahead.
