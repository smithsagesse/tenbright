# Tenbright competitive advantage scorecard

Owner's directive, Dec 4, 2026: "Track Tenbright against competitors using measurable criteria rather than subjective
opinions... use those to evaluate every feature and every development decision going forward."

**Owner's decision (Dec 4, 2026, "approve as recommended"): the recommended weights below are adopted, and criterion EE6
(procedural flexibility) is added.**

This is the permanent method. Section 5 is a first baseline, dated Dec 4, 2026, built from public sources only. Re-score it
every quarter and after each pilot.

## 1. The weights: proposed vs recommended

| Category | Owner's proposal | Recommended | Why the change |
| --- | --- | --- | --- |
| Educational effectiveness (EE) | 25% | **25%** | Unchanged. It is the reason the product exists. |
| Child experience and healthy engagement (CX) | 20% | **15%** | Counts how much of the child's time goes to math and whether children choose to come back. Time-on-app is not counted: rewarding it would push toward streaks and loops, which Tenbright bans. |
| Safety, privacy and ethical design (SP) | (none) | **15% + a pass/fail gate** | Missing from the proposal. It is the first thing a parent, school or app-store reviewer checks for a children's product. It is also where competitors are measurably weak (Section 5). |
| Personalization and adaptivity (PA) | 15% ("Personalization and AI") | **10%** | Score what adaptation achieves (placement accuracy, time to mastery), not whether AI is used. Scoring "AI" rewards an input and conflicts with hard rules 1 and 4. Adaptation's effect on learning is already counted in EE. |
| UX and accessibility (UX) | 15% | **15%** | Unchanged. Measured by audits and child task success, not by taste. |
| Parent and educator value (PV) | 10% | **10%** | Unchanged. Includes cost to the family. |
| Technical quality (TQ) | 10% | **10%** | Unchanged. Measured by tests, field errors, speed and data loss. |
| Differentiation | 5% | **0%, shown as a result** | Differentiation is the gap between Tenbright and the best competitor in each category. Scoring it separately counts the same advantage twice. |
| **Total** | 100% | **100%** | |

**Safety gate (pass/fail).** No feature ships, whatever its score, if it does any of the following:
- sends child data off the device without verified parental consent;
- shows children ads, purchases or upsells;
- adds streaks, points, leaderboards, loot or timers on ordinary practice;
- makes an outcome claim without evidence;
- puts a number in front of a child that the engine did not compute (hard rules 1–7).

A competitor that fails the gate is still scored, so the gap stays visible.

## 2. How a score is computed

- Each criterion is scored **0–4** against the written anchors in Section 3, never by impression.
- **Category score** = the average of its evidenced criteria. **Total** = Σ weight × category score ÷ 4, on a 0–100 scale.
- **Every score names its evidence** and is graded:
  - **A:** independent and measured (third-party study, audit or rating).
  - **B:** our own measurement or test.
  - **C:** a vendor claim or secondary source.
  - **U:** unknown.
- **U is never guessed.** It is left out of the average, and the share of criteria that have evidence (coverage) is reported beside every total.
- **Tenbright is scored by the same rules as everyone else.** A claim we have not measured is U for us too.

## 3. Criteria and anchors

**EE: Educational effectiveness (25%)**

| ID | Measure | 4 | 3 | 2 | 1 | 0 |
| --- | --- | --- | --- | --- | --- | --- |
| EE1 | Independent efficacy evidence (Evidence for ESSA) | Strong, product's grades | Strong for part of the grades, or Moderate | Promising | Own controlled pre/post study | None |
| EE2 | Common Core Grade 1–5 clusters with practice (55 clusters) | ≥ 95% | ≥ 85% | ≥ 70% | ≥ 50% | < 50% |
| EE3 | Content accuracy | Every item verified automatically, 0 open P0/P1 content defects | Sampled verification, 0 open P0 | Manual review only | Known errors open | Unknown |
| EE4 | Evidence-based practices (of 6: mastery gating, spaced retrieval, worked examples, misconception feedback, multiple representations, transfer/explanation) | 6 | 5 | 4 | 2–3 | 0–1 |
| EE5 | Learning gain in own users (pre/post on held-out items) | ES ≥ 0.20 with comparison group | ES ≥ 0.10 with comparison | Gain, no comparison | Measured, no gain | Not measured |
| EE6 | Procedural flexibility: share of children who solve a problem a second valid way (Another way, Teach Pip, Many names; first tries) | ≥ 70% | ≥ 55% | ≥ 40% | < 40% | Not measured |

**CX: Child experience and healthy engagement (15%)**

| ID | Measure | 4 | 3 | 2 | 1 | 0 |
| --- | --- | --- | --- | --- | --- | --- |
| CX1 | Child rating after a session (3 faces), ages 6–9 | ≥ 80% happy | ≥ 65% | ≥ 50% | < 50% | Not measured |
| CX2 | Unprompted return: children using it on ≥ 2 days a week | ≥ 60% | ≥ 45% | ≥ 30% | < 30% | Not measured |
| CX3 | Math density: share of active time on math tasks | ≥ 80% | ≥ 65% | ≥ 50% | < 50% | Not measured |
| CX4 | Sessions finished (not abandoned) | ≥ 85% | ≥ 70% | ≥ 55% | < 55% | Not measured |

**SP: Safety, privacy and ethical design (15% + gate)**

| ID | Measure | 4 | 3 | 2 | 1 | 0 |
| --- | --- | --- | --- | --- | --- | --- |
| SP1 | Child data leaving the device or going to third parties | None | First party only, with verified consent | Processors only, disclosed | Third parties, disclosed | Sold or advertising use |
| SP2 | Commercial pressure on children (ads, in-app purchases, upsells in play) | None | Upsell to parents only | Locked content visible to the child | Upsell prompts to the child | Documented heavy in-play upsell |
| SP3 | Manipulative mechanics (streaks, points, leaderboards, loot, timers on practice) | 0 | 1 | 2 | 3 | 4 or more |
| SP4 | Independent privacy review (Common Sense Privacy, or a privacy attorney's audit) | Pass ≥ 85% or audit passed | Pass | Warning ≥ 70% | Warning < 70% | Fail |
| SP5 | Claims substantiated (no unsupported "improves scores" or "brain" claims) | All substantiated | 1 minor | 2–3 | Many | Under regulator complaint |

**PA: Personalization and adaptivity (10%)**

| ID | Measure | 4 | 3 | 2 | 1 | 0 |
| --- | --- | --- | --- | --- | --- | --- |
| PA1 | Placement: diagnostic, and how well it agrees with later performance | ≥ 80% agreement, measured | ≥ 70% | Diagnostic exists, not validated | Grade-level start only | None |
| PA2 | In-session adaptation (misconception-specific feedback, explanation variants, difficulty) | All three | Two | One | Right/wrong only | None |
| PA3 | Time to mastery vs a fixed sequence (measured) | ≥ 25% faster | ≥ 10% | Equal | Slower | Not measured |
| PA4 | Correctness of what adapts: every number and step from a verified engine | 100% verified | Verified with human review | Generative with checks | Generative, unchecked | Unknown |

**UX: UX and accessibility (15%)**

| ID | Measure | 4 | 3 | 2 | 1 | 0 |
| --- | --- | --- | --- | --- | --- | --- |
| UX1 | Accessibility conformance | Independent audit, WCAG 2.2 AA, no failures | Published ACR/VPAT claiming AA | Automated testing with 0 violations, documented | Partial | None known |
| UX2 | Pre-reader support: every instruction spoken and captioned | 100% | ≥ 90% | ≥ 70% | Some | None |
| UX3 | Child languages, complete experience (machine-drafted and unreviewed counts half) | ≥ 6 reviewed | 3–5 | 2 | 1 | — |
| UX4 | Unaided task success, children aged 6–8 (G3 sessions) | ≥ 90% | ≥ 80% | ≥ 65% | < 65% | Not measured |
| UX5 | Reach: offline, no install, older devices | All three | Two | One | — | None |

**PV: Parent and educator value (10%)**

| ID | Measure | 4 | 3 | 2 | 1 | 0 |
| --- | --- | --- | --- | --- | --- | --- |
| PV1 | A parent can say what the child can do and what is next, within 2 minutes (task test) | ≥ 90% of parents | ≥ 75% | ≥ 60% | < 60% | Not measured |
| PV2 | Report depth: per skill, mapped to standards, trend over time, plain reasons | All four | Three | Two | One | None |
| PV3 | Educator tools: class roster, assignments, class report | All three | Two | One | — | None |
| PV4 | Cost to a family per year (first child, full math) | $0 | ≤ $60 | ≤ $100 | ≤ $150 | > $150 |

**TQ: Technical quality (10%)**

| ID | Measure | 4 | 3 | 2 | 1 | 0 |
| --- | --- | --- | --- | --- | --- | --- |
| TQ1 | Automated regression coverage, gate passing, preservation guard | Every feature has suites, gate green | Most features | Some | Manual only | None |
| TQ2 | Error-free sessions in the field | ≥ 99.5% | ≥ 99% | ≥ 98% | < 98% | Not measured |
| TQ3 | First interaction on a low-end device (Moto G class, 4G) | ≤ 3 s | ≤ 5 s | ≤ 8 s | > 8 s | Not measured |
| TQ4 | Data loss | 0 incidents, tested recovery | 0 incidents | 1 | Several | Not measured |

## 4. Using it for every feature and decision

**Before building.** Write a short Feature Decision Record (FDR), in the summary to the owner and as a line in
`docs/SCORECARD_LOG.md`. It has five parts:
1. **Gate:** passes or fails each of the five gate rules.
2. **Criteria moved:** the IDs, the expected change in points (for example "EE4 3 → 4"), and how the change will be measured.
3. **Criteria put at risk:** anything that could go down (for example "CX3 math density, if the activity has non-math time").
4. **Preservation:** the new suites, the `test/FEATURES.json` entry and the baseline update.
5. **Effort:** small, medium or large.

**Priority.** Expected weighted gain = Σ category weight × (criterion change ÷ 4 ÷ number of criteria in that category).

Rank work by gain ÷ effort.
- A feature that moves no criterion needs the owner's reason to go ahead.
- A feature that lowers any criterion needs his explicit approval.
- A feature that fails the gate is not built.

**After building.** Record the measured result next to the expected one. A miss lowers our confidence in similar
estimates next time.

**Every quarter.** Re-score Tenbright and the competitors. Update evidence grades and record what changed.

## 5. Baseline, Dec 4, 2026 (preliminary, public sources only)

### 5a. Head-to-head on criteria with public evidence

Scores 0–4; U = unknown; evidence grade in brackets.

| Criterion | Tenbright | DreamBox Math | Zearn Math | IXL Math | Prodigy Math | Khan Academy Kids | SplashLearn |
| --- | --- | --- | --- | --- | --- | --- | --- |
| EE1 Independent efficacy | **0** none yet | **4** Strong, K–5 [A] | **4** Strong, Gr 1–8, avg ES +0.09 [A] | **3** Strong, Gr 3–5 only, avg ES +0.08 [A] | **0** none found | **0** for math (one study is pre-literacy) | **0** none found |
| EE2 Gr 1–5 clusters | **4** 54 of 55 (98%) [B] | U | U | U | U | **1** PreK–Gr 2 only [C] | U |
| SP2 Commercial pressure on children | **4** none [B] | U | U | U | **0** 2021 FTC complaint by 22 groups: 16 membership ads and 4 math problems in 19 min [A, 2021] | **4** no ads, no in-app purchases, no subscription [C, vendor] | U |
| SP4 Independent privacy rating | U, not rated | U (basic 90, full 59; rating not confirmed) [C] | U | **1** 68%, Warning [C] | **4** 92%, Pass (earlier 70%, Warning) [C] | **3** Pass [C, secondary] | U |
| PV4 Family cost per year | **4** $0 now (pricing is the owner's decision) | **1** $149.95 family; $99.95 one child [C] | **4** free individual account [C] | **2** $79 math [C] | **3** free basic; membership about $59–$119 [C] | **4** free [C] | **2** about $60–$99 [C] |
| UX1 Accessibility conformance | **2** axe 0 violations, AAA contrast, no external audit [B] | U (K–5 ACR, Jan 2025, not read) | U | **3** VPAT 2.3, WCAG 2.1 AA supported (district copy) [C] | U | U (WCAG 2.2 AA policy, no ACR found) | U |
| UX3 Child languages | **3** 6 languages, machine-drafted (counted half) [B] | **2** English + full Spanish [C] | **1** at home (Spanish digital lessons for school accounts from 2026–27) [C] | **2** English + Spanish math [C] | U | **1** English (Spanish read-aloud books only) [C] | U |
| UX5 Offline, no install, older devices | **4** [B] | U | U | U | U | **3** offline library, app install [C] | U |

### 5b. Reading the baseline

- **Tenbright leads on safety, cost and reach.** It is the only product here with no child data leaving the device, no commercial pressure on children, full offline use and six languages.
- **Prodigy, the best-known game-based competitor, carries a documented record on SP2.** The 2021 complaint is evidence of what that kind of design is criticized for.
- **Tenbright's largest scored gap is EE1, and it sits in the heaviest category.**
  - DreamBox, Zearn and IXL hold Evidence for ESSA "Strong" ratings, with average effect sizes of about +0.08 to +0.09.
  - Tenbright has no efficacy evidence yet. Under these weights, EE1 and EE5 together are worth up to 10 of the 100 points.
  - Only a study closes this gap (Tenbright 2.0 build step 9, the owner's decision), not features.
- **Tenbright's own full score cannot be computed honestly yet.** Its scores so far:

| Category | Score | Evidenced criteria | What is missing |
| --- | --- | --- | --- |
| EE | 2.4 of 4 | 5 of 6 | EE1 = 0 and EE5 = 0 (no study); EE6 measured on the device once children use the pilot |
| SP | 4.0 | 4 of 5 | No independent review yet |
| PA | 3.3 | 3 of 4 | PA1 diagnostic not validated |
| UX | 3.25 | 4 of 5 | Not tested with children |
| PV | 2.3 | 3 of 4 | No educator tools |
| TQ | 4.0 | 2 of 4 | No field data |
| CX | not scored | 0 of 4 | All four criteria need child testing |

- **Every remaining U for Tenbright needs real children:** CX1–4, UX4, PV1, PA1 agreement, PA3 and TQ2. These are the G3 usability sessions and the pilot.
- **Most competitor cells are U.** Public sources do not publish engagement, task-success or time-to-mastery data. The baseline compares only what is published; Section 6 lists what would fill the gaps.

**Sources (checked Dec 4, 2026):**
- Efficacy ratings: [Evidence for ESSA, Zearn Math](https://www.evidenceforessa.org/program/zearn-math/); [Evidence for ESSA, IXL Math](https://evidenceforessa.org/program/ixl-math/); [Discovery Education, DreamBox rated Strong](https://discoveryeducation.com/platform/research-impact/dreambox-math-rated-strong-by-evidence-for-essa); [Khan Academy Kids pre-literacy study](https://blog.khanacademy.org/khan-academy-kids-improves-pre-literacy-skills-in-preschoolers-research-confirms/).
- Privacy ratings: [Common Sense, Prodigy](https://www.commonsense.org/education/reviews/prodigy-math); [Common Sense, IXL](https://commonsense.org/education/reviews/ixl/teacher-reviews/3888535); [Common Sense Privacy, DreamBox](https://privacy.commonsense.org/evaluation/DreamBox-Learning-Math).
- The Prodigy complaint: [Education Week, Feb 2021](https://www.edweek.org/technology/popular-interactive-math-game-prodigy-is-target-of-complaint-to-federal-trade-commission/2021/02); [Fairplay complaint](https://fairplayforkids.org/wp-content/uploads/2021/02/Prodigy_Complaint_Feb21.pdf).
- Prices: [Khan Academy Kids pricing](https://www.khanacademy.org/kids/pricing); [DreamBox family pricing](https://www.dreambox.com/family/pricing); [IXL pricing (third party)](https://recurdash.com/subscription-pricing/ixl); [Prodigy membership](https://www.prodigygame.com/main-en/prodigy-membership/); [SplashLearn cost (third party)](https://brighterly.com/blog/splashlearn-cost); [Zearn at home](https://help.zearn.org/hc/en-us/articles/360052471633-Use-Zearn-Math-digital-lessons-at-home).
- Languages: [IXL Spanish support](https://blog.ixl.com/2021/01/14/how-ixl-supports-spanish-speaking-learners/); [DreamBox Spanish](https://www.dreambox.com/spanish); [Zearn Spanish digital content](https://help.zearn.org/hc/en-us/articles/30464877966231-School-Account-Spanish-translated-digital-content).
- Accessibility: [Khan Academy on WCAG 2.2 AA](https://blog.khanacademy.org/ada-title-ii-and-digital-accessibility-what-schools-and-edtech-need-to-know/).

Vendor sites could not be opened from this environment, so prices and vendor claims came through search results. Check them on the vendors' pages before any public use.

## 6. Closing the evidence gaps (owner decisions, not started)

| Gap | What would measure it | Cost |
| --- | --- | --- |
| Tenbright CX, UX4, PV1 | G3 usability sessions, 5–8 children aged 7–9 (planned) | Owner |
| Tenbright EE5, PA1, PA3 | Pilot with consent; pre/post on held-out items | Owner (open item 9) |
| Tenbright EE1 | An independent study that meets the ESSA standards | Large; after the pilot |
| Tenbright SP4 | Privacy attorney sign-off (open item 3), then a Common Sense Privacy evaluation | Owner |
| Tenbright UX1 → 3 or 4 | An ACR/VPAT, then an independent WCAG 2.2 AA audit | Owner |
| Competitor U cells | Hands-on review of each product, with the same anchors, by a named reviewer | Staff time |
