# Tenbright Quality Standards

**Status:** permanent project standard (owner, Dec 2, 2026). **Applies to:** every change to Tenbright, by any developer or AI
assistant. **Rule:** read this document before building a feature; run the applicable tests after; do not call work done until
its gates pass. Quality is part of how Tenbright is built, not a step before launch.

Companion documents: `CLAUDE.md` (project memory and decisions), `source/tenbright-mvp/docs/design-system.md` (visual and
readability standard), `source/tenbright-mvp/docs/animation-system.md`, `docs/` (compliance and release plans).

---

## 1. How to use this document

**Before building**

1. Read section 2 (non-negotiable requirements). If the request conflicts with one of them, stop and say so: name the
   conflict, the rule that wins, and the option that keeps the rule. Owner decisions in `CLAUDE.md` outrank older notes.
2. Find the feature's place in the curriculum and the map (section 5). Nothing ships as an island.
3. Check section 4 for what the change must be tested with, and plan the tests before the code.
4. Score it (section 12): write the Feature Decision Record against `docs/COMPETITIVE_SCORECARD.md` (safety gate, criteria
   moved, criteria at risk, preservation plan, effort). A gate failure stops the work.

**After building**

1. `cd source/tenbright-mvp && node build.js` (fails on outside URLs, regex lookbehind, test hooks in the release page, a page
   over 6 MB, a missing doctype or viewport).
2. Run every applicable suite, then the full gate: `bash tools/qa/run_all.sh` (all suites, about 30 minutes, 3 in parallel).
3. Record clips for changed English lines (`python3 narration/record.py`, then `--speaker zuri`) and add translations for
   every new English key in all five languages.
4. Refresh `app/` from `dist/` (never `test.html`), merge on green, update `CLAUDE.md` with what changed and why.
5. Preservation (section 12): add the feature to `test/FEATURES.json` with its suites and scorecard categories, then
   `python3 test/preservation_test.py --update`. Add the line to `docs/SCORECARD_LOG.md`.

**Definition of done** (every item, every change)

- [ ] No conflict with section 2; any resolved conflict written in `CLAUDE.md`.
- [ ] Every number a child sees comes from the engine; new math has engine tests with thousands of generated cases.
- [ ] Plain-words lesson builder, clue codes for predictable mistakes, "Where will I use this?" line (new skills).
- [ ] Readability standard met (section 6); `test/readability_test.py` and axe pass in light and dark.
- [ ] Phone (375 px), tablet (820 px) and desktop (1280 px) checked by screenshot, not only by tests.
- [ ] No new kind of stored data without a privacy-notice version bump (section 8).
- [ ] Translations (5 languages) and recordings (both voices) complete; `i18n_test` and `audio_test` pass.
- [ ] Feature preservation: the new feature has its own regression suite(s) in `test/FEATURES.json`; no existing suite
      lost checks (`test/preservation_test.py`); the suites of the features it touches were run and pass.
- [ ] Scorecard: FDR written; expected and measured criterion changes in `docs/SCORECARD_LOG.md`.
- [ ] Full suite green; build passes; `app/` refreshed; `CLAUDE.md` updated.

---

## 2. Non-negotiable requirements

These hold for every release. A change that breaks one is a P0 or P1 defect (section 10), whatever else it improves.

**Product**

1. **The Map is the home screen** (the Tenbright Discovery Universe). Nothing replaces it.
2. **The Tenbright Journey complements the map** (the path view and the next stop), one tap from it. It never becomes the home
   screen or an organizing score.
3. **Mastery, not engagement.** Progress (lanterns, badges, the next stop) comes only from demonstrated understanding: the mastery
   gate (10 independent answers, 90%, two formats, estimate 0.95, plus story, missing-step or reason evidence). Clicking cannot
   advance a child. Games, labs, the Shape Lab and adventures never change mastery.
4. **No streaks, no points.** No daily streaks, consecutive-day counters, points, XP, hidden point totals, leaderboards,
   attendance rewards, penalties or losses for breaks, timers on ordinary practice, or speed scoring. Recognition is only for
   things the child did (finished, fixed, explained, lit). Children may stop and return at any time without loss.
5. **Cursive is selective.** Only the map's place names, its category headings, the map title and the discovery card title, each
   with a print twin. Questions, answers, instructions, lessons, feedback and navigation are always print.
6. **Readability first** (section 6). No child should strain, squint or zoom to read a question.
7. **Shape Families and every new strand join the curriculum**: skills in the engine, a place on the map, stones on the Journey,
   prerequisites, plain-words lessons and placement rules.

**Hard rules** (from `CLAUDE.md`, restated because tests enforce them)

8. No child data leaves the device. No analytics, trackers, ads, outside fonts, CDNs or outside URLs in the build.
9. Adult gate (18+) and recorded parental consent before any child profile; no path around consent.
10. Children never type free text; no real name, photo, voice recording, location or contacts.
11. No LLM-generated math at run time. Pip and Zuri phrase; the engine computes.
12. Praise strategy, not smartness. Mistakes are clues: no red X, no buzzer, no shaming words. Same math words every time.
13. Pip and Zuri never mention a computer, AI or the team, and no page uses "computer generated" wording (owner, Dec 10, 2026); never "friend", never guilt, never "don't tell your parents".
14. No IQ, brain-training or outcome claims.
15. Child targets at least 64 px (primary 88 px); audio-first instructions with captions; no flashing above 3 per second.
16. Answer records older than 13 months are deleted on the device; the grown-ups PIN is stored only as a salted hash.
17. Owner approval for phase gates, spend and any release to families.

---

## 3. Architecture facts that shape testing

- One HTML page (template `source/tenbright-mvp/src/app.html`, whose styles are `src/styles/*.css` and app code `src/app/*.js`,
  joined by `src/assemble.js`) plus `engine.js` (math), `shapes.js` (shape catalog and drawing),
  `explain.js` (plain words), `content.js`, `speech.js`, `strategies.js`, `i18n.js` and five language files. `build.js` inlines
  them into `dist/index.html`. Installable and offline (`sw.js`).
- **No backend, database, API, server accounts or cross-device sync** by design: everything is stored in `localStorage` on one
  device. Server, API, database and load tests do not apply until the planned backend exists (open item 4, needs verifiable
  parental consent and legal review). Account tests mean the on-device profiles, consent, PIN and secret pictures.
- Test hooks exist only in `dist/test.html` (`window.__tb…`); the release page must never contain them (compliance F11).
- Tests: Node suites (`test/*.test.js`) and Playwright suites (`test/*_test.py`) against `dist/test.html` in full Chrome at
  `/usr/bin/google-chrome`. axe-core is vendored (`test/axe.min.js`).

---

## 4. Testing procedures: what to run for which change

| Change | Must pass (in addition to the build) |
| --- | --- |
| Engine math, a new skill, clues | `engine.test.js`, `explain.test.js`, `useit.test.js`, `qa_content.test.js`, the strand's own suite |
| Lessons or wording | `explain.test.js`, `language_test.py`, `qa_reading.test.js`, `i18n_test.py`, `audio_test.py`, `zuri_test.py`, `qa_narration_test.py`; then `tools/narration/pron_audit.py` and `narration/record.py` (both voices) |
| Speech, symbols, narration, audio | `speech.test.js`, `qa_narration_test.py`, `audio_test.py`, `zuri_test.py`; follow `docs/narration-standard.md` section 7 |
| **Language system, narrator, lesson engine or music** (owner, Dec 5, 2026: permanent) | `narration_parity_test.py` (every instructional event in every language against English, on an emulated iPhone and an English-only computer: same events narrated, the right language only, recordings where a language has them) and `audio_lang_test.py`: all six languages, music and narration checked separately, on an emulated iPhone (tap-to-unlock audio, "interrupted" state, dropped speech, iPhone voice list with and without a Kreyòl voice), the 5-round switching stress test en > es > fr > ht > zh > ar > en, lesson navigation and the retry. Plus `music_test.py`, `audio_test.py`, `pause_test.py`. Emulation is not a physical device: report which evidence is automated, emulated or physical, and never claim a physical iPhone test that did not happen. Never fall back to an English or French voice for another language. After any wording change in another language, re-record it (`narration/record_lang.py --lang <l>`; the cache keeps what is unchanged). |
| Any screen or style | `readability_test.py`, `i18n_test.py` (axe, all languages), `keyboard_test.py`, `qa_visual_test.py` (compare) |
| Map, Journey, navigation | `map_test.py`, `shapelab_test.py`, `e2e.py`, `qa_scenarios_test.py` |
| Stored data, profiles, consent | `data_safety_test.py`, `separation_test.py`, `qa_security_test.py`, `e2e.py` |
| Games, labs, Shape Lab, adventures | their own suites plus `qa_nostreaks_test.py` |
| Anything | `bash tools/qa/run_all.sh` before merging |

**The 15 disciplines and where each lives**

| Discipline | Automated | Manual or blocked |
| --- | --- | --- |
| 1 Functional | `e2e.py`, `features_test.py`, every feature suite | Exploratory pass per release (section 11) |
| 2 Unit and component | `*.test.js` (engine, explain, strategies, shapes, labs, island, path, use-it) | |
| 3 Integration | `qa_scenarios_test.py`, `map_test.py`, `shapelab_test.py`, `adaptive_test.py` | |
| 4 End to end | `qa_scenarios_test.py` (new child to first lesson; struggle to mastery; Shape Lab; resume) | Cross-device: blocked (no sync by design) |
| 5 Math accuracy | `engine.test.js`, `explain.test.js`, `qa_content.test.js` | Specialist review of wording and grade fit |
| 6 Child usability | `qa_reading.test.js` (cognitive load proxies) | Supervised sessions with children (Gate G3) |
| 7 Accessibility | `readability_test.py`, `i18n_test.py`, `keyboard_test.py` | Real screen readers (VoiceOver, TalkBack) |
| 7b Narration and audio | `speech.test.js`, `qa_narration_test.py`, `audio_test.py`, `zuri_test.py`, `pron_audit.py` | Listening review by speech and math professionals; devices and headphones (`docs/narration-standard.md` section 8) |
| 8 Visual regression | `qa_visual_test.py` (18 screens, baseline in `test/visual-baseline/`; `--update` re-records after a reviewed design change) | Review of any flagged difference |
| 9 Cross-platform | Chromium at phone, tablet, desktop sizes | Safari, Firefox, Edge, real devices |
| 10 Performance | `qa_perf_test.py` (budgets in section 9) | Low-end Android device |
| 11 Security and privacy | `qa_security_test.py`, build checks | Attorney review (open item 3) |
| 12 Data integrity | `data_safety_test.py`, `qa_scenarios_test.py` (resume) | Long-term device storage eviction |
| 13 Adaptive learning | `adaptive_test.py`, `discovery_test.py`, `qa_scenarios_test.py` | Pilot study |
| 14 Regression | `tools/qa/run_all.sh` | |
| 15 Release acceptance | Section 11 checklist | Owner sign-off |

---

## 5. Educational guidelines

- **Correctness:** every answer, step and choice is computed by the engine. Every number sentence shown is true. A choice
  question has exactly one correct choice and no duplicate choices. Answer checking accepts equivalent forms the question allows
  (0.30 = 0.3) and nothing else.
- **Explanations:** one plain step per engine step, same order, ending with the same number sentence; sentences of 16 words or
  fewer; never "borrow", "carry", "times by" or filler words; "regroup", "multiply", "fewer"; "100" for the amount.
- **Misconceptions:** every predictable wrong answer has a clue code with a kind, specific clue that says what to look at next,
  never only "try again". Clue codes are unique.
- **Grade alignment:** each skill names its Common Core standard; anything beyond the standard is flagged as an extension.
  Prerequisites form a graph without cycles; new strands are leaves until placement is re-validated.
- **Reading level:** child-facing instructions and questions aim at or below the skill's grade (section 7 of
  `qa_reading.test.js` reports sentences far above it). Prefer short sentences, common words, one idea per sentence.
- **Emotional safety:** mistakes are clues; a second miss shows how, kindly; no red X, buzzer, countdown or comparison with other
  children. Celebrations name the strategy, not the child's talent.
- **Learning effectiveness indicators** (measured on the device, reported to parents, studied in the pilot): share of answers
  given independently (hint level 0 or 1); first-try accuracy on the spaced rechecks 7, 30 and 90 days after a lantern lights (`CHECK_DAYS`); transfer (story) and
  reason evidence per skill; time from first try to mastery; clue recovery rate (right after a clue). Claims about learning
  outcomes need the pilot study (owner item 9) and an educator-reviewed assessment, never marketing language.

## 6. Accessibility and readability standard

Full rules: `docs/design-system.md` ("Readability standard"). Summary of the gates:

- All text at least 7:1 contrast (WCAG AAA), large text at least 4.5:1; WCAG 2.2 AA is the legal minimum, AAA is Tenbright's
  bar. Secondary text uses `--muted`; never mid gray, never faded with opacity.
- Nothing visible under 15 px; hints 17 px; questions in words 24 to 34 px; word answers 22 px; questions, answers, speech and
  feedback bold; never negative letter spacing in child text.
- Keyboard: every control reachable and visible focus ring; dialogs trap focus and close on Escape.
- Screen readers: every picture that carries information has a description from translated pieces; decorative art is hidden.
- Disabled controls keep readable words and a dashed outline; state never by color alone.
- Phones keep 64/88 px targets and no sideways page scroll; text never clipped or overlapping.

## 6b. Narration standard (Dec 2, 2026)

Full rules: `source/tenbright-mvp/docs/narration-standard.md`. Summary of the gates:

- One narration engine (`speakable()` in `src/speech.js`) for recordings, clip playback and the device voice; no local math-to-words code.
- What a child hears keeps every symbol's meaning: money, cents, degrees, comparison signs, parentheses, a missing number, ordinals
  and counting units are spoken as words; no stray letters; commas are pauses between clips.
- Pronunciation: lexicon entries for words the model gets wrong; every word reviewed against CMUdict (`pron_audit.py`).
- Recordings: speech at -20 dBFS (within 1.5 dB per voice, voices within 1.5 dB of each other), no clip over 0.9 peak, median rate at
  most 205 words a minute; at most 0.2% of sentences without a recording.
- Listening: a Standard and a Slower pace; one voice at a time; a speaker button to replay every question, lesson step, clue and
  activity; words always on screen.
- Third-party material only after a row in `docs/THIRD_PARTY_REGISTER.md` with a verified licence; non-commercial, no-derivatives and
  research-only material is excluded.
- Narration quality is never approved from automated checks alone: a human listening review is a release gate (section 11).

## 7. Child usability guidelines

- One task per screen; the main action is the one gold button. Instructions at most two short sentences, always spoken.
- A first grader must be able to act without reading: audio, a picture and a single clear control.
- Navigation: the map, a back button with a word ("Map", "Shape Lab"), the next stop. No dead ends; Escape and Back always work.
- Feedback within 100 ms of a tap; never punish exploration.
- Usability claims require observing children (Gate G3 plan: 5 to 8 children aged 7 to 9, parental consent, no recording of
  children's faces or voices, a safeguarding adult present).

## 8. Security and privacy standard

- Build fails on any outside URL; the page carries a Content-Security-Policy allowing only its own files.
- Stored data: only what the privacy notice lists; a new kind of data needs a notice version bump and re-agreement.
- PIN salted and hashed; secret pictures salted and hashed; nickname and every stored string escaped on output (no HTML from data).
- Retention: 13-month clean-up on load; "Erase everything" and per-child delete remove all keys.
- No third-party scripts, analytics or ads. No dependencies are loaded at run time.
- Compliance is never claimed from tests: COPPA, FERPA and state laws need the licensed attorney's review (open item 3).

## 9. Performance and reliability budgets

Measured by `test/qa_perf_test.py` on the cloud test machine (Chromium, desktop and throttled phone profile). Budgets:

| Measure | Desktop budget | Phone profile (CPU slowed 4x) |
| --- | --- | --- |
| Release page size (bytes on disk) | at most 6 MiB, 6,291,456 bytes (build fails above) | same |
| First screen visible (file or local server) | at most 2.5 s | at most 6 s |
| Map render, including the first painted frame | at most 300 ms | at most 900 ms |
| Question render (95th percentile, including paint) | at most 150 ms | at most 450 ms |
| JS heap after 200 questions | no growth above 25% between 100 and 200 questions | same |
| Long tasks while answering | none over 200 ms | none over 600 ms |

Render times include the painted frame, not only the JavaScript: the night sky once cost 1 s of painting per map visit with
20 ms of script (TB-QA-004). Large painted effects (page-tall gradients, blur) belong on one kept layer, never on the element a
render replaces. Page size on Dec 2, 2026: 5,259,198 bytes, 1.03 MB under the 6 MiB (6,291,456-byte) budget. The five translations are 3.2 MB of it (61%), the app
code 1.1 MB, the engine and lessons 0.5 MB, fonts 0.2 MB. Every new English sentence adds five translations, so watch the
build's byte count; loading each language only when it is chosen (a separate cached file) is the remedy when headroom gets
below 0.5 MB. The sky layer's page colour (`html.sky-on body`) also keeps contrast checkers honest: a fixed layer with a negative z-index is invisible to axe.

Reliability: unreadable saved data is copied aside and never overwritten; a second tab cannot overwrite; failed saves warn the
parent; every interrupted session resumes without losing a lit lantern.

## 10. Defect classification and register

| Severity | Meaning | Release rule |
| --- | --- | --- |
| **P0 Critical** | App-wide failure, data loss, child data exposure, security hole, consent bypass | Blocks everything; fix now |
| **P1 High** | Wrong math or explanation, major feature broken, unreadable essential text, privacy issue, broken navigation path, a section 2 violation | Blocks release |
| **P2 Medium** | Limited feature defect, inconsistent layout, moderate readability issue | Fix before release unless the owner accepts it in writing |
| **P3 Low** | Cosmetic, minor polish | Schedule |

Each defect record: ID (`TB-QA-###`), screen or component, description, severity, steps to reproduce, expected, actual, root cause,
corrective action, verification (test name and result). The register lives in the latest QA report linked from `CLAUDE.md`.

## 11. Release acceptance criteria (quality gates)

Tenbright is **not** release-ready while any of these is true: an open P0 or P1; a broken essential learning activity; wrong
math or explanation; exposed child data; unreadable essential text; unreliable progress; a failing major navigation path; the
map or Journey contradicting section 2; streaks or points present; significant accessibility problems.

A release needs, with evidence in the QA report:

- [ ] Build passes; release page has no test hooks; `diff -rq source/tenbright-mvp/dist app` shows only `test.html`.
- [ ] `tools/qa/run_all.sh` all green (record the suite count and the log).
- [ ] No open P0 or P1; P2s fixed or accepted in writing by the owner.
- [ ] Visual regression reviewed; every difference intended.
- [ ] Security and privacy assessment documented; legal items listed as open, never as passed.
- [ ] Educational content verified by tests and, before public launch, by the subject specialist.
- [ ] Cross-device check on real iPhone, iPad, Android phone and tablet, and Safari, Chrome, Firefox, Edge (manual list).
- [ ] Usability sessions with children (Gate G3) before public launch.
- [ ] Narration: listening review of a sample of at least 300 lines per voice by a speech professional and an elementary math
      educator (all lexicon words, every spoken-math rule, both paces), on a phone speaker, a laptop and headphones.
- [ ] Every third-party asset in the build has a verified row in `docs/THIRD_PARTY_REGISTER.md`.
- [ ] Owner's written approval.

Never report a test as passed unless it ran and passed; mark tests not run and tests blocked by missing infrastructure as such.

---

## 12. Feature preservation and the competitive scorecard (owner, Dec 4, 2026)

**Feature preservation requirement.** Every enhancement must show, with tests, that everything that already worked still works.

- Every shipped feature is listed in `source/tenbright-mvp/test/FEATURES.json` with the suites that prove it works and the
  scorecard categories it serves. A new feature is not done until it has its own suite(s) there.
- `test/preservation_test.py` (in the gate) fails when: a feature loses its suites; a suite is not claimed by a feature; a
  feature disappears from the registry; a suite is deleted; or a suite has fewer check lines than its recorded baseline
  (`test/preservation-baseline.json`, which `--update` only raises). Weakening a test to make a change pass is a P1 defect.
- Lowering a suite's checks on purpose (a check moved or merged) is recorded with its reason
  (`--update --allow-drop SUITE "reason"`). Retiring a feature needs the owner's written approval, recorded under "retired".
- The full gate (`tools/qa/run_all.sh`, 0 failed) runs every existing suite on every change, so regressions anywhere block the merge.

**Competitive scorecard.** `docs/COMPETITIVE_SCORECARD.md` defines the categories, weights, 0–4 anchors, evidence grades and
the safety gate. Every feature and development decision is evaluated against it before work starts (Feature Decision
Record) and after (measured result), logged in `docs/SCORECARD_LOG.md`. Re-score Tenbright and competitors every quarter.
