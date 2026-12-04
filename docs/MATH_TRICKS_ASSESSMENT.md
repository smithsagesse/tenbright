# Math Tricks & Treats: integration assessment (Phases 1–4)

Owner's directive of Dec 4, 2026 ("Tenbright Math Tricks & Treats: Discover How Numbers Work"). This document covers Phases 1
to 4 and stops at the Phase 5 approval gate. Nothing has been built.

**Owner's decision (Dec 4, 2026): "approve as recommended".** All five decisions in section 8 are taken as recommended. The pilot
was built the same day (see section 9).

## Verdict

- **Integrate it as a teaching method inside existing lessons and practice, not as a new map destination.** This matches the owner's own recommendation.
- **About 60% of the directive already exists in Tenbright.** The genuine gaps are four:
  1. comparing two ways of solving the same problem;
  2. the child teaching Pip a correct method;
  3. seeing one number written many ways;
  4. a child-facing "Things I can do" record.
- **Pilot:** addition and subtraction, Grades 1–2 (about 20 skills). Measure the results, then expand.
- **Five items are excluded** because they break standing rules (section 3).

## 1. Phase 1: what Tenbright already has

| Directive item | Already in Tenbright | Gap |
| --- | --- | --- |
| A. Number Deconstruction | C104 Pairs that make 10, C109 Tens and ones, PV01/PV02, PV05 Expanded form, PV09 Flexible tens and ones, AS03 Fact families, the number-bonds trial method | **One number named many ways** across operations (12 = 10 + 2 = 6 + 6 = 15 − 3 = 3 × 4) |
| B. Make 10, 100, 1,000 | AS02 Make-ten strategy, AS05 Add by making a ten, AS09 Compensation, the "make a ten" and "friendly numbers" strategies | Bridging through 100 and 1,000 with 3-digit numbers (98 + 6, 495 + 8) is to be checked against AS09/AS11 before building |
| C. Tricks collection | Strategy library: 18 methods plus 4 trial methods. Each has why it works, when to use it, when not to, its origin and the research. Every skill teaches one method in its lesson. | Children see **one** method per skill; the library is on the grown-ups page |
| D. Multiple Ways to Solve It | None | **The largest gap** |
| E. Find the Missing Number | C107, MU13, missing-step questions, Build the Bridge, Number Detective | Covered |
| F. Pattern Detectives | PV07, MU15, F412, Number Detective, Maker Island's Pattern Path | Covered ("create your own pattern" exists on the island) |
| G. Real-World Math | "Where will I use this?" in every lesson, 22 money adventures, Build Lab, Maker Island | Covered |
| 8-step teaching sequence | Introduce, Visualize, Explain and Practice: the illustrated walkthrough, its models, and Work it with Pip. Apply: "Where will I use this?" Reflect: "Why did that work?" | **Compare** is missing. **Discover** (try before being shown) only partly exists. |
| Interactive ideas | Number Detective; Fix Pip's mistake (the child corrects Pip); "Why did that work?" (the child chooses the reason) | **Can you find another way? / Which way works best? / Teach Pip** |
| Personalization (understands, applies, recognizes, explains, transfers) | Mastery already requires independent answers plus story, missing-step and reason evidence. The misconception clues, explanation variants, spaced rechecks and the parent's Understanding states also exist. | "Solved it a different way" is not recorded as evidence |
| Confidence Meter | The parent's Understanding state for each skill | Nothing on the child's side |

## 2. Phase 2: educational feasibility

- **Comparing methods: the strongest support for the core gap.**
  - **Seventh graders (2007):** comparing two methods for the same problem gave larger gains in procedural knowledge and flexibility than studying the methods one after another (Rittle-Johnson & Star).
  - **Prior knowledge matters (later work):** the benefit is greatest when the child already knows one of the methods, and novices can be overloaded. That supports the directive's "start with one approach": **offer a second way only once the first is secure.**
  - **Caveat:** most of this work is in Grades 5–8. Use with first and second graders is an extrapolation, which the pilot should test.
- **Teaching Pip (the "protégé effect"):**
  - Students worked harder when learning to teach an on-screen character (Chase, Chin, Oppezzo & Schwartz, 2009; 8th-grade and 5th-grade science).
  - The effect on test scores is less certain: a later study found no link to knowledge scores.
  - It's cheap to build on Fix Pip's mistake; treat it as promising, not proven.
- **"Discovery before instruction":**
  - For young children meeting a new idea, worked examples first are better supported; that is why Tenbright's lessons work this way.
  - Recommendation: keep the worked example first for **new** skills, and use "try it first" only for review questions. This departs from the directive's wording and is flagged as decision 4.
- **"Tricks":**
  - Each method must state its conditions. Near doubles only fit when the numbers differ by 1 or 2; make-ten only fits when the sum crosses 10.
  - The engine already checks each method's numbers. The new "ways" generator will check that a method fits the problem.

## 3. Conflicts with standing rules: excluded or changed

| Directive item | Conflict | Change |
| --- | --- | --- |
| Math Trick of the Day | A daily item rewards attendance, which the no-streaks rule bans | "A trick to try" offered on the map, with no date |
| Explain Your Thinking (free answers) | Hard rule 3: children never type free text | The child chooses or orders explanation pieces, as "Why did that work?" already does |
| Percentages and ratios in Grade 5 | Common Core puts percent in Grade 6 (6.RP.A.3c); the owner decided on Nov 28 to use tenths, with no percent | Left out |
| Confidence **Meter** | A meter reads as a score, and comparison with others is banned | "Things I can do": the directive's five statements, each lit by evidence already recorded, with no bars, counts or percentages |
| Rewards for understanding | No points | Existing earned badges only. One new badge, "Another-way finder", is possible. |

## 4. Phase 3: recommendation

A combination of the directive's options:
- **Embedded in existing lessons and practice:** "Another way" and "Teach Pip".
- **A new question format on existing skills:** "Many names for a number".
- **An extension of an existing game:** Number Detective gains "Which ones make 12?" rounds.
- **A record in the child's journal:** "Things I can do", beside "Things I made".

There is no new destination: children reach it by doing what they do now. The pilot covers C102–C107 and C112–C114 (Grade 1) and AS01–AS10 (Grade 2), about 20 skills.

## 5. Phase 4: implementation plan

1. **Engine: `E.ways(item)`.**
   - For a question, it returns 2 or 3 valid methods from the strategy library. Each method is a list of number sentences ending at the engine's answer, plus its step count.
   - A method is offered only when its condition holds.
   - Tests check, over 100,000+ items per pilot skill:
     - every sentence is true;
     - every method ends at the answer;
     - no method is offered outside its condition;
     - at least 2 methods are offered for at least 90% of pilot items.
2. **"Another way" card** (lessons and practice; never in checks or the Discovery Adventure).
   - It appears after a correct answer, at most once per session, and only once the skill is at least "partly" understood.
   - It shows the method the child just used and one other, drawn with the lesson's own models.
   - It asks "Which way is easier for you?" There is no wrong answer, and the choice is **not stored**.
   - It also asks "Which way uses fewer steps?" This has a right answer (the counted steps) and is recorded as evidence.
3. **"Teach Pip."**
   - Pip asks for help with a problem. The child builds Pip's solution by tapping step cards into order; the cards come from an engine method, plus one card that does not belong.
   - The child then picks why it works.
   - It extends Fix Pip's mistake and uses the same screens.
4. **"Many names for a number"** (C104, C107, AS03, PV09).
   - The child taps every expression that equals a number.
   - Expressions that do not equal it come from real misconceptions, such as 10 + 3 for 12.
   - Multiplication appears only once the child has lit multiplication skills.
5. **"Things I can do"** (child journal).
   - It shows the directive's five "I can" statements. Each one appears only when the evidence exists:
     - break apart: "Many names" answers;
     - patterns: the pattern skills and games;
     - different ways: "fewer steps" and "Another way";
     - explain why: reason evidence;
     - something new: story evidence.
   - It never shows an empty slot or a count.
   - The parent's Understanding view gains a "Flexibility" line.
6. **Data.**
   - Answers keep the same fields, with new `kind` values (`ways`, `teach`, `names`).
   - The "easier for you" choice is not stored, so the privacy notice stays v1.4; `qa_security_test` will confirm this.
   - **Mastery rules do not change in the pilot**, so no child's lit lanterns move. Whether "another way" evidence should count toward mastery is decided after the pilot.
7. **Words, voice and languages.**
   - New lines follow the language rules: short sentences and the encouraging lines the directive asks for, with no "friend" and no fillers.
   - The new lines need translations in all 5 languages (machine-drafted, then the review workbook) and recordings in both voices.
8. **Tests.**
   - New suites: `ways.test.js` (engine) and `ways_test.py` (screens, phone/tablet/desktop, keyboard, axe, narration, Pause).
   - New `test/FEATURES.json` entries and a preservation baseline update.
   - The full gate must pass (58+ suites).
9. **Effort and size.**
   - About 3–4 working sessions for the pilot.
   - The page grows about 0.1–0.2 MB, mostly translations. It is 5.32 MB now, against a 6 MiB limit.

## 6. Scorecard (Feature Decision Record)

- **Gate:** passes, with the section 3 changes.
- **Criteria moved, honestly:**
  - Tenbright's EE4 (evidence-based practices) is already 4, and PA2 (in-session adaptation) is already 4.
  - The pilot therefore moves no criterion that can be measured today.
  - It targets EE5 (learning gain) and the child-experience criteria, which only the pilot can measure.
  - Proposed new criterion, **EE6 procedural flexibility**: the share of children who solve a problem a second valid way, measured on the device. This is decision 5.
- **At risk:**
  - Screen complexity: kept to one card per session, always skippable.
  - Page size: within budget.
  - Translation backlog: grows by about 150–250 phrases.
- **Preservation:** new suites; every existing suite runs; mastery rules are unchanged.
- **Effort:** medium.

## 7. Measuring success (directive section 12) with data already on the device

| Directive measure | Signal |
| --- | --- |
| Number sense; break apart and rebuild numbers | Accuracy on "Many names" questions over time |
| Recognize patterns | Existing pattern skills and games |
| Choose a strategy | "Fewer steps" accuracy |
| Solve another way | "Another way" and "Teach Pip" accuracy |
| Explain reasoning | Reason evidence (existing) |
| Retention | Spaced rechecks (existing) |
| Willing to try unfamiliar problems | Story questions answered on the first try (existing). True willingness needs the G3 sessions. |
| Less reliance on memorized procedures | Not measurable on the device; needs the pilot study |

## 8. Decisions for the owner (Phase 5 gate)

1. Approve embedding it in existing lessons, with no new destination, and the Grades 1–2 addition and subtraction pilot.
2. The child-facing name. Recommended: "Another way!" on the card. "Math Tricks & Treats" can be the method's name for parents, if you want it.
3. Accept the five exclusions or changes in section 3.
4. "Discovery before instruction": keep the worked example first for new skills and "try it first" for review (recommended), or try first everywhere.
5. Add EE6 procedural flexibility to the scorecard.

Sources (checked Dec 4, 2026):
- [Harvard Usable Knowledge on Rittle-Johnson & Star](https://www.gse.harvard.edu/ideas/usable-knowledge/08/12/developing-flexibility-math-problem-solving)
- [Rittle-Johnson, Star & Durkin 2020 review](https://cdn.vanderbilt.edu/t2-my/my-prd/wp-content/uploads/sites/3147/2021/01/Rittle-JohnsonStarDurkin2020_Current-Directions_CompareandExplain_Revision2.pdf)
- [Rittle-Johnson, Star & Durkin 2017 chapter](https://cdn.vanderbilt.edu/t2-my/my-prd/wp-content/uploads/sites/3147/2020/01/RittleJohnson_Star_Durkin_2017_ComparisonChapter.pdf)
- [Chase et al. 2009](https://link.springer.com/doi/10.1007/s10956-009-9180-4)
- [Protégé effect and knowledge scores (poster)](https://www.lucs.lu.se/fileadmin/user_upload/project/lucs/ETG-pub/etg2017-conference-SweCog-poster.pdf)
- [6.RP.A.3c, California Department of Education](https://www2.cde.ca.gov/cacs/id/web/437)

## 9. What was built (Dec 4, 2026)

- **Engine:** `E.ways`, `E.makeTeach` / `E.teachCheck` and `E.makeNames` / `E.namesCheck` in `src/engine.js`.
  - There are 15 ways: count on, make a ten, doubles, near doubles, double the bigger, tens and ones, jump tens then ones, friendly number, count back, think adding, back to a ten, count up, tens and ones (taking away), jump back, and friendly number (taking away).
  - Each way is offered only where its condition holds.
- **Pilot skills (13):** C102, C103, C104, C105, C107, C114, AS01, AS02, AS04, AS05, AS06, AS07 and AS10.
  - C112 and C113 were dropped: their problems almost never have two sensible ways.
  - How often a problem has two or more ways varies by skill:
    - 28% for C102 (small numbers);
    - 81–100% for AS05, AS06, AS07 and AS10;
    - 58–87% for the others.
  - The card simply does not appear when there is only one way.
- **Screens:** in `src/app/29a-another-way.js` and `src/styles/19a-another-way.css`.
  - **"Another way!" card:** it appears after a right first answer, once a session, only after 3 right answers on the child's own, and never together with "Why did that work?".
  - **Teach Pip and Many names:** these questions appear in practice, lessons and review on the pilot skills, about 1 in 8 and 1 in 10 questions once the skill has been met.
  - **"Things I can do":** in the child's journal.
  - **"Solving in more than one way (pilot)":** on the grown-ups page.
- **Data:**
  - Answer records keep their usual six fields, with the new kinds `ways`, `teach` and `names`.
  - They are first tries only.
  - They do not move the mastery estimate or the lantern rules.
  - The "easier for you" choice is not stored, so the privacy notice is unchanged.
- **Words and voice:**
  - The new phrases are translated in all 5 languages: machine-drafted and appended to `src/i18n/*.js`, pending native-speaker review.
  - Pip's new lines are recorded with Kokoro (`am_eric`) into two new packs.
- **Tests:**
  - `test/ways.test.js` checks about 537,000 ways and 1.2 million steps, every number pair from 0 to 99 for every way's condition, about 27,000 Teach Pip questions and 30,000 Many names questions.
  - `test/ways_test.py` covers the screens, the rules for when each appears, what is stored, a 375 px phone and Spanish.
- **Not built yet:**
  - The Number Detective "Which ones make 12?" round is left for the next step: Many names already appears inside practice.
  - Grades 3–5 (multiplication, division, fractions, decimals) wait for the pilot's results.
