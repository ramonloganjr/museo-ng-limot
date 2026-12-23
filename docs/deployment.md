# Deployment guide

**Nothing has been deployed.** The steps marked *not tested* have been checked against Cloudflare's documentation but never run, because they need the owner's accounts.

The site is a folder of static files. Cloudflare serves it without any server code.

## Before the first launch

| Step | Who |
|---|---|
| Philippine lawyer has cleared the content and the method pages | Owner |
| Every sample record is replaced, every record has two approvals, and `replyEmail` is a watched address | Editors |
| GitHub is protected, as described below | Owner |
| The domain is bought, locked at the registrar, and has DNSSEC on | Owner |
| Someone has used the site on a real cheap Android phone and with a real screen reader | Owner |
| A second host is ready | Owner |

## Protect GitHub

Do this before the first real record. Protected branches and secret scanning are limited for private repositories on a free plan, so check what your plan includes.

1. Every maintainer turns on a **passkey or hardware key**, and removes SMS as a sign-in method. For an organisation, require two-factor sign-in.
2. Protect `main`: require a pull request, **two approvals**, dismissal of old approvals after new commits, approval from code owners, signed commits, and no force pushes. Do not let administrators skip these rules.
3. Require these checks: `code`, `release-gate`, all four `browsers`, `budgets`, `codeql`, and `packages`.
4. Turn on secret scanning with push protection, and private vulnerability reporting.
5. Add `.github/CODEOWNERS` with your real account names. It is not in the repository because a wrong name would silently protect nothing:

```
/content/       @your-org/editors
/src/data/      @your-org/maintainers
/.github/       @your-org/maintainers
/scripts/       @your-org/maintainers
```

The workflows in `.github/workflows/` first ran on GitHub on 2026-12-22, and were adjusted for its two-core computers. **CodeQL is skipped while the repository is private**, because GitHub requires a paid Code Security licence there. A skipped check counts as passed, so do not read it as a clean scan. It starts by itself once the repository is public.

Each push to `main` and each pull request uses GitHub Actions minutes. A private repository on a free plan has a monthly limit.

## Build a release

Set the real address, then build. It stops with a list of reasons if anything is not ready.

```powershell
$env:SITE_URL = 'https://YOUR-DOMAIN'
```

```powershell
npm run build
```

```powershell
npm run archive
```

```powershell
npm run archive -- drill
```

`archive` writes `release/museo-<version>.tgz` and prints its hash. **Keep the package and the hash in two places that do not depend on Cloudflare or GitHub.** `drill` unpacks it, serves it, and compares every file with its hash.

## Deploy to Cloudflare *(not tested)*

1. Add the domain to Cloudflare. Workers custom domains need Cloudflare to run the domain's DNS.
2. Install the deploy tool at an exact version: `npm install --save-dev --save-exact wrangler`
3. Add the domain to `wrangler.jsonc`. Without it the site has no public address, because `workers_dev` is off on purpose:

```jsonc
"routes": [{ "pattern": "YOUR-DOMAIN", "custom_domain": true }]
```

4. In the Cloudflare dashboard, turn **off** everything that rewrites pages: Email Address Obfuscation, which is **on by default** and would change the right-of-reply address, plus Rocket Loader, Web Analytics, and Zaraz.
5. Optional: add Cloudflare's ready-made rule [Use Gzip compression for CSV files](https://developers.cloudflare.com/rules/compression-rules/examples/gzip-for-csv/). By default a CSV is sent as it is, so the table of town audits costs a phone about 2 MB instead of 0.1 MB.
6. Deploy: `npx wrangler deploy`

Use an API token limited to this one Worker, or sign in by hand. Two maintainers should be present.

### Check it straight away

```powershell
curl.exe -sI https://YOUR-DOMAIN/
```

- `content-security-policy`, `strict-transport-security`, and `x-frame-options` are there. `x-robots-tag` is **not** there.
- `https://YOUR-DOMAIN/version.json` shows the version you built.
- Search works. It is the one page with a different security policy.
- The share card shows correctly in Messenger, Viber, and Facebook. The cards were tested as images, not in those apps.
- Save the Pork Barrel Room, turn on airplane mode, and open it.
- **Play a recording in Boses ng Baha on a real iPhone and a real Android phone.** The iPhone was never tested. Then play one with JavaScript turned off, where the browser asks the host for the file by itself.
- Ask Tanong sa Museo three of its own examples, and one accusation. The build log must say that it passed its test.
- Download the classroom pack and open it from a USB stick on a school computer.

HSTS tells browsers to use only https for one year, **including every subdomain**. Make sure all of them work over https first.

## Share a preview

Use `npm run build:preview`. It is labelled SAMPLE DATA and asks search engines to stay away, but anyone with the link can open it. For real drafts, put it behind Cloudflare Access.

## Roll back

*(not tested)* `npx wrangler rollback`, or choose **Rollback** under Deployments in the dashboard. Cloudflare keeps up to 100 recent versions, and can delete those older than 30 days. After that, use your archive.

A rollback also brings back old mistakes. To remove one record, [take it down](editor-guide.md#take-a-record-down-now) instead.

## Recover on a second host

Use this if Cloudflare is down, or the account is lost or closed.

1. Get the newest package and its hash from your own storage. Check that they match:

```powershell
Get-FileHash -Algorithm SHA256 .\museo-VERSION.tgz
```

2. Unpack it with `tar -xzf`. The site is in the `site` folder, and `SHA256SUMS` lists every file.
3. Upload `site` to any static host run by a different company, with a different login.
4. **Translate `site/_headers`.** This format belongs to Cloudflare. Some hosts read it but ignore lines that begin with `!`, which breaks search. A host that cannot send custom headers is not good enough.
5. Point the domain to the new host. This works only if the DNS or the registrar login does not depend on Cloudflare, so arrange that beforehand.
6. Run the checks above.

**Drill record**

| Date | What was done | Result |
|---|---|---|
| 2026-12-22 | Package unpacked into a new folder on the same computer, served by the project's own test server, every file compared | 465 files matched, with the security headers, in 5.6 s |
| 2026-12-22, Phase 3 | The same drill, now with recordings and the classroom packs | 656 files matched, with the security headers, in 17.2 s |
| 2026-12-23, redesign | The same drill | 658 files matched, with the security headers, in 8.1 s |
| 2026-12-23, blue look and town audits | The same drill | 1,016 files matched, with the security headers, in 20.8 s |

This proves the package is complete. **It does not prove that a real second host works.** Repeat it with one before launch, then every six months.

## Every month

- Merge dependency updates after the checks pass. Read [the notes on pinned tools](decisions/0002-pinned-tools.md) first.
- Open the pages marked as due for checking, and update `lastVerified` only after opening the source again.
- When PSA publishes a new full year of prices, run `npm run data:cpi` and get `cpi` approved.
