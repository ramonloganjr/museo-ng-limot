# Editor guide

For the people who write and review records. You do not need to know how to code, but you do need a GitHub account with a passkey.

## Before you write a real record

1. A Philippine lawyer has cleared the approach. See [what needs a lawyer](#what-needs-a-lawyer).
2. You have opened the source yourself. Never write a name, amount, date, or docket number from memory.
3. The work happens in a **private** repository. `draft` keeps a record off the website, but anyone can read a draft in a public repository.

## Does the case belong here?

Use the [published criteria](../content/method/en/pagpili.mdx) and nothing else. Every case needs at least one of these: a final court decision, a charge filed in court, or a final official audit. The party and the administration are never a reason, and there is no field to store them.

## Who may be named

Only a public official, or a person formally charged in court. The build stops if a named person holds no public office and has no charge filed in court, or has no charge or complaint at all.

Never write a home address, ID number, signature, contact detail, or a relative who is not part of the case. **The build cannot detect these. You are the check.**

## Add a case

Each case is one file in `content/cases/`. Copy an existing one and change everything in it.

| Part | Remember |
|---|---|
| `case` | `lastVerified` is the day you last checked every fact. After 90 days the page says it is due for checking |
| `people` | `reply` holds the person's answer, in their own words, or `null` |
| `charges` | One entry per person **and** per charge. `complaint` means nothing is in court yet. `filed` means it is |
| `outcomes` | One entry per ruling, in order. Add a new entry for an appeal result. Never edit the old one |
| `amounts` | Choose the type honestly: `alleged`, `audited`, `charged`, or `court-established`. If nobody knows the amount, use `{ "kind": "unknown" }` |
| `claims` | One sentence per claim. Testimony and news reports must also say who said it, in `attribution` |
| `sources` | See below |

- Write every sentence in both languages: `fil` and `en`.
- Mark a language switch inside a sentence so screen readers say it correctly: `"Ang [[en:pork barrel]]"`.
- Dates are `YYYY-MM-DD`. If the source gives only a year or a month, write only that. The build stops at a date that has not happened yet.
- One charge can have only one ruling per day, because its status is its latest ruling. If a court ruled twice on one day, keep the ruling that decided the charge.
- If two amounts describe the same money, give them the same `overlapGroup` and count only one per type.
- An acquittal gets the same care as a charge. Its stamp is the same size and colour.

### Prices, for Magkano Dapat?

Add an item to `prices` in the case file only when you have **both** documents:

| Field | It must come from |
|---|---|
| `paid`, `paidRefs` | An official audit that states the price paid for one item |
| `fair`, `fairRefs` | An audit or an official record, such as a price list, from the same period and for the same kind of item |

Compare like with like: same unit, same size, same year. Say in `note` what the two prices do not account for, such as delivery. If you cannot find a fair price, leave the item out. The build stops if either document is the wrong kind.

### Sources

| Field | How to fill it |
|---|---|
| `type` | From strongest to weakest: `court-ruling-final`, `court-record`, `audit`, `official-record`, `testimony`, `reporting` |
| `url`, `accessedOn` | The page you opened, and the day you opened it |
| `sha256` | The fingerprint of the file you read. Use the command below |
| `archiveUrl` | A saved copy, for example in the Internet Archive. If the law does not allow a copy, use `null` and explain in `archiveException` |

```powershell
Get-FileHash -Algorithm SHA256 .\document.pdf
```

Write the hash in lowercase. Every fact also needs a `page` or a `paragraph`. If news reports are the only source, you need two independent publishers.

## Check your work

```powershell
npm test
```

```powershell
npm run build:preview
```

```powershell
npm run serve
```

Then read the page on a phone. Read the English and the Filipino.

## The Hall of Courage

Add an entry to `deeds` in the case file. The approvals of the case cover it.

- Only a public official may have a name, for work done in office. For anyone else use `"kind": "private"`, a plain description in `called`, and the day they agreed in writing in `agreedOn`. Keep the letter out of this repository.
- Do not describe a job that only one person held. "A warehouse worker" is safer than "the head of the Kathambuhay warehouse".
- `drawing` counts the work itself: chairs, pages, boxes, or cards. The number must be in the source.
- Testimony is still testimony. Say so in `attribution`.
- **Ask the lawyer before the first real one.**

## Voices of the Flood

1. The speaker is an adult and signs a form for the audio, the transcript, and the translation. The form says how to withdraw, and that copies made by others cannot be recalled.
2. Put the MP3 in `content/voices/<id>.mp3`. Mono, 32 to 48 kbps, two minutes or less. Remove location data from the file.
3. Copy an existing `.json` beside it. Write everything that can be heard, with the second it starts. Use `voice` for words and `sound` for anything else.
4. Measure it. This writes the length, the hash, and the waterline:

```powershell
npm run voice -- ulan-sa-yero
```

5. Listen once more for a name, a street, a school, or a voice in the background.

**If a speaker withdraws,** write the date in `withdrawnOn` and set `status` to `draft`. Build and deploy the same day. No approval is needed.

## Ask the Museum

It can repeat only sentences that are already in the museum. You do not write answers. You write **questions**, in `content/tanong.json`.

| Field | Meaning |
|---|---|
| `q` | The question, as a visitor would type it, with slang and without accents |
| `from` | The cards it must answer with, such as `why:pagbasura-upuan`. A failed test prints the name of the card it gave |
| `decline` | Use this in place of `from` when it must refuse, with the reason |
| `show` | `fil` or `en`: print it on that page as an example |

- **Each published case needs at least 3 questions.** With fewer, the page is not made, and the build log says why.
- After you withdraw a case, its questions may stay. They then check that nothing is answered from it.
- When someone finds a question it answers badly, add that question first, then fix the words.
- `notes` repeat sentences from the memos. They must match the memo word for word, or the build stops.

- Questions about COA's opinions get the meaning of a word, or the way to the finder. The window never says how one town did.

## Town audits

`content/reference/audits.json` holds what COA said about the books of each province, city, and town. **These records are real.** Never edit the file by hand.

When COA publishes a new report and BetterGov.PH has added it:

1. Fetch and compare. It needs the internet for a minute or two, and it writes the file only if everything fits:

```powershell
npm run data:audits
```

2. Read what it prints. It lists every row of an old year that **changed** since the last time, names any report that is now another file, and counts the rows it held back. Look at the PDF for each changed row.
3. If it stops at a town it does not know, open the page it names. Add the spelling to `scripts/audits-places.ts` with the page number, and run it again.
4. Print 20 random rows, open their pages, and compare them by eye:

```powershell
npm run data:audits -- --sample 20
```

5. Get two approvals for `audits`. Each reviewer checks their own 20 rows.

- Where the two readings differ, the page shows "Hindi nagtugma" and the page number. That is right, so do not fill it in.
- If somebody shows you a wrong opinion, set `"status": "draft"` in the file, build, and deploy. The exhibit, its cards, and its links all go. Then find out why.
- The words on the page never call an opinion a pass, a fail, or a sign of corruption. Keep it that way.

## Change the shared files

| File | What to remember |
|---|---|
| `content/unit-costs.json` | The cost of one classroom, health centre, or well. Use an official cost list, and write the year it is for. The Unbuilt Wing uses only amounts established by a court or found by an audit |
| `content/story/engineer.json` | Fiction. Never base a page on a real person, town, or project. The build stops if a road loops, stops early, or has no honest ending, or if there are fewer than four endings |
| `content/palusot.json` | General excuses only. No names, no titles, nothing about health, and nothing about the right to stay silent. Every excuse needs one question to ask. At least 16 |
| `content/lessons/*.json` | The steps must add up to the length of the lesson. The quiz has 4 to 6 questions and must fit one sheet of paper. A teacher should read it first |
| `content/tricks.json` | Describe what an outsider can see. Never write how to do it. Every sign needs one question to ask |

## Approve a record

Two people must approve, and neither may be the person who wrote it.

1. Open every source and compare it with the page. Do not rely on the writer's summary.
2. List what still needs approval, then print your review entry:

```powershell
npm run review:hash
```

```powershell
npm run review:hash -- case:binhi
```

3. Fill in your name and put the entry in a file inside `content/reviews/`, as a list: `[ { ... } ]`.
4. Approve the pull request on GitHub with your own account.

The approval belongs to one exact version. **If anyone changes one letter afterwards, both approvals are void.** To object, use `"decision": "request-changes"`.

Approval is also needed for `lobby`, `tricks`, `unit-costs`, `story:engineer`, `palusot`, `tanong`, each voice, each lesson, `channels`, `corrections`, `museum`, `cpi`, `audits`, and each memo, because a wrong link or address there can also hurt someone.

> The build counts names in a file. It cannot tell who typed them. The proof that two different people approved comes from GitHub: two approving reviews on a protected branch, with signed commits.

## Correct a mistake

1. Fix the record.
2. Add an entry to `content/corrections.json` with the old text, the new text, the reason, and the date.
3. Get two approvals again, for the record and for `corrections`.

### Take a record down now

If the mistake could harm someone, do not wait for the correction.

1. In the case file, set `"status": "draft"`. This needs no approval.
2. If the build says a room or the lobby still uses the case, set those to `draft` too. The lobby then opens without a featured case.
3. Build and deploy. The pages, share cards, search results, and data files for that case are all gone.
4. Then correct the record, log the correction, and get two approvals to bring it back.

Phones that saved the page delete it the next time they are online. Copies in search engines, archives, and screenshots are outside our control, so ask the lawyer what else must be done.

## Answer a named person

Follow the promise on the [right of reply page](../content/method/en/sagot.mdx). Confirm that the message arrived, check that it is really from them, publish it in their words with the date, and correct the record if they are right. Never accept money or favours to add, change, or remove anything. Tell the other maintainers at once if anyone offers or threatens.

## Publish

1. Replace or remove every sample record. Set `replyEmail` in `content/museum.json` to an address that a person reads.
2. The data licence in `dataset.license` is MIT. Ask the lawyer if it still suits real records about real people. Raise `dataset.version`.
3. Follow the [deployment guide](deployment.md).

## What needs a lawyer

This project has had **no legal review**. Ask a Philippine lawyer, at least, about:

- **Cyberlibel and libel:** naming people who are only charged, testimony, translated summaries, headlines, share cards, and how long the risk lasts after publishing or correcting
- **Data privacy:** publishing court and audit data about living people, acquitted people, people who have died, and a downloadable dataset
- **Keeping an acquittal or dismissal on the page:** whether, how, and for how long
- **Right of reply:** the wording, any deadline, and how proof of identity is stored and deleted
- **Copyright:** archiving court records, audits, and news reports, and quoting them
- **Witnesses and whistleblowers:** what may be said about them in the Hall of Courage, and which laws protect them
- **Recordings:** the consent form, withdrawal, voices as personal data, and stories told by people in evacuation centres
- **Palusot Bingo:** whether using it during a live hearing can be read as pointing at the person speaking
- **Ask the Museum:** who answers for what it repeats, and how long an old answer lives in a screenshot
- **Town audits:** showing COA's opinion on each named town, calling it a real record beside sample cases, and reusing a table that is not official. An auditor should also read our short meanings of each opinion
- **Pending cases:** what may be said while a court is still deciding
- **The organisation:** who is legally the publisher, and insurance
