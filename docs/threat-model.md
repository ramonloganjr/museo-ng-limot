# Threat model

One page. Reviewed 2026-12-22 against the code in this repository. **Built** means it is in this repository. **Owner** means only a person with the accounts can do it, and it is **not done yet**. The GitHub checks are written but have never run, because nothing has been pushed.

**What we protect:** the truth of each record, named people, visitors' privacy, the maintainers, and the site staying up.
**What helps us:** the site is only files. There is no server code, database, login, or upload form, so there is little to break into. The accounts that can change those files are the real target.

| Threat | How it could happen | Built | Owner |
|---|---|---|---|
| **Defacement** | Stolen GitHub, Cloudflare, or domain account. A poisoned package | Strict security policy: no outside scripts, no inline scripts except by hash. Exact package versions, no install scripts, weekly audit, CodeQL. Restore package with a hash for every file | Passkeys on all three accounts. Registrar lock and DNSSEC. Two people able to recover each account |
| **Denial of service** | A flood of traffic, or a takedown at one host | Small static files: the lobby is 57 KB. Opened and saved pages work offline. The site can move to a new host as one package | Real second host. DNS that can be switched without the first host |
| **Pressured or compromised editor** | Bribe, threat, or stolen laptop | Two approvals tied to a hash of the exact text, for records, links, memos, and settings. Any edit voids them. A record can be taken down without waiting for approvals. Full history in Git | Protected main branch, two GitHub reviews, code owners, signed commits. An agreed private way to ask for help. A person outside the country who can roll back |
| **False documents** | A forged ruling or edited scan sent as proof | Every real source needs a URL, access date, and file hash. Every fact needs a page or paragraph. News alone needs two publishers. No upload form or tip line | Reviewers get documents from the issuing office, not from the sender |
| **Disappearing sources** | An official page moves or is deleted | An archive link, or a written reason why not, is required. The stored hash shows if a file changed | Lawful copies kept in two places. Check links every quarter |
| **Copycat sites** | A lookalike address with false records | Every page names its true address, and downloads carry a version. Pages cannot be put in another site's frame | Buy close domain names. Publish one official list of accounts. Watch for new lookalikes |

## Visitors

- The birth year stays on the phone. It appears in a link only if the visitor presses Share, and the page says so.
- Choices in Ikaw ang Engineer are written only after the # in the address, which browsers do not send. They stay in the browser's own history. A price guess is never written anywhere.
- No cookies, accounts, analytics, or outside requests. Lite Mode, ink, and saved pages are kept on the device, with one button to erase them.
- The host still sees IP addresses, as every host does. Keep its logs and analytics off or short.
- A shared phone can show saved pages. The privacy page has the erase button for this reason.

## What this does not solve

- **The approvals file is not proof of identity.** One person could type two names. Only GitHub's protected branch stops that, so do not publish before it is on.
- **The story is fiction, but someone could read a real person into it.** Two reviewers approve it like a case, and it must never borrow a real name, town, or project.
- **Changes to page templates are not covered by the content hash.** They rely on code review.
- **A public repository shows drafts to everyone.** Keep real drafts in a private one.
- **A government order to a host or registrar** is a legal matter. Ask the lawyer in advance.
- **Threats to people** are the most serious risk here and no code fixes them. Agree on a safety plan before the first real name is published.
