# Museo ng Limot

An online museum of documented corruption in the Philippines. Filipino first, with a full English version.

**Status: Phase 1, preview only.** Every person, place, case, and amount in it is fictional and labelled SAMPLE DATA. Nothing has been published.

| Page | What a visitor does there |
|---|---|
| `/` | Learns one sourced fact and picks a way in |
| `/silid/pork-barrel/` | Follows one peso through seven scenes, then does one five-minute action |
| `/panahon/` | Enters a birth year and sees the cases of their lifetime. The year never leaves the phone |
| `/orasan/` | Sees how many days each case has waited for a final decision |
| `/paraan/`, `/kaso/<slug>/`, `/hanap/` | Browses by trick, opens a case folder, searches |
| `/metodo/` | Checks how the museum works: criteria, amounts, corrections, right of reply, data, privacy |

The English version is the same address under `/en/`.

## Run it

You need Node 24 (22.23.4 or newer works).

```powershell
npm ci
```

```powershell
npm run dev
```

To see it as visitors will, with the real security headers, build and serve the finished files:

```powershell
npm run build:preview
```

```powershell
npm run serve
```

`npm run build` is the production build. **It fails today, and it should:** it refuses sample records, records without two approvals, and a missing reply address. See the [editor guide](docs/editor-guide.md).

## Commands

| Command | What it does |
|---|---|
| `npm run check` | Types and templates |
| `npm test` | Unit tests: legal status, amounts, Manila dates, the release gate |
| `npm run test:release` | Runs the real production build and proves it refuses and opens correctly |
| `npm run test:e2e` | Browser tests on the built preview. Run `build:preview` first |
| `npm run budgets` | Measures size and speed, and rewrites [docs/measurements.md](docs/measurements.md) |
| `npm run lighthouse` | Lighthouse on four pages. Set `CHROME_PATH` if Chrome is not installed |
| `npm run review:hash` | Lists every record, its hash, and the approvals it still needs |
| `npm run archive` | Packs the finished site. Add `-- drill` to restore it and check every file |
| `npm run secrets` | Looks for passwords and keys before you commit |
| `npm run review:shots` | Screenshots of every page at five widths, into [docs/review](docs/review/README.md) |
| `npm run fonts` / `licenses` / `data:cpi` | Rebuild the fonts, the licence file, and the price index |

Browser tests need the test browsers once: `npx playwright install chromium firefox webkit`.

## How it is built

```
content/*.json -> schemas -> cross-checks -> release gate -> derived facts -> static pages -> page checks -> dist/
```

Astro makes finished HTML. There is no server, database, login, cookie, or analytics.

| Tier | Who gets it | Adds |
|---|---|---|
| Core | Everyone, and all of Lite Mode, reduced motion, and no JavaScript | The complete text and still drawings |
| Full | Phones and computers that can run it | GSAP scenes, loaded after the text |
| Enhanced | Strong devices only | A paper and ink shader, dropped if it runs below 45 frames per second |

| Folder | Holds |
|---|---|
| `content/` | Every published fact, plus the method memos |
| `src/data/` | Schemas, the release gate, and the rules for status, clocks, and totals |
| `src/integrations/` | The gate and the page checks that run inside every build |
| `src/motion/` | The Full and Enhanced tiers |
| `tests/` | Unit, release, and browser tests |
| `docs/` | Everything below |

Two rules hold the design together. **No derived fact is typed by hand:** a status comes from outcomes, a clock from dates, a torn piece of the peso from an amount. **No inline styles or scripts:** the security policy blocks them and the build fails if one appears.

## Documents

- [Editor guide](docs/editor-guide.md): add, review, correct, and publish a record
- [Threat model](docs/threat-model.md) and [deployment guide](docs/deployment.md)
- [Measurements](docs/measurements.md) and [design review with screenshots](docs/review/README.md)
- [Plan](docs/plan.md), [design directions](docs/design/directions.md), [decisions](docs/decisions/), and [briefs for the illustrator](docs/art-briefs.md)
- [Third-party licences](THIRD-PARTY-LICENSES.txt), including GSAP's own terms

No licence has been chosen yet for this code or for the dataset. Until the owner picks one, assume no permission to reuse.
