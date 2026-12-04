# Tenbright Off-Screen Workbook: audit, design, QA and how to extend it

**Spec:** Owner's "Off-Screen Workbook System" specification, Dec 4, 2026.

**Build:** finished on branch `claude/workbook`. The family link is not updated: publishing needs the owner's approval.

## 1. Audit of the existing application (what the workbook reuses)

| Spec need | Already in Tenbright | Used as |
| --- | --- | --- |
| Grades, topics, objectives | 149 skills, Grades 1–5, each with a name, a Common Core code and a place on the map (`E.SKILLS`, `REGIONS`) | Sheet title, standard code, topic |
| Questions, answers, worked steps | The math engine generates every question with its answer and steps (`E.generate`). Plain-words steps come from `explain.js`. | Every printed question and every answer-key entry |
| Multiple approaches, error analysis | "Fix Pip's mistake" (`makeMistake`), missing step (`makeStepFill`), same math in a story (`makeTransfer`), the Math Tricks ways (`E.ways`, `makeNames`) | Challenge and reasoning sections |
| Hands-on activities | Every skill has a "try it at home" activity (`content.js`, `home`) | "Try it with things at home" |
| Performance data | Each skill's status and the Understanding states (`E.understanding`) | Suggested level |
| Pictures | The app's drawings (clocks, coins, rulers, graphs, shapes, fractions) | Printed where the picture carries the facts |
| Characters | Pip ("Pip worked this out but made a mistake") | Error-analysis questions |
| PDF generation | **None existed** | New: the browser's print dialog, with a US Letter print layout |
| Authentication | No accounts. Grown-up pages sit behind the PIN; children are separated by secret pictures. | Answer key only on the grown-ups route |

**Conflicts found and how each was resolved:**
- **Hard rule 1 (no outside URLs or libraries):** the PDF comes from the browser's own print, not a PDF library.
- **Hard rule 3 (children never type):** all writing happens on paper.
- **Privacy notice:** nothing new is stored. "Save for later" and "record completion" need storage, so they are left for the owner's decision (section 7).

## 2. Architecture

- **Engine (`src/engine.js`):**
  - `E.worksheetPlan(skill, level, seed)` builds a sheet entirely from the engine's own question builders.
  - `E.workbookLevel(st)` gives the suggested level.
  - `E.WB_LEVELS` lists the levels.
  - The planner is pure and deterministic: the same seed always gives the same sheet. The sheet code printed in the footer (`skill-seed`) reproduces it.
- **Screens (`src/app/29b-workbook.js`):**
  - the `workbook` view: the sheet preview, level choice, a new sheet, Print or save as PDF, Practice in the app, and the answer-key switch on the grown-ups route;
  - the `workbookLib` view: every sheet by grade and place;
  - `workbookCardHtml`: the "Paper workbook" card on the grown-ups page.
- **Print layout (`src/styles/19b-workbook.css`):**
  - `@page { size: letter; margin: 0.5in }`;
  - black text on white, no ink-heavy backgrounds;
  - each question kept together with its writing box;
  - in print only the sheet shows, never the app around it.
- **No new dependencies, data model, account system or stored field.**

## 3. Content structure (Grades 1–5)

- **Scale:** 149 skills × 3 levels, with a new set of questions on every press of "A new sheet".
- **Organisation:** grade → place on the map (topic) → skill (objective and Common Core code) → level.

**Every sheet has:**
- the Tenbright name;
- grade, level and topic;
- blank Name and Date lines;
- the instruction "Show your thinking";
- a worked example;
- a "Draw it" task, where it makes sense;
- a real-life story;
- a hands-on activity;
- a reflection question;
- an optional challenge or a "Think deeper" section.

| Level | Contents | Evidence-informed practice |
| --- | --- | --- |
| Foundation | Worked example, 3 questions with a hint, 4 on your own, draw it, a story | Worked examples, gradual release, concrete to picture to symbol (draw it, hands-on) |
| Practice | Worked example, 8 on your own, draw it, 2 stories, one optional error-analysis question | Retrieval practice, multiple representations, error analysis |
| Challenge | 4 on your own, Fix Pip's mistake, a missing step, 2 stories, and on the Math Tricks skills "solve it two ways" and "write 3 ways to make n" | Productive struggle, error analysis, comparing methods, reflection |

**Suggested level:** follows what the child has shown, not the grade alone:
- **Challenge:** lit, placed or understood skills.
- **Practice:** "partly" or "can do it but explaining why is next".
- **Foundation:** everything else.

The levels are named Foundation, Practice and Challenge, with no labels about the child.

**Spaced practice:** the app's existing rechecks keep spacing it. The paper sheet adds retrieval away from the screen.

## 4. Digital-to-paper bridge

- **End of a lesson or practice session:** a "Paper practice" button opens the sheet for that skill at the suggested level, in child mode. That mode shows "Ask a grown-up to print this page" and no answer key.
- **From the sheet:**
  - "Practice in the app" starts practice on the same skill;
  - Back returns to the end screen.
- **Grown-ups page:** the "Paper workbook" card lists suggested sheets for the skills in progress, and "All worksheets" lists every sheet by grade.
- **Answer key:** offered only on the grown-ups route, as a separate page. It gives every answer with the engine's steps, the reason for Pip's mistake, and examples for the open questions.

## 5. QA results (Dec 4, 2026)

- **Engine:** `node test/workbook.test.js`
  - 5,364 sheets (every skill × every level × 12 seeds) and 51,189 questions.
  - Every answer-key entry is marked right by the engine.
  - No question repeats on a sheet.
  - Each level has the shape described in section 3.
  - Pip's "mistakes" are real wrong answers.
  - Every missing-step blank is a true result.
  - Every "two ways" and "many names" example is correct.
  - The same seed gives the same sheet.
  - 140 of the 149 skills have a reasoning question on the challenge sheet.
- **Browser and PDF:** `python3 test/workbook_test.py`
  - **Entry points:** the end-screen bridge works in child mode; the grown-ups card and the library work; the answer key appears only on request.
  - **PDF format:** Chrome's print to PDF for one skill per grade × 3 levels × with and without the key. Every page is 612 × 792 pt (US Letter); the sheet is 2–4 pages.
  - **PDF content:** Tenbright, Name, Date and the skill name are present. The child's nickname and any web address are absent.
  - **Print layout:** all sheet text is black, at least 10 pt, and nothing is wider than the page.
  - **Nothing stored:** saved data is unchanged by opening or changing sheets.
  - **Phone (375 px):** no sideways scroll, and buttons are at least 64 px.
  - **Spanish:** the sheet reads in Spanish.
- **Samples:** `docs/workbook-samples/`, one per grade, Practice level, with the answer key. They were reviewed by eye for layout, pictures and pagination.
  - **Problems found and fixed:** oversized pictures, a "draw it" task that copied a printed clock, supporting pictures that repeated the question, and a stray label on a story question.
- **Regression:** the full gate (all suites) must pass before merge.

## 6. Adding workbook content later

- **A new skill gets sheets automatically:** sheets are built from the skill's generator, its `content.js` text (`home`, `nudge`) and its picture model.
- **A picture that carries the facts:** add its model type to `WB_PIC` in `29b-workbook.js`. If it only supports the working, add it to `WB_PIC_IF_NEEDED`; it then prints only when the question has fewer than two numbers.
- **A drawing task for a picture type:** add a line to `WB_DRAW`.
- **A new kind of reasoning question:** add it to `worksheetPlan`, `worksheetHtml` and `worksheetKeyHtml`, and give it a check in `test/workbook.test.js`.
- **New English text:** add translations in all 5 languages (machine-drafted, then the review workbook). The child never hears the sheet read aloud, so no new recordings are needed.

## 7. Limitations and open decisions (owner)

1. **The current family link cannot print.**
   - The link is a claude.ai artifact, and that host ignores print and downloads.
   - The sheet shows there, but "Print or save as PDF" does nothing.
   - Printing works when the app runs from its own website, from the installed app, or from `app/index.html`.
   - This is a hosting limit, not a bug: tested in Chrome; Safari and Firefox print the same CSS.
   - Real-device print checks are part of the open device-testing item.
2. **Save for later, record completion, parent feedback, review of completed work in the app:** each stores new data about a child, so each needs privacy notice v1.5 and re-agreement. This is the owner's decision. Until then, the grown-up reviews the paper with the answer key.
3. **A teacher workflow (classes, assignments) needs accounts and a backend:** open item 4, not built.
4. **Translations:** 70 new phrases × 5 languages are machine-drafted, pending native-speaker review.
5. **Wording:** some engine questions read naturally on screen but less so on paper (for example "What fraction is shaded? 2/?"). These are flagged for the subject specialist review.
6. **Narration:** the sheet is for paper and is not read aloud. The app's lessons stay fully narrated.
