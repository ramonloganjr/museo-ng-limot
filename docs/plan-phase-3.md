# Phase 3 plan

> **The look was replaced on 2026-12-23.** Where this plan describes layouts, type, or colours, read the [design system](design/system.md) instead. The reasons are in [decision 0005](decisions/0005-one-quiet-system.md).

**Goal.** People carry the museum out of the building: into a hearing, a classroom, a group chat, and an ordinary question.

## Site map (new pages)

| Path | Page | What the layout is |
|---|---|---|
| `/silid/boses-ng-baha/` | Boses ng Baha | Bands of water. Each waterline is the loudness of that recording |
| `/silid/bulwagan-ng-tapang/` | Bulwagan ng Tapang (Hall of Courage) | One huge verb per person: counted, spoke, wrote. Beside it, the work itself, drawn from the record |
| `/silid/palusot-bingo/` | Palusot Bingo | A printed bingo card. A mark is a punched hole |
| `/silid/limot-wrapped/`, `/silid/limot-wrapped/<year>/` | Limot Wrapped | A tear-off wall calendar, one leaf per number, turned by swiping |
| `/klase/`, `/klase/<lesson>/`, its quiz and answer key | Classroom Mode | The class schedule posted on a classroom door. The quiz is a sheet of paper |
| `/tanong/` | Tanong sa Museo | A library call slip. Answers come back as catalogue cards |

## Choices that carry risk

| Question | Decision | Why |
|---|---|---|
| Can a whistleblower or reporter be named? | **No.** Only a public official can carry a name. Everyone else is shown by the work they did | Rule 7 names only officials and people formally charged. The data format has no field for any other name |
| What plays before real recordings exist? | Wordless sound made by code: rain, a rising river, a broom. The transcript describes exactly that | A synthetic voice telling a survivor's story would be a fake witness |
| Is Tanong an AI model? | **No.** It is a search that can only read out sentences already printed in the museum | It cannot invent, needs no server, and the question never leaves the phone |
| Who decides when Tanong is ready? | The build. It runs the question set each time, and the page does not exist unless there are at least 100 questions and every one passes | "Launch only after it passes" cannot be skipped by hand |
| Does Bingo mock a right? | No excuse about health, and none about the right against self-incrimination. The page says why | A right is not an excuse |

## Data flow (new parts)

- `deeds` sit inside each case file, so the case's two approvals cover them.
- `content/voices/<id>.json` with its `<id>.mp3`. The record holds the file's hash. A changed or missing file stops the build.
- `content/palusot.json`, `content/lessons/*.json`, and `content/tanong.json` are approved on their own.
- Limot Wrapped has no content of its own. Every number is computed from the records.
- After the build, every sentence Tanong can say is looked up on the finished page it cites. One that is not there, word for word, stops the build.
- The classroom pack is made from the finished pages, with links that work from a folder and no script.

## Main risks

| Risk | Answer |
|---|---|
| A speaker withdraws consent | A `withdrawnOn` date stops every build until the story is taken down. The next connection removes the saved copy too |
| A deed identifies a witness | No name, no workplace below the level of the case, written agreement needed, and a warning in the editor guide. **A lawyer must review this room** |
| Tanong is pushed into accusing someone | Labels, rankings, parties, opinions, and "say that..." are refused before any search. A person's record always shows every charge |
| Tanong half-understands and answers something else | One word it cannot place is enough to decline. It then points to the nearest exhibit |
| A teacher prints something out of date | Every sheet carries its content date and, for now, the sample label |
| Wrapped turns injustice into a trophy | No ranking of people, no streaks. It counts waiting, rulings, and the museum's own mistakes |

## Assumptions

- Lessons are not matched to official learning standards. A teacher must do that, and the page says so.
- The same two official channels are used. Three other government sites refused automated checks in Phase 1.
- No new package is installed.
