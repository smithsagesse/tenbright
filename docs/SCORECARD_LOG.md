# Scorecard log

One entry per feature or development decision, scored against `docs/COMPETITIVE_SCORECARD.md`. Newest first.
Format: date, decision, gate (pass/fail), criteria expected to move (ID before → after), criteria at risk, preservation
(suites, FEATURES.json id), effort, then the measured result once known.

| Date | Decision | Gate | Expected | At risk | Preservation | Effort | Measured |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | Off-screen workbook (owner's specification) | Pass (nothing printed or stored about the child; no outside URL or library) | PV2 report depth unchanged; adds a paper path for every skill (PV, CX off-screen practice) and retrieval away from the screen (EE); no criterion moves numerically until the pilot measures use | Page size +0.03 MB; translation backlog +70 phrases | `workbook.test.js`, `workbook_test.py`, id `workbook` | Large | 5,364 sheets and 51,189 answers verified; PDFs US Letter, 2-4 pages |
| 2026-12-04 | Math Tricks & Treats pilot built (owner: "approve as recommended"; weights adopted, EE6 added) | Pass (5 exclusions kept) | EE6 becomes measurable on the device (U until children use it); EE5 and CX via the pilot | Screen complexity: one card a session, skippable; translations +71 phrases | `ways.test.js`, `ways_test.py`, id `another-way` | Medium | Engine: 537,369 ways and 1,186,030 steps true; page 5.53 MB of 6 MiB |
| 2026-12-04 | Feature preservation guard and scorecard | Pass | TQ1 stays 4 and is now enforced (no suite can be weakened unnoticed) | None | `preservation_test.py`, id `preservation`; baseline 58 suites, 1,554 check lines | Small | Guard fails on a removed check, a deleted suite, a removed feature and an unclaimed suite (tested Dec 4) |
| 2026-12-04 | Split `src/app.html` into parts (retro-scored) | Pass | TQ1 4 (safer changes); no child-facing change | None (built page byte-identical) | `assemble.test.js`, id `source-split` | Medium | Built page sha256 unchanged; gate 56/56 |
| 2026-12-04 | 6 children per device, compact answers (retro-scored) | Pass | TQ4 data-loss risk removed (6 children at caps use 47% of storage, was ~100%) | None | `child_limit_test.py`, id `child-limit` | Small | 2.48 M characters at the caps |
| 2026-12-04 | Voice memory fix (retro-scored) | Pass | TQ3 kept within budget on low-memory devices | None | `audio_memory_test.py`, id `audio-memory` | Medium | +99 MB after choosing a child (was +4.8 GB) |
| 2026-12-04 | Background music, off by default (retro-scored) | Pass | CX1 unknown until G3; off by default protects EE (meta-analyses: near-zero or slightly negative effect) | CX3, EE5 if left on during hard tasks | `music_test.py`, id `music` | Medium | Not measured with children |
