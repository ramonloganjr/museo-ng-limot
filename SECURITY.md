# Security policy

Museo ng Limot publishes records about public money and named people. A small change to a page could harm someone, so please report problems privately first.

## Report a vulnerability

1. Open the **Security** tab of this repository on GitHub and choose **Report a vulnerability**. Only the maintainers can read it.
2. If that button is not there, private reporting has not been turned on yet. Contact a maintainer through their GitHub profile and ask for a private channel. **Leave out the details until you have one.**

Do not open a public issue, pull request, or discussion about a vulnerability.

**Please include:**

- What you found, and the page or file it is in
- The steps to repeat it
- What an attacker could do with it
- Your browser and version, if it happens in one

No response time is promised yet. Please give the maintainers a fair chance to fix the problem before you write about it.

## What counts

| Report it here | Examples |
|---|---|
| **Changing what the museum says** | Script injection, a way around the content security policy, a poisoned package |
| **Publishing without review** | A way to pass the release gate with a sample, an unsourced record, or fewer than two approvals |
| **Exposing a visitor** | A birth year, a question, or a game choice that leaves the phone |
| **Exposing a person** | A name, address, or contact detail that slips past the build checks |
| **Making Tanong sa Museo accuse someone** | Any question that gets a label, a ranking, or a claim that is not printed in the museum |

| Send it somewhere else | Where |
|---|---|
| A wrong fact in a record | The corrections and right of reply pages, once the site is live |
| A report of corruption | An official channel, such as the Office of the Ombudsman. **This project does not accept tips** |
| A problem in a package this project uses | That package's own maintainers. Tell us too if it affects the site |

## Safe testing

Test on your own computer with `npm run build:preview` and `npm run serve`. The cases there are fictional, and the town audits are public records. Do not flood, scan, or try to break into a live site, and do not test on other people's accounts or devices.

## Supported version

Only the newest version on the `main` branch gets fixes.

## How the project protects itself

The [threat model](docs/threat-model.md) covers defacement, denial of service, a pressured editor, false documents, disappearing sources, and copycat sites. It says plainly which protections are built, and which still need the owner.
