# Phase 2 plan

> **The look was replaced on 2026-12-23.** Where this plan describes layouts, type, or colours, read the [design system](design/system.md) instead. The reasons are in [decision 0005](decisions/0005-one-quiet-system.md).

**Goal.** A visitor who finishes one room can recognise one trick in their own town, and knows one official place to ask.

## Site map (new pages)

| Path | Page | What the layout is |
|---|---|---|
| `/silid/` | Directory of every room, behind the first tab | A building directory board |
| `/paraan/<trick>/` | The Playbook, one page per trick | A diagram on manila, then signs paired with the question to ask |
| `/silid/ikaw-ang-engineer/` | Ikaw ang Engineer | A gamebook. A cross-section of the river runs the full width above the text |
| `/silid/magkano-dapat/` | Magkano Dapat? | Receipts hanging side by side, each with a price scale |
| `/nasaan-na-sila/` | Nasaan Na Sila? | A register with a thumb index at its edge |
| `/silid/hindi-naitayo/` | Ang Hindi Naitayo (The Unbuilt Wing) | A blueprint. One floor per case |

## How each room works without a script

| Room | Plain HTML and CSS | What the script adds |
|---|---|---|
| Playbook | Finished diagram, three numbered steps in words | A button that plays the diagram again |
| Engineer | Links between pages of a printed gamebook. Only the open page shows | The water and the wall move from the last page to this one |
| Magkano | A slider, and a receipt that opens on the same scale | The guess in pesos, a comparison in words, the receipt unrolls |
| Nasaan | Every charge listed. The filters are radio buttons and CSS | Nothing |
| Unbuilt Wing | Every building drawn. The choice of building is a radio button and CSS | Nothing |

## Data flow (new parts)

- `prices` sit inside each case file, so one approval covers the case and its prices. The Pork Barrel receipt now points to the same record.
- `content/unit-costs.json` and `content/story/engineer.json` are approved on their own.
- The gate refuses a price paid that is not from an audit, a fair price or a building cost that is not from an official document, and a story with a loop, a dead end, fewer than four endings, or no honest ending.
- `prices` and `unit_costs` join the public dataset, version 0.2.0.

## Main risks

| Risk | Answer |
|---|---|
| A filter turns a person into one label | Every person's full tally of charges stays visible whatever the filter shows |
| The Playbook teaches the trick | Steps describe what an outsider would see. Every sign comes with a question, never a method |
| The game says that honesty is easy, or useless | Refusing costs the job or the promotion in both honest endings, and still changes the flood |
| Game choices leak | The open page is only in the part of the address after `#`, which browsers never send. Nothing is stored |
| "What it could have built" exaggerates | Only an amount found by a court or an audit, never an allegation or a charge. Rounded down, formula printed, cases never added together |
| A guess page that shames visitors | No score, no streak, nothing stored |

## Assumptions

- "Fair price" means a documented reference price from the same period. A page with no such document does not exist.
- One amount per case is used in the Unbuilt Wing: established by a court, or else audited. A case with neither is left out, and the page says how many.
- Only two official channels were opened and checked, so rooms share them. The project lookup pages of the public works department refused or came back empty when opened by a program, so they are not linked.
- Phase 3 is not started.
