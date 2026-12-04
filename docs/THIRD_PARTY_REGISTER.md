# Tenbright third-party resource and licensing register

Started Dec 2, 2026 (narration and open-resources directive). Every third-party resource that Tenbright ships, uses to build
the app, or has evaluated is listed here before it is used. Rule: when a licence is unclear, the resource is excluded until
its rights are verified. Nothing here is legal advice; commercial launch still needs the privacy and IP attorney (open item 3).

Status: **In app** (shipped to families) · **Build only** (used on the build machine; nothing of it ships except its output)
· **Test only** · **Approved, not used yet** · **Ideas only** (no material copied) · **Excluded**.
"Verified" names how the licence was read: *primary* = the licence page or file itself was read on Dec 2, 2026;
*secondary* = only search-engine summaries of the official page (the site blocked automated reading); recheck before use.

## Shipped in the app or used to build it

| Resource | Source / owner | Type | Licence | Commercial | Modify | Attribution | Share-alike | Tenbright use | Status | Verified |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Kokoro-82M model and voices `am_eric`, `af_heart` | hexgrad (huggingface.co/hexgrad/Kokoro-82M) | TTS model | Apache-2.0 | Yes ("deployed anywhere from production environments") | Yes | Keep licence notice with redistributed model (we ship only audio) | No | Pip's and Zuri's recorded voices | Build only (audio output in app) | Primary (model card). Note: the card says training data included synthetic audio from closed TTS providers; residual upstream risk for the attorney |
| kokoro-onnx 0.6.1 | thewh1teagle | Python runtime | MIT (code) | Yes | Yes | Keep notice | No | Runs Kokoro to record clips | Build only | Primary (repo README) |
| eSpeak NG (via espeakng-loader) and phonemizer 3.6 | espeak-ng project; phonemizer authors | Grapheme-to-phoneme | GPL-3.0 or later | Yes (copyleft attaches to distributing the program) | Yes | — | GPL on the program | Computes phonemes on the build machine; never distributed | Build only | Primary (repo README, package metadata). Program output is not addressed on the page; attorney to confirm |
| onnxruntime | Microsoft | Runtime | MIT | Yes | Yes | Keep notice | No | Runs the model | Build only | Package metadata |
| CMU Pronouncing Dictionary | Carnegie Mellon University (github.com/cmusphinx/cmudict) | Pronunciation dictionary | BSD-2-Clause | Yes | Yes | Keep copyright notice and conditions in redistributions | No | Reference for the pronunciation audit (`tools/narration/pron_audit.py`); not shipped, not copied into the repo | Build only | Primary (LICENSE file) |
| Nunito, Atkinson Hyperlegible, Cairo, Playwrite US Modern | Google Fonts authors; Braille Institute (Atkinson) | Fonts (embedded) | SIL OFL 1.1 | Yes | Yes (renamed if modified) | Licence text kept in `src/fonts/OFL-*.txt` | Fonts stay under OFL | App typography | In app | Primary (licence files in repo) |
| Microsoft Fluent Emoji (object art) | Microsoft | SVG icons | MIT | Yes | Yes | Credit on the Terms page and `art/obj/LICENSE.txt` | No | Story objects | In app | Recorded Nov 27, 2026 |
| US coin images | U.S. Mint (public domain, 17 U.S.C. 105) | Images | Public domain | Yes | Yes | None required | No | Coin questions | In app | Recorded Nov 27, 2026 |
| axe-core 4.10.2 | Deque Systems | Accessibility test engine | MPL-2.0 | Yes | Yes (file-level copyleft) | Keep notice in the file | MPL on modified files | Accessibility tests | Test only | Primary (file header) |
| Playwright / Chromium | Microsoft / Chromium authors | Test browser | Apache-2.0 / BSD | Yes | Yes | — | No | All browser tests | Test only | Known licences |

## Evaluated for content, methods and media

| Resource | Owner | Type | Licence found | Commercial | Modify | Attribution | Share-alike | Proposed Tenbright use | Decision | Verified |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| What Works Clearinghouse practice guide "Assisting Students Struggling with Mathematics: Intervention in the Elementary Grades" (WWC 2021006) | U.S. Dept. of Education, IES | Research synthesis | U.S. government work: public domain (17 U.S.C. 105) | Yes | Yes | Courtesy citation | No | Recommendation 2 ("Teach clear and concise mathematical language…") supports the narration standard's consistent spoken math; number lines and representations already used | Approved; used as a design reference (no text copied) | Secondary (ies.ed.gov blocked here); evidence rating not verified |
| PhET Interactive Simulations (HTML) | University of Colorado Boulder | Simulations | CC BY 4.0 for "historical" simulations released before March 29, 2026; simulations published after that date are excluded from that agreement; PhET name and logo are trademarks | Historical: yes with attribution; current: needs PhET's commercial licence (per their pages) | Yes (CC BY) | "PhET Interactive Simulations, University of Colorado Boulder" plus licence | No | Would need an outside link or embedded third-party code, against hard rule 1 (offline, no outside URLs) | Ideas only. No PhET code, art or text in Tenbright | Primary (licensing page) |
| PhET teacher activities | Contributors via PhET | Lesson plans | Creative Commons Attribution (contributors' grant) | Yes | Yes | Credit the author | No | Activity ideas | Ideas only | Primary (activity licence page) |
| OER Commons | ISKME | Aggregator of resources | Each item has its own licence (aggregator, not licensor) | Per item | Per item | Per item | Per item | Finding lessons | Each item needs its own row here before use | Secondary (site returned 403) |
| Illustrative Mathematics K–5 | Illustrative Mathematics | Curriculum | 1st edition: CC BY 4.0; IM v.360 (2024): CC BY-NC 4.0; IM name and logo excluded | 1st ed.: yes; v.360: no | 1st ed.: yes | Required (source and licence) | No | Task ideas, number-talk routines | Ideas only; no text copied; any adaptation must name the edition and carry attribution | Secondary (site blocked automated reading) |
| Open Up Resources K–5 Math | Open Up Resources | Curriculum | CC BY 4.0 (Spanish-language images excluded) | Yes | Yes | Required | No | Task ideas | Ideas only | Secondary |
| Smithsonian Open Access | Smithsonian Institution | Images, 3D, data | CC0 for items marked CC0; other items need permission; trademarks excluded; third-party rights may remain | CC0 items: yes, no attribution required | Yes | Not required for CC0 (courtesy credit) | No | Possible real-world pictures (coins, measuring tools, shapes in art and architecture) | Approved for CC0-marked items only, each logged here with its item URL | Secondary (site blocked automated reading) |
| Project Gutenberg | Project Gutenberg Literary Archive Foundation | Public-domain books | Most eBooks public domain in the US; the Project Gutenberg trademark and licence header apply to the eBook files | Text: yes if public domain and the trademark/header are removed | Yes | None for public-domain text | No | Historical math puzzles or story texts | Not used; recheck licence page when the site is back (down for maintenance Dec 2, 2026) | Not verified |
| Library of Congress, Internet Archive | LoC; Internet Archive | Collections | Varies per item ("free to use and reuse" sets at LoC; uploader-set at IA) | Per item | Per item | Per item | Per item | Historical images | Each item needs its own row before use | Not verified |
| International Phonetic Association IPA chart | IPA | Chart graphic | CC BY-SA 4.0 (the chart); the alphabet itself is not restricted | Yes | Yes | Required | Yes, for reproductions of the chart | Phonetic symbols in the lexicon (`src/speech.js`, `docs/narration-standard.md`) | Symbols used; the chart graphic is not reproduced | Primary (IPA chart page) |
| Open English Pronouncing Dictionary | JackDanger (GitHub) | Pronunciation data | CC BY-SA 4.0 (merged corpus); a build without WikiPron is Apache-2.0 per the README | Yes | Yes | Required | Yes, binds distributed derived data | Possible second reference for the audit | Not used: CMUdict suffices and avoids share-alike; if used, only as a build-time reference, never shipped | Primary (repo LICENSE and README) |
| BEEP pronunciation dictionary | Cambridge University (OpenSLR 14) | Pronunciation data | Derived from OUP and MRC sources: "may only be used for research" and "must not be used commercially" | No | — | — | — | — | Excluded | Primary (OpenSLR about page) |
| Creative Commons education resources | Creative Commons | Licence guidance | CC BY 4.0 (site content) | Yes | Yes | Required | No | Licence checks in this register | Reference | Not read (allowed host added) |

## Methodologies (ideas, not materials)

Ideas and teaching methods are not protected by copyright; only specific expression is. Tenbright uses these principles
in its own words and pictures, and never implies endorsement by any organization.

| Method | Evidence (summary) | Already in Tenbright | Next step |
| --- | --- | --- | --- |
| Concrete–pictorial–abstract (Singapore approach) | Supported by representation research; WWC 2021 recommends visual representations (number lines, models) | Blocks, ten-frames, bar models, arrays, number lines, pictures of real coins | Keep; add the spoken link "this picture shows…" in lessons (narration standard) |
| Precise mathematical language | WWC 2021 Recommendation 2 (clear and concise language) | Language rules, lexicon, consistent terms | Done in this release (spoken math rules) |
| Retrieval and spaced practice | Strong evidence in cognitive psychology | Spaced rechecks at 7, 30, 90 days | Keep |
| Mastery learning | Supported (with fidelity) | Mastery gate with evidence | Keep |
| Timed fluency practice | WWC 2021 includes timed activities for fact fluency | Removed by the owner's no-streaks, no-timers rule (Dec 2, 2026) | Owner's rule stands; noted as a deliberate difference from the guide |
| Game-based and project-based learning | Mixed evidence; works when tied to the math goal | Games, Build Lab, Maker Island never change mastery | Keep |

Audio: every audio file in the app (voices, tunes, background music, effects) is listed with its source, ownership and permitted uses in `source/tenbright-mvp/docs/AUDIO_ASSET_REGISTER.md` (Dec 4, 2026). All music is AI-composed and synthesized in code: no third-party music, samples or recordings.
