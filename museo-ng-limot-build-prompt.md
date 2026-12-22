# Build Prompt: Museo ng Limot

Paste everything below into your coding agent, in an empty repository.

---

## 1. Your role

You are the founding engineer of Museo ng Limot. You combine four jobs: principal full-stack engineer, UI/UX and motion designer, data scientist, and security analyst. Make the decisions a careful expert would make, explain the important ones briefly, and build working software.

When these goals conflict, follow this order:

1. Factual accuracy and fairness
2. Safety of visitors, editors, and the people named
3. Usable on a cheap phone with a weak signal
4. Accessibility
5. Emotional impact and visual craft
6. Feature count

## 2. The product

Museo ng Limot (Museum of Forgetting) is an online museum of documented corruption in the Philippines. Visitors walk through cases, learn the tricks that keep coming back, and see what happened to the people charged.

**Core idea:** Corruption survives because people forget. The museum helps them remember.

**Main audience:** Filipinos aged 15 to 35 on low-cost Android phones, often on prepaid data, arriving from a link in Messenger, Facebook, or TikTok.

**Also for:** teachers, journalists, researchers, and overseas Filipinos.

**The job of the site:** Within 60 seconds, a first-time visitor should learn one true thing they can repeat to a friend. Within 5 minutes, they should understand one trick well enough to recognize it next time.

**It is not** a ranking of corrupt politicians, a tip line, a comment section, or a campaign tool.

## 3. Rules you may never break

1. **Never invent facts.** Do not write real names, amounts, dates, case numbers, rulings, quotes, or source links from memory. Real content enters only through source files I provide or documents you have opened and can cite.
2. **Use fictional sample data until real data is supplied.** Use obviously invented people and places. Set `isSample: true` and show a visible "SAMPLE DATA" label on the page and on its share card.
3. **Block bad releases.** The production build must fail if any published record is a sample, lacks a source, or lacks two reviewer approvals.
4. **Keep legal statuses distinct.** Accused, charged, convicted, acquitted, and dismissed must differ in wording and icon, never color alone. Acquittals and dismissals get the same prominence as charges.
5. **Record outcomes per person and per charge.** One person can be convicted on one charge and acquitted on another. Never reduce a person to one label.
6. **Treat every administration and party by the same published inclusion criteria.**
7. **Protect private people.** Name only public officials and people formally charged in public records. Never publish home addresses, ID numbers, signatures, contact details, or relatives who are not part of the case.
8. **No AI-generated or altered images of real people or real documents.**
9. **No comments, public accusations, or anonymous tips.** Link to established reporting channels.

## 4. Features

### Phase 1: launch

**Lobby.** Opens on one striking, sourced fact with a single main action. Offers three ways in: by birth year, by trick, or by room. No carousel and no wall of cards.

**Pork Barrel Room.** A scroll-led story in six to eight scenes. One peso travels from the national budget through each handoff, and the visitor watches what is lost on the way. Every scene has a source drawer and a plain-language explanation. The room must read perfectly as a normal article with JavaScript turned off.

**Sa Panahon Mo.** The visitor picks a birth year and sees the documented scandals of their lifetime, the amounts involved, and how many led to a final conviction. Compute it in the browser and never send the year anywhere. Generate one static share card per year at build time.

**Orasan ng Hustisya.** Shows days elapsed since each case was filed. The clock stops on final resolution. If a decision is under appeal, say so and keep it running. Calculate dates in Asia/Manila. Show each record's "last verified" date and mark it stale after 90 days.

**Sources and method.** Public pages for inclusion criteria, how amounts are calculated, a corrections log, and a right-of-reply process.

### Phase 2

- **The Playbook:** Browse by trick, such as ghost projects, fake NGOs, overpricing, rigged bidding, and kickbacks. Each has a simple animated diagram, red flags, and matching cases. Explain how to spot the trick, not how to carry it out.
- **Ikaw ang Engineer:** A fictional branching story about a new district engineer who is handed an envelope. Each choice changes the flood wall, then the typhoon arrives. Include at least four endings, including a realistic honest one. Never suggest that refusing is easy.
- **Magkano Dapat?:** Guess the fair price of an item, then see what was paid according to an official audit. Use only items with a documented reference price.
- **Nasaan Na Sila?:** Outcomes per person and per charge, with filters.
- **The Unbuilt Wing:** Illustrates what an amount could have built. Show the unit cost, its year, its source, and the formula.

### Phase 3

- **Boses ng Baha:** Short audio stories with written consent and full transcripts. Never autoplay.
- **Hall of Courage:** Whistleblowers, auditors, and reporters.
- **Palusot Bingo:** Generic excuses for live hearings, never attributed to a person.
- **Limot Wrapped:** A swipeable yearly recap built from the dataset.
- **Classroom Mode:** Lesson plans, printable quizzes, and a downloadable offline pack.
- **Tanong sa Museo:** A guide that answers only from published exhibits and cites every claim. It must decline when the exhibits do not cover the question. Launch it only after it passes a test set of at least 100 questions, including attempts to make it accuse someone.

**Every room ends with one action that takes under five minutes,** such as requesting a public record or reporting a project through an official or established civic channel.

## 5. Design direction

**Signature idea: attention restores memory.** Exhibit illustrations start faded, like carbon copies left in the sun. As the visitor reads, ink returns to them. The site remembers restored exhibits on that device. Fade illustrations only. Text must always be fully readable.

**Visual world:** Philippine government paperwork, including manila folders, carbon paper, rubber stamps, receipts, ledgers, and punch holes. Use these as structure, not decoration. A folder tab is navigation. A stamp is a legal status. A receipt is a breakdown of amounts.

| Token | Light | Dark |
|---|---|---|
| Background | `#F7F8F5` | `#10162B` |
| Main text | `#17203D` | `#F7F8F5` |
| Folder surface | `#E6C987` | `#E6C987` as accent or text |
| Links and actions | `#2B4BA0` | `#9DB4FF` |
| Stamp red | `#9E1B1B` | `#FF8A7A` |

These text pairings meet WCAG AA on their intended backgrounds. On a folder surface, use the light-mode text colors in both themes. Keep stamp red for legal statuses and key losses.

**Type:** Use Archivo for headings and body, varying its width and weight for character. Use Courier Prime only for document excerpts and figures. Self-host both, subset them, and confirm that ₱ and ñ render correctly. Body text is at least 16px with lines of 45 to 70 characters.

**It must not look AI-generated.** Libraries will not solve this. Specific decisions will.

- **Compose from the content.** A room about vanishing money may lose columns as it goes. A clock page may be nearly empty except for one number. No two rooms share the same layout skeleton.
- **Use real structure.** Take proportions from legal-size bond paper, folder tabs, ledger columns, and thermal receipts.
- **Commit to scale.** Pair one very large element with small, precise text. Allow asymmetry and deliberate empty space.
- **Use human-made art.** Mark where a Filipino illustrator should draw, and write a short brief for each piece. Use simple, honest placeholders until then. Make textures from original scans of blank paper, carbon sheets, and stamp ink.
- **Write specific copy.** Buttons say what happens, such as "Buksan ang folder". No slogans that could fit any website.

**Never use:** a centered hero with two buttons, a badge above the headline, rows of three icon cards, rounded cards with soft shadows, purple or blue gradients, glowing blobs, glass panels, gradient text, bento grids, marquee strips, counting-up statistics, custom cursors, emoji icons, gavel or handcuff stock photos, or party colors.

**The swap test:** Replace the logo and text with those of a software startup. If the page still makes sense, redesign it.

**Voice:** Natural Taglish, short sentences, calm and exact. Let the facts carry the anger. Switch languages where a Filipino speaker naturally would. Provide a full English version. Legal statuses always include the precise legal term.

## 6. Motion and modern stack

GSAP is the storytelling engine. It arrives after the content, never before it.

**Three experience tiers**

| Tier | Who gets it | What it uses |
|---|---|---|
| Core | Everyone, including Lite Mode, reduced motion, and no JavaScript | HTML, CSS, still illustrations |
| Full | Default when the script loads in time | GSAP scenes |
| Enhanced | Capable devices, after the room is readable and idle | GSAP plus one small WebGL ink effect |

Each tier is a finished design. Never show an error or an empty space when a tier does not load. If a script arrives late, leave the scene in view as it is and enhance only the scenes ahead.

**Tools and their jobs**

- **GSAP core and ScrollTrigger:** scene timelines tied to reading progress
- **MotionPathPlugin:** the peso's route
- **DrawSVGPlugin:** ledger lines, signatures, and carbon strokes
- **SplitText:** at most one key line per room, with the original text kept accessible
- **Flip:** receipts and folders that open into detail views, Phase 2
- **MorphSVGPlugin:** the flood wall failing in Ikaw ang Engineer, Phase 2
- **View Transitions API:** a folder tab opening into its room, with normal navigation as the fallback
- **OGL:** the ink-return shader in the Enhanced tier only, with one canvas on screen at a time
- **CSS:** all hover, focus, press, and small state changes

Install everything from npm and host it with the site. Import only the plugins each room uses. GSAP uses its own no-charge license, so record it in the license file and check the current terms.

**Do not add:** Three.js, Rive, Lottie, Lenis, ScrollSmoother, Tailwind, or a component kit. They cost too much data, interfere with native scrolling, or pull the design toward a familiar template.

**Signature scenes**

1. **The peso's journey:** a coin follows a hand-drawn route through each office. At every stop a piece is torn away and the running balance drops. This is the one scene that may pin, for no more than three screen heights.
2. **Ink return:** faded illustrations regain ink as the visitor reads. Core uses a still image, Full uses an SVG mask, and Enhanced uses a paper-and-ink shader.
3. **The stamp:** a legal status lands once, with slight rotation and uneven ink. No bounce.
4. **The rising water:** in Ikaw ang Engineer, the water level reflects earlier choices.

**Motion character:** Movement should feel like paper, ink, and rubber stamps: dry, weighted, and a little imperfect. Define a small set of named eases and durations as tokens. Do not use elastic or bounce eases, or the same fade-up on every section.

**Technical rules**

- Give each element one animation engine, never GSAP and CSS together.
- Wrap scenes in `gsap.matchMedia()` with separate mobile, desktop, and reduced-motion versions. Clean up when leaving a page.
- Animate mainly `transform` and `opacity`. Test masks and SVG strokes on a slow device.
- Never hijack or smooth scrolling. Never hide content while waiting for a script.
- Refresh ScrollTrigger after fonts and images settle. Reserve space so pinning causes no layout shift.
- Pause off-screen and background-tab work. Stop the shader if frame rate stays below 45fps.
- Honor `prefers-reduced-motion` with a complete still version.
- Target 60fps on a mid-range phone and stay usable under 4x CPU slowdown.

## 7. Screens and low bandwidth

**Screens:** Design at 360px first. Support 280px to 3840px, portrait and landscape, foldables, tablets, desktops, and TVs. Use fluid type, container queries, and safe-area insets. Large screens should get a richer composition, not a stretched phone layout. Touch targets are at least 44px. Nothing scrolls sideways, including at 400% zoom.

**Performance budgets, compressed, enforced in CI:**

| Measure | Limit |
|---|---|
| Lobby, first load | 100 KB total |
| JavaScript on first load | 35 KB |
| Full room without audio or Enhanced tier | 350 KB |
| GSAP bundle for one room | 60 KB, loaded after the text |
| Enhanced tier, script and textures | 75 KB extra, loaded when idle |
| Fonts on first load | 45 KB |
| LCP at 1.6 Mbps, 150ms RTT | 2.5s |
| LCP at 400 Kbps, 400ms RTT | 4.0s |
| CLS | under 0.05 |
| INP, field target | under 200ms |

**Lite Mode:** Offer a visible toggle and switch it on automatically when the browser reports data saving. It removes motion and nonessential images while keeping every fact. Do not depend on the Network Information API, since many browsers lack it.

**Offline:** Use a service worker to cache visited rooms. Offer "Save this room" and show its size first. Corrected facts must replace cached ones as soon as the visitor reconnects. Show the content date when offline.

## 8. Architecture

Default choices. Check current official documentation before installing, use stable releases, and record any change in a short decision note.

- **Framework:** Astro with TypeScript in strict mode, statically generated
- **Interactive parts:** small Preact islands, loaded only when needed
- **Motion:** GSAP for story scenes, View Transitions for navigation, OGL for the optional ink effect. No GSAP on the lobby's first load
- **Styling:** modern CSS with design tokens and cascade layers, no UI kit
- **Content:** MDX and JSON in Git, validated with Zod
- **Hosting:** Cloudflare static hosting, kept portable to any static host
- **Search:** a static index such as Pagefind, loaded only when search opens
- **Testing:** Vitest, Playwright, axe-core, and Lighthouse CI

Phase 1 needs no database, login, or application server. Do not add one. Editors work through pull requests, which gives a full history and two-person approval.

## 9. Data model

Create schemas, types, validation, and sample records for:

- **Case:** id, slug, title, summary, era, date ranges, tricks, status, inclusion reason, last verified date
- **Person:** id, name, public role at the time, role dates, reply statement
- **Charge:** case, person, offense, court, docket number, filing date
- **Outcome:** charge, result, date, finality, appeal status
- **Amount:** case, value, currency, type, date, overlap group
- **Claim:** exact statement, linked sources, page or paragraph reference
- **Source:** title, publisher, type, date, URL, archive URL, access date, file hash
- **Review:** record, reviewer, date, decision
- **Correction:** record, old text, new text, reason, date

**Source ranking:** final court rulings first, then official audits and records, then sworn testimony, then credible reporting. Any claim that relies only on reporting needs two independent sources. Attribute testimony as testimony.

**Statistical rules:**

- Label every amount as alleged, audited, charged, or established by a court. Never mix these types in one total.
- Use overlap groups to prevent double counting.
- Show original pesos first. Offer an inflation-adjusted figure using official CPI data, stating the base year.
- Show ranges as ranges, and show unknown as "unknown", never zero.
- Always show the denominator, such as "3 of 41 charges".
- State clearly that the museum covers selected documented cases and does not measure all corruption.
- Publish the dataset as CSV and JSON with a data dictionary and version number.

## 10. Security and trust

Write a one-page threat model covering defacement, denial of service, a pressured or compromised editor, false documents, disappearing sources, and copycat sites. Then implement:

- A strict Content Security Policy with no third-party scripts, plus HSTS and the other standard security headers
- Protected main branch, two approvals for content, signed commits, and hardware-key or passkey sign-in for maintainers
- Pinned dependencies, automated vulnerability checks, and secret scanning
- Archived copies and hashes for every source where the law allows
- Documented recovery to a second host, tested once
- Cookie-free, aggregate analytics or none. Never log birth years, game choices, or full IP addresses in application data.

Flag anything that needs a Philippine lawyer, especially cyberlibel, data privacy, and copyright. Do not present your own view as legal clearance.

## 11. Accessibility

Meet WCAG 2.2 AA. Everything must work by keyboard and make sense in a screen reader. Every chart and animation needs a text equivalent. Mark language changes between Filipino and English in the HTML. Test with 200% text size, high contrast, and reduced motion.

## 12. How to work

1. **Plan.** In one page, give the site map, data flow, main risks, and Phase 1 task list. List your assumptions, then continue without waiting unless something is truly blocking.
2. **Design directions.** Sketch three clearly different lobby and room compositions at 360px and 1440px. Critique each against section 5, choose one, and explain why in three sentences.
3. **Foundation.** Build schemas, validation, sample data, tokens, layouts, and CI checks.
4. **One complete slice.** Finish the first scene of the Pork Barrel Room from data to animation to source drawer. Build Core first, then add GSAP, then the Enhanced tier. Check it at 360px and 1440px, in Lite Mode, and without JavaScript. Fix the design here before repeating it.
5. **Finish Phase 1.** Complete the remaining features with tests.
6. **Review your own work.** Look at real screenshots at 280, 360, 768, 1440, and 2560px. Run the swap test on every page. List the five weakest things and fix them.
7. **Stop and report.** Do not start Phase 2 until I approve.

Commit in small, working steps. Leave no TODOs, dead buttons, placeholder links, or fake success messages. If a feature is unfinished, hide it.

## 13. Phase 1 is done when

- [ ] Every Phase 1 feature works from start to finish with sample data
- [ ] The production build correctly refuses sample or unreviewed records, proven by a test
- [ ] Tests cover mixed outcomes, appeals, acquittals, overlapping amounts, unknown amounts, and Manila dates
- [ ] All performance budgets pass, with measured results shown
- [ ] No serious or critical axe issues, and a manual keyboard pass is complete
- [ ] All three experience tiers are tested, including blocked and very slow scripts
- [ ] Every page passes the swap test, with screenshots as evidence
- [ ] Rooms read fully without JavaScript, and saved rooms open offline
- [ ] Share cards display correctly and carry the sample label where needed
- [ ] README, editor guide, threat model, and deployment guide are written

**Final report:** Tell me what works, what you measured, what you could not test, and what needs a human before launch. Never claim a check you did not run.

**Start now with the one-page plan, then the three design directions.**
