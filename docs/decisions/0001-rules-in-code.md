# 0001. Fairness rules that live in the code

Date: 2026-12-22

| Decision | Why |
|---|---|
| **No field for party or administration** | A field that exists will one day be sorted into a scoreboard. The Method page shows cases per decade instead, so gaps are visible |
| **No single status for a person** | Status is worked out per charge. No code path can print one label for a person |
| **All stamps are the same red and size** | Shape, icon, and words tell them apart. If red meant guilty, a charge would look like a conviction, and an acquittal would look quieter |
| **"2 sa 12" counts filed charges only** | A complaint that never reached a court could not have ended in a conviction. It is shown separately, never hidden |
| **Four kinds of amount are never added together** | An allegation and a court finding are different facts. Amounts that describe the same money share a group and are counted once |
| **The clock starts at the first filing in court and stops only at a final decision** | An appeal is not the end. Days are counted by the calendar in Manila, not by the visitor's clock |
| **Approval is tied to a hash** | "Approved" means these exact words. Links, the reply address, and the memos need it too, because one changed hotline link could put a visitor at risk |
| **A takedown needs no approval** | Publishing should be slow. Removing something harmful should not be |
| **The year stays on the phone** | Pages for all years exist only for sharing. The offline worker never stores them, because the address would show the year |
| **No analytics at all** | The prompt allows cookie-free counts. None is simpler to explain and leaves nothing to leak |
