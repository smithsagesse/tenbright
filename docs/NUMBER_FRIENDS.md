# Every Number Has a Friend (Number Intelligence System)

Owner's directive: "Integrate a comprehensive, research-informed Number Intelligence System" (Dec 11, 2026).
Integration assessment: https://claude.ai/artifact/NQVCTfRanwbbKhwLuSBm9V
**Owner's decision (Dec 11, 2026): "Approve as recommended".** That approves the six recommendations and the six-phase plan:

1. No percentages or ratios (the no-percent rule for Grades 1-5 stands).
2. No times recorded for children. Fluency = spaced rechecks right on the first try, without a hint, on 3 different days.
3. "Explain your thinking" by choosing a reason, putting steps in order (Teach Pip) or telling a grown-up from a worksheet
   prompt. Children never type; nothing about their words is stored.
4. Phases 1-4 store nothing new. A per-strategy or per-fact record would need privacy notice v1.6 (decision before Phase 5).
5. Baseline on held-out items before the hacks; no outcome claim until the pilot reports (scorecard EE5, EE6).
6. "Friendly number" (a number ending in 0) is renamed "round number", so "friend" means only a number bond.

## Phases

| Phase | Content | Status |
| --- | --- | --- |
| 1 | Number bonds to 10 (NB01, Grade 1, 1.OA.C.6) and to 20 (NB02, Grade 2, 2.OA.B.2); bond picture taught (was a trial strategy); think adding first for taking away within 20; round number rename | Built Dec 11, 2026 |
| 2 | Number Friends pictures and animations (7, each with a still version); Pip's lines | Built Dec 11, 2026 (owner approved the pictures: "Approve as recommended") |
| 3 | Ways for multiplying and dividing; Grade 3 division facts within 100 | Built Dec 11, 2026 (owner's go-ahead to continue; math specialist review still open) |
| 4 | Number Friends Challenge (6 stages, harder through reasoning, no clock, no score, never changes mastery) | Built Dec 11, 2026 |
| 5 | Number Hack box on worksheets; parent card from answers already kept; notice v1.6 decision | Built Dec 11, 2026 (no new stored data); the v1.6 decision is still the owner's |
| 6 | Specialist and native-speaker review, baseline, pilot (owner-led) | |

## Phase 1 as built

- **Skills.** NB01 and NB02 are new leaves in the Addition Adventure (river), appended last like the data skills: no existing
  skill lists them, so saved progress and the Discovery Adventure's 42 walks do not change. Three kinds of question
  (`bondItem` in engine.js): a missing part, a missing whole, and taking away as a friend question (9 − 4 = ?, first step
  "Think adding: 4 + ? = 9."). Clues reuse MP1 (added the numbers shown) and M12 (one short).
- **Picture.** Model `{ type: 'bond', whole, parts, hide }`, drawn by `bondHtml` (24-pictures.js) on the light paper card;
  the unknown circle shows "?" until the last step of a worked example. Its description is a translated sentence.
- **Think adding first.** `WAY_ORDER['−']` starts with `think-add`, which only fits within 20, so the first other way
  offered for a take-away fact to 20 is think adding. The lesson's own way is unchanged.
- **Fingers.** NB01's home activity uses fingers ("Hold up 7 fingers on two hands"); nothing discourages them.
- **Strategy library.** "Number bonds picture" is now a taught strategy (NB01, NB02, C104, C107, AS03); the three other
  trials stay in the pilot.
- **Rename.** AS09 "Make a round number", the round-number ways, lessons, library name; 14 phrases replaced in all 6 languages.
- **Languages.** 47 phrases machine-drafted in es, fr, ht, zh, ar, ko (pending native-speaker review); 7,495 per language.
- **Tests.** `test/number_friends_test.py`; engine.test.js (bonds: 40,000 questions; think adding first); explain,
  strategies and use-it unit tests.

## Phase 2 as built

- Seven pictures drawn in code (`src/app/26a-number-friends.js`, `src/styles/19d-number-friends.css`): friends of 10, a number
  splits into friends, taking away as a friend question, make a ten, doubles (with Zuri's face), times 9 (ten rows take away
  one), dividing as a friend of multiplying. Review page: https://claude.ai/artifact/JgVv6ExoRTSWKe1eXyVeyG
- `NF_SKILL` maps 12 lessons to a picture (C104, NB01, NB02, C107, C103, AS01, AS03, AS02, AS05, C105, MU10, MU13); the
  picture is the lesson's second frame, right after the hook, with Pip's line (`NF_LINE`). Fixed example numbers, so the
  lesson's own answer is never shown early.
- Every piece is drawn in its final place; with motion on, a one-time CSS animation (fill `backwards`) plays it in, under
  3 seconds; Still, reduced motion and a paused lesson show the finished picture. Nothing flashes or loops.
- 15 sentences machine-drafted in 6 languages (7,510 per language); clips recorded in English, Kreyòl, Spanish, French, Chinese.
- Tests: `test/number_friends_test.py` (each picture on frame 2 of its lessons only, still under reduced motion, plays once with
  motion on, recorded clips, no English left in es, ar, ko, no sideways scroll on a phone).

## Phase 3 as built

- **DV01 Division facts within 100** (Grade 3, 3.OA.C.7 with 3.OA.A.2 and 3.OA.B.6), a new leaf in Multiplication Mountain
  after MU13. Four kinds: 56 ÷ 7 by thinking 7 × ? = 56, sharing equally, making groups of a size, and fact families. Every
  answer is a true fact within 100 with divisor and quotient 2 to 10; the picture is the existing groups model (`divgroups`).
  Clues reuse MN4 (took away instead of grouping), M15 (added) and M18 (a neighbour fact). Grade totals 22, 43, 36, 29, 22.
- **Ways to multiply and divide** (`E.WAYS`): double then double again (× 4, × 8), ten groups take away one (× 9), split into
  5 and the rest (× 6 to 9), skip-count (a factor of 2 to 5); think multiplying, halve then halve again (÷ 4, ÷ 8), count by
  groups (quotient up to 5). Each is offered only where it fits; every step is a true number sentence ending at the answer.
  Lesson ways: MU08 double again, MU10 ten less one, MU11 five and more, MU13 and DV01 think multiplying.
- **Pilot list** (`E.WAYS_PILOT`) grows from 13 to 20 skills (MU08, MU10, MU11, MU12, MU16, MU13, DV01), so Another way, Teach
  Pip and the worksheets' two-ways section now include multiplying and dividing. `sentenceTrue` and Teach Pip read × and ÷.
- The DV01 lesson shows the dividing Number Friends picture. 39 sentences machine-drafted in 6 languages (7,549 per language).
- Tests: engine.test.js (20,000 division questions), ways.test.js (every way of the 20 pilot skills), explain.test.js,
  number_friends_test.py (DV01 kinds, clue, lesson; Another way on MU10; Teach Pip with × cards).
- **Open:** the math specialist review the plan names for this phase is the owner's to arrange.

## Phase 4 as built

- **Number Friends Challenge** (`E.GAMES.friends`, `friendsRound` in engine.js), a game in the Math games list, locked until
  C104 is lit. Six stages, each opened by its skills (`gameLevel`): 1 the friend that makes 10 (C104), 2 take away by thinking
  adding (NB01, AS03), 3 the missing friend within 20 (NB02), 4 which way works for this sum, from three way names of which
  exactly one fits (AS01, AS02), 5 use the times fact you know (10 × x for 9 × x, 2 × x for 4 × x; MU08, MU10), 6 dividing as a
  friend of multiplying (MU13, DV01). A round comes from the newest open stage about half the time, otherwise from an earlier
  one, so harder means more kinds of reasoning, never a clock.
- The plan named seven stages; Teach Pip and Many names, planned as stages 4 and 5, already run inside lessons, so they were
  not copied into the game. "Fix Pip's hack" is left for later (it needs a way shown where it does not fit, with a reason).
- Same game rules as the others: a miss gets a clue, a second miss shows how, five rounds, no time, no best, no score; the
  game never changes mastery; plays are kept as for every game (already in the notice and the 13-month clean-up).
- 15 sentences machine-drafted in 6 languages (7,564 per language); clips recorded in 5 languages.
- Tests: engine.test.js (24,000 rounds: right answers, exactly one fitting way, true steps, no clock or score words),
  qa_nostreaks_test.py (the game screen), number_friends_test.py (locked state, five rounds, a which-way round with clue and
  "here is how", end screen).

## Phase 5 as built

- **Worksheet Number Hack box** (`hack` in `E.worksheetPlan`; `29b-workbook.js`): on every sheet of the 20 skills that have ways,
  after the worked example: the lesson's way (name and one-line reason), a worked problem with its true steps, "Fingers and beans
  are good helpers." on Getting started sheets, and three problems the same way fits; their answers are on the answer key. The box
  draws from its own random stream, so every sheet code made before prints the same questions.
- **Grown-ups card "Number Friends"** (`friendsParentHtml`): what number friends are, "Fingers are welcome.", the ways the child
  has met (the lesson ways of pilot skills the child has practised), how often the Number Friends Challenge was played, and a home
  activity. Built only from data already kept; nothing new is stored (checked by `number_friends_test.py`).
- **Not built, by design:** a per-strategy or per-fact record ("which way the child picks", fact-by-fact fluency). That needs privacy
  notice v1.6, which is the owner's decision.
- 11 phrases machine-drafted in 6 languages (7,575 per language); printed or on the grown-ups page, so no recordings.
