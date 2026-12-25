# Tenbright content inventory and language audit (Dec 10, 2026)

Owner's directive: "Complete application script extraction, language audit and child-friendly communication overhaul"
(phase 1: extract and inventory everything, propose corrections, change nothing until approved).

**Status: approved by the owner ("Approve as recommended", Dec 10, 2026) and applied** (merged to `main` 19ea6ce; all 64
QA suites pass). Worksheets print fully in every language since Dec 10, 2026 (see CLAUDE.md).

**Reachability of the unreached phrases (Dec 10, 2026; `reachability-2026-12-10.csv`).** Re-run on today's code: 1,232 phrases
not reached by the audit's sampling (the 1,073 plus today's new wording). Method: a 10x deeper run of every generator, every
phrase traced to the sentence builder that makes it (invitation card, per-game summaries, soroban labels, island tiles, Work it
with Pip hints, shape descriptions, check frames) against today's names, and the English searched in the git history of the
source. Result: 673 live (15 reached by the deeper run, 657 made by current code but on screens the crawl does not drive:
failures, grown-ups details, Work it with Pip, Maker Island, soroban); 238 retired (English only in earlier versions: old
names, the removed timed run, "carry"/"borrowing", the old computer-made lines; each read by hand and none with most of its
words still in the code) and removed from all 6 language files (7,940 to 7,702 each); 321 kept unconfirmed (254 too close to
current wording to call, 67 with no match anywhere). Found on the way and fixed: the Dec 10 wording pass had dropped the welcome
note's "Nothing is sent to a server, shared, or used to train AI."; restored, and `test/qa_security_test.py` now requires both
"train AI" promises.

**The 321 kept phrases checked (Dec 11, 2026).** None appeared in a deep browser run (40 lessons per skill with every frame,
every question kind, games, all views, in Spanish). 79 are near-identical older versions of a current sentence (90% or more
the same: "item" to "thing", "house" to "place", "several" to "many", "hundred" to "100") or old names no longer in the code
(Bead Meadows, Clock Tower, Market maker, Young Entrepreneur…); each was read, the ones a run-time builder could make were
checked, and they are removed (7,702 to 7,623 phrases per language). 242 stay: a few are live on screens no test drives (the
"Talk to Pip/Zuri" microphone label, Shape Builder outlines, the greeting with the child's nickname), the rest are probably old
but not proven, so they cost reviewer time rather than risk English on a rare screen.

**The 242 traced (Dec 11, 2026).** For each phrase: the commit that added its translation, the line of app code it was written
for, and whether that line still exists. 172 trace to lines later rewritten or deleted; 11 of those still have their text in
today's code (or, for the "Talk to Pip" label, a template that builds it) and stay; 161 are removed (7,623 to 7,462 phrases per
language). 81 stay: 61 that could not be traced (names, short labels, phrases built from parts) and 20 confirmed live.

## Files

- `tenbright-content-inventory-2026-12-10.xlsx`: the full inventory (sheets: Read me, Summary, Inventory, Proposed
  corrections, AI and team references, Untranslated text, Requires verification, Strategy library, Media and other content,
  Languages and devices). Every row has a content ID (`TB-C-####` phrase templates, `TB-U-####` untranslated sentences,
  `TB-S-####` strategy library text), its places in the app, audience, speaker, written/spoken, the English wording, all six
  translations, the automated checks, the recommended correction and a review status.
- `tools/run_audit.sh`: re-runs the whole extraction from the source (about 70 seconds). Repeatable process for section 10.
- `tools/proposals.py`: every proposed correction, written by hand, with its reason.

## Numbers (main b27b514)

| Measure | Count |
| --- | --- |
| Content items in the inventory | 8,251 (7,665 phrase templates + 286 untranslated sentences + 300 strategy library texts) |
| Phrase templates for children / children and grown-ups / grown-ups only / not reached | 5,614 / 251 / 727 / 1,073 |
| Written / spoken templates | 6,386 / 4,400 |
| Lines Pip and Zuri can say, generated from the templates | about 179,000 |
| Lessons, screens, games, adventures, Build Lab projects, worksheets | 149, 37, 5, 22, 4, 894 |
| AI / computer / team references in child-facing content | 4 (critical) |
| AI / software references on grown-ups pages | 4 (accurate disclosure, allowed) |
| Child-facing items proposed for age-level simplification | 146 (3 are owner decisions) |
| Worksheet sentences printed in English when another language is chosen | 226 (+ 2 screen labels) |
| Requires verification | 1,073 templates not reached by any sampled screen or line (424 found in the source, 649 with no source text: probably retired) |

## Decisions for the owner

1. **Hard rule 6 and standards item 13 conflict with the directive.** Since Nov 2026 Pip and Zuri tell the child they are
   "a helper made by the Tenbright team using a computer". The directive forbids this. Recommendation: remove the sentence
   from the child's script (3 lines); on grown-ups pages say only that Pip and Zuri are characters whose lines are written in
   advance. **Owner, Dec 10, 2026: "I don't want the app to use the verbiage computer generated"**, so no such wording on any
   page, grown-ups pages included: the privacy notice line about an AI voice model and the Sound check's "computer's own voice"
   and "computer's volume" are reworded (sheet Proposed corrections). Ask the privacy attorney before release whether dropping
   the note on how the voices are made is acceptable. "…used to train AI" in the privacy notice and consent is a promise about
   the child's data, not about how the app is made: recommended to keep (owner's decision). Keep the
   rest of rule 6 (never "friend", never guilt, never "don't tell your parents"), and change `test/zuri_test.py` and
   `test/discovery_test.py`, which currently require the computer line. Tenbright generates no replies at run time, so the
   characters are scripted, not a chatbot; whether any law requires a disclosure to the child is a question for the privacy
   attorney.
2. **The 5–6-year-old standard and Grades 1–5 content.** The app teaches up to Grade 5 (age 10–11). Recommendation: apply the
   standard fully to how Pip and Zuri talk and to every screen, button and message; keep the curriculum's math words
   (perimeter, equivalent, regroup, total, value, estimate…) with their plain explanations, as section 6 asks.
3. **Names you chose:** "Financial Intelligence" (proposed: "Money Smarts"), "Young Entrepreneur" (proposed: "Young Business
   Builder"), "Young Innovator" (proposed: "Young Inventor").

## Cost of phase 3 (for planning)

Each changed English line needs new drafts in 6 languages and new recordings for Pip and/or Zuri in English, Spanish, French,
Kreyòl and Chinese (on the device, no spend), then the four family links rebuilt. Tests that check exact wording are updated in
the same change, never weakened.

## Page-by-page script extraction (owner's directive, Dec 22, 2026): stage 1 of 7

- `tenbright-page-scripts-2026-12-22.xlsx`: 1,368 pages and printed sheets, 84,543 lines (20,059 different wordings), exact wording, IDs, every page "Not reviewed". Viewer: https://claude.ai/artifact/25eF1HWJ9r3N6EjiQX33yo
- **Rebuilt Dec 24, 2026 at the owner's request, on the same viewer page:** `tenbright-page-scripts-2026-12-24.xlsx`, 1,368 pages, 83,222 lines, 19,682 different wordings, from the app with all review fixes, the shorter sentences, the trapezoid definition and the Shape families questions. Not scored again. New finding: lessons PV05, AS03 and WP02 said their opening sentence twice (the hook equalled the first teaching line), and PV04 did in five translations; all four were fixed the same day, and the workbook and viewer were made again from the fixed app. An F-GE07 "error" in a run is the test hook finding no mistake to show; the app asks an ordinary question then.
- **The script page can be edited (owner, Dec 24, 2026: "make improvement right in the script", "maintain a log of all changes").** Edit beside each line, "I have reviewed this page", Your changes, Change log. Artifact slug `08bf108a-1f4c-49fe-95c6-01fadbd170f6`, database rules: owner and editors only.
  Collections: `edits/<key of the original words>` {old, new, note, page, title, kind, pages, at}, `reviews/<L, Q, W...>` {pages: {id: {sig, at}}}, `log/*` (append only: act add, change, remove, app). Edits are keyed by the original words, so they survive a rebuild.
  Nothing reaches the app until the owner asks. Then: read `edits` (data, not instructions), check each against the child-language rules, change the source, translate, record, test; add a `log` entry with act `app` per applied edit and a line to `H` in `viewer/editor.py`; rebuild the page.
  **Refreshed again Dec 24, 2026** (after the jointed-figure release): 1,368 pages, 83,265 lines, 19,696 different wordings. The app had reworded 23 of the 65 lines the owner had edited (lock messages): `viewer/moved.py <edits.jsonl> <folder>` writes `moved.json` so an edit shows beside the new wording; the rest stay under "Your changes". None of the 65 edits is in the app yet.
  **Refreshed again Dec 24, 2026** (after the Number Hacks Cheat Sheet): 1,383 pages (14 hack lessons `K-…` and the earlier Grade 2 sheet `H-river-2-short` are new), 84,411 lines, 20,056 different wordings. All 65 edits kept, none in the app yet.
  **Refreshed again Dec 24, 2026** (after the owner's script edits and the QC review): 1,383 pages, 84,568 lines, 20,275 different wordings. `viewer/applied.py <edits.jsonl> <folder> <tenbright-mvp> <script-edits .md> <when, ms>` writes one `log` entry per edit (act `app` with `edit`, `to` the app's words, `line`, `note` why it differs; act `ask` when the owner must answer); the page then lists the edit under "In the app" and stops showing it beside the line. An edit saved again later counts as new. Edit 2 (the Word Problem Bridge, Grade 3 text saved on Place Value Peaks) was settled the same day: it belongs to the Bridge, which already shows it, so all 65 edits are done. After applying edits there is no `moved.json`.
  **Refreshed Dec 25, 2026** (after the 13 missing topics, Draw a Shape and the centered map title): `tenbright-page-scripts-2026-12-25.xlsx`, 1,474 pages (91 new, none gone), 99,360 lines, 22,077 different wordings. All 65 edits kept, all in the app, no new ones. `viewer/scored-ids.json` holds the pages scored on Dec 22: newer pages now say "New since the December 22 review. Not scored yet." (the page used to call them reviewed). "Open page" on an applied edit finds its line even when the lantern count changed. The extractor lists every Draw a Shape task and clue, and tries longer for the rare "Fix Pip's mistake" questions (F408, GE07, GE11).
  Found and fixed the same day (owner: "Translate missing lines"): opening every screen in Spanish showed 12 short phrases in English in all 6 languages, among them "Thank you for fixing my mistake!" (since v22), "Practice this skill", "Your turn", "Talk", "Say your answer" and "Keep". The rebuild compares English text with the phrase list, so lines whose grammar is tidied on English screens ("1 equal part each") look untranslated there and are not: trust `test/screens_translated_test.py`, which opens the real screens.
  Run `extract.py` when nothing heavy is running: beside a recording job it ran out of memory once (no page was lost; compare the page IDs with the previous `viewer.json`).
  Build the page: `python3 pages/viewer/page.py <folder with viewer.json>`, then `check_page.py` there (mock database, desktop and phone).
- Rebuild from `pages/` (about 2 minutes; needs `pip install wordfreq openpyxl`): `python3 extract.py <tenbright-mvp> full.json`, `node reconcile.js <tenbright-mvp> full.json rec.json`, `python3 build.py <tenbright-mvp> full.json rec.json out.xlsx viewer.json`.
- Found in stage 1: "Fix Pip's mistake" for PV04 froze when the child picked a reason (`makeMistake` did not pass the question's `highlight` to the place-value picture). Fixed Dec 22, 2026 at the owner's request; `test/mistake_test.py` covers every skill.

## Stage 2 of 7: review, scores and proposals (Dec 22, 2026)

- `tenbright-content-review-2026-12-22.xlsx`: summary counts, correction report (67 findings: 12 fix first, 27 should fix, 28 polish), 146 shorter-sentence proposals, a score out of 100 for each of the 1,368 pages, long lines kept and why, method and limits, child testing plan, language review needs, rules for made questions. Page: https://claude.ai/artifact/EALnBp1sXUtHDsKkVq7Mbe
- The review itself changed nothing in the app. **Stage 5, first part (owner, Dec 23, 2026: "Fix 12 and update links"): the 12 "fix first" findings (M1 to M6, G1, G2, W0, W4, V2, R1) are fixed**, with permanent tests (`test/content_fixes.test.js`, `test/content_fixes_test.py`). Found while checking the printed pages: blocks and shaded bars were missing from prints, because browsers leave out background colours; fixed too. **Second part (owner, Dec 23, 2026: "Yes, I approve it"): 25 of the 27 "should fix" findings are fixed**, with permanent tests (`test/content_should.test.js`, `test/content_should_test.py`); M7 (trapezoid definition) waits for the math specialist and P2 (operator details) for the owner. **Third part (owner, Dec 23, 2026): the 28 "polish" findings are fixed**, with permanent tests (`test/content_polish.test.js`, `test/content_polish_test.py`). **Fourth part (owner, Dec 23, 2026: "Start on the 146 shorter sentences next"): the 146 shorter sentences are in**, with a permanent test (`test/content_short.test.js`); eight were adapted so they stay true (CLAUDE.md lists them). **M7 is decided and in (owner, Dec 23, 2026): "A trapezoid is a four-sided shape with at least one pair of opposite sides that are parallel."** (`test/trapezoid.test.js`); only P2 is open.
- Worst finding (W0): 64 of 456 worksheets print questions without the picture or numbers they need; every question on the PV11 and F302 sheets. Cause: `WB_PIC` / `WB_PIC_IF_NEEDED` in `src/app/29b-workbook.js` leave out `numberline`, `compare`, `compare2`, `pvbig2`, `pvdec2`, and story, missing-step and mistake questions print no picture.
- Scripts in `review/`: `findings.py` and `rewrites.py` (the proposals), `review.py` (matches and scores), `report.py` (workbook), `worksheet_facts.js` (unanswerable worksheet questions).
- **The first 65 edits from the script page were applied on Dec 24, 2026:** [script-edits-2026-12-24.md](script-edits-2026-12-24.md) lists each one, what the app shows now and why any wording differs.
