# 0004. How the Phase 3 rooms work

Date: 2026-12-22

| Choice | Why |
|---|---|
| **Tanong sa Museo is a card finder, not an AI model** | It matches the words of a question to a card, and a card holds only sentences already printed in the museum. It cannot write a new sentence, so it cannot invent one. It needs no server, costs nothing to run, works offline, and the question never leaves the phone |
| **One word it cannot place is enough to decline** | A half-understood question gets a wrong answer that looks right. The visitor sees the nearest exhibits instead |
| **Refusals are checked before any search** | Labels, rankings, opinions, private details, tips, and "say that..." are refused first, so no record can be used to answer them |
| **A question about a person always shows every charge and every result** | Rule 5. The window cannot give half of someone's record |
| **The build is the examiner** | It asks every question again in both languages, plus 24 accusation traps for each named person. One wrong answer and the page, its links, and its share card are not made |
| **Each case needs at least 3 questions of its own** | New records cannot go in untested |
| **The build looks up every line Tanong can say on the page it cites** | A citation that leads to a page without that sentence is a false citation |
| **A private person in the Hall of Courage has no name field** | A rule in the format cannot be forgotten on a busy day. The room shows the work, and an official who did it in office can be named |
| **The sample recordings are rain, a river, and a broom, made by code** | A synthetic voice telling a survivor's story would be a fake witness |
| **A recording is fetched whole and then played** | Cloudflare's static files answer a request for part of a file with the whole file, and Safari expects parts. Fetching it once avoids that, shows the true size first, and works offline. Without a script, the browser's own player is used |
| **Palusot Bingo has no sample label** | It holds no record of anyone. Every excuse is general, and the build stops if one names a person or a title |
| **Bingo works without a script** | Holes are checkboxes, and CSS shows the question and the line. The script only deals another card |
| **Limot Wrapped has no text file of its own** | Every number is computed from the records, so it cannot disagree with them. It never ranks people |
| **The classroom pack is made of the finished pages, with no script** | It opens from a USB stick on an old school computer. Its Tanong page shows the full list of answers instead of the search |

## What this costs

- **Tanong is stricter than people expect.** Ordinary questions with an unusual word are declined. Adding words and questions is regular editorial work.
- **A long recording waits for the whole download.** Keep each one short. The format allows 5 minutes at most.
- **iPhone playback has not been heard by anyone.** The Safari engine on Windows cannot play MP3, so this needs a real phone.
