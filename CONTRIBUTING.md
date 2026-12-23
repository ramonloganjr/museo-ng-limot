# Contributing to Museo ng Limot

Thank you for helping people remember. This guide covers code, design, language, and records.

## Read this first

**Never put any of these in an issue, a pull request, a comment, or a test:**

- An accusation, a tip, or a rumour about a real person
- A real name, amount, date, case number, or quote that you cannot back with a source you opened yourself
- A home address, ID number, signature, contact detail, or private relative
- A picture of a real person or a real document that was made or changed by AI

This project does not take reports of corruption. Please use an official channel, such as the Office of the Ombudsman.

Found a security problem? Follow the [security policy](SECURITY.md) and keep it private.

## Ways to help

| You are | You can |
|---|---|
| **A developer** | Fix a bug, improve speed on cheap phones, or add a test |
| **A Filipino or Taglish editor** | Make sentences sound natural when read aloud |
| **An accessibility tester** | Try the site with a screen reader, a keyboard, large text, or high contrast |
| **A designer** | Read the [design system](docs/design/system.md), then improve a page with the parts it already has |
| **An illustrator** | Replace a placeholder drawing. See the [art briefs](docs/art-briefs.md) and ask first |
| **A teacher** | Try a lesson, and say what did not work in class |
| **Anyone** | Find a question that Tanong sa Museo answers badly, and open an issue with it |

Real records are **not accepted yet.** A Philippine lawyer has to review the approach first.

## Set up

You need Node 24. Install the packages, then start the site:

```powershell
npm ci
```

```powershell
npm run dev
```

The browser tests need their browsers once:

```powershell
npx playwright install chromium firefox webkit
```

## Make a change

1. For anything larger than a small fix, open an issue first and describe the problem.
2. Create a branch from `main`.
3. Keep the change small and about one thing.
4. Run the checks below.
5. Sign your commits, and explain in the message **why** the change is needed.
6. Open a pull request. Say what you tested, and what you did not.

### Checks

| Run | When |
|---|---|
| `npm run check` | Always |
| `npm test` | Always |
| `npm run secrets` | Always, before you commit |
| `npm run build:preview`, then `npm run test:e2e` | You changed a page, a style, or a script |
| `npm run budgets` | You added a script, a font, or an image |
| `npm run test:release` | You changed the data rules or the release gate |

### House rules

- **Both languages.** Every sentence for visitors exists in Filipino and in English.
- **It works without a script.** Add the script on top of a complete page.
- **No inline styles or scripts.** The security policy blocks them, and the build fails.
- **Use the parts that exist.** Colours, sizes, spacing, and icons come from the [design system](docs/design/system.md). Add a new one there, not on a page.
- **No new package without an issue.** Versions are exact, and install scripts are off.
- **Legal statuses stay distinct.** They differ in words and icon, never in colour alone. An acquittal is as large as a charge.
- **Nothing is tracked.** No cookies, no analytics, and no request to another company.
- **No loose ends.** No TODOs, dead buttons, or placeholder links. Hide a feature that is not finished.

## How a record gets published

```mermaid
%%{init: {"theme": "base", "themeVariables": {"lineColor": "#6c7b8b", "edgeLabelBackground": "#f4f7fb", "textColor": "#0f1d2e", "nodeTextColor": "#0f1d2e"}, "flowchart": {"wrappingWidth": 420, "rankSpacing": 32, "nodeSpacing": 60}}}%%
flowchart TD
  A["<b>1. Open the source</b><br/>and read it yourself"]
  B["<b>2. Write the record</b><br/>in Filipino and English"]
  C["<b>3. Automatic checks</b>"]
  D["<b>4. Two reviewers</b><br/>each open every source"]
  F["<b>5. Two approvals</b><br/>of this exact version?"]
  G["<b>6. It can be published</b>"]

  A --> B --> C
  C -->|"passes"| D --> F
  F -->|"yes"| G
  C -.->|"problem found"| B
  F -.->|"no, or the text changed"| B

  classDef step fill:#e4efff,stroke:#0064e0,color:#0f1d2e
  classDef gate fill:#0064e0,stroke:#0064e0,color:#ffffff
  class A,B,D,G step
  class C,F gate
```

- The writer may not be one of the reviewers.
- An approval belongs to one exact version. Changing a single letter cancels it.
- Every party and administration is held to the same [published criteria](content/method/en/pagpili.mdx).

The [editor guide](docs/editor-guide.md) explains each step.

## Licence of your contribution

By contributing, you agree that your work is published under the [MIT licence](LICENSE) of this project, and you confirm that you have the right to give it.

Artwork and recordings need a **written agreement first**, because they involve credit, payment, or a person's consent.
