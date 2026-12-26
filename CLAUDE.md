# Tenbright (GMIA): project memory for Claude Code

Read this file first in every session. **Before building any feature, read `TENBRIGHT_QUALITY_STANDARDS.md` (non-negotiable
requirements, tests to run, definition of done, release gates) and run `bash tools/qa/run_all.sh` before merging.** It replaces the original claude.ai chat
("Approval to proceed to phase 2", Nov 3–10, 2026), where this project was planned and built.
Full history: `docs/DECISIONS_AND_HISTORY.md`. Planning documents: `docs/`.

## Who and what

- **Owner:** Smith Sagesse, founder of the Global Mathematics Intelligence Academy (GMIA). He approves
  each phase and makes all decisions on spending, hiring, legal matters and public release.
- **Product:** **Tenbright**, GMIA's child-facing math-learning web app. It covers Grades 1–5 (ages about 6–11)
  and launches first with US families and homeschoolers. No ads, no in-app purchases, no
  manipulative design (no streaks, loot boxes or timers on ordinary practice).
- **Guide character:** **Pip**. Since v22, Pip is drawn as a masked superhero boy with a blue suit, yellow cape and
  "T" belt (`art/pip-hero.webp`). The original concept was a glowmoth, which is still the icon
  (`icon-192.png`, `icon-512.png`) and appears in the Phase 3 docs.
- **Zuri** (named by the owner, Nov 27, 2026): Pip's teammate, a cute Black girl superhero of about 8 (natural coily hair in two
  puffs with gold star clips, teal mask, purple-and-teal suit with gold trim, gold cape, gold hexagon emblem). Her superpower,
  **Shape Spark**: she draws glowing shapes in the air (triangle, square, hexagon) that become real things to build with
  (bridges, stairs, shields), so she pairs with shapes, patterns, measuring and building while Pip has numbers and lanterns.
  Her interests (owner, Nov 27): **science, mathematics and the arts**: she experiments, measures and makes things beautiful
  (patterns, symmetry, colour), so she fits the Shape Garden, Measuring Workshop, patterns and any science-flavoured story.
  **In the app since Nov 27, 2026, from the owner's own image** ("Please use this girl"): blue suit, gold cape, gold boots and
  the same "T" belt as Pip, curly hair with a gold headband (this replaces the earlier ElevenLabs concept, which stays unused
  because the free plan has no commercial licence). `tools/art/zuri.py` cuts her out of `art-source/zuri-reference.webp`
  (the checkerboard there is painted, not transparent) into `art/zuri-hero.webp`; her floating symbols are left out and her
  Shape Spark shapes (triangle, square, hexagon) are drawn in code (`zuriChar`), still under reduced motion.
  She guides the GE and MS skills (`zuriSkill`, `guideId()`): lesson figure, the buddy beside the answer box, "Try it /
  Work it with Zuri"; "Fix Pip's mistake" stays Pip, and Pip's flyby and galaxy dive skip her screens. Her hello
  (`ZURI_HI`, captioned) plays once per page visit (memory only, nothing stored). Her voice: Kokoro **`af_heart`**
  (`narration/voice-zuri.json`, clips in `narration/audio-zuri/` as `audio/zuri-*.mp3`, recorded with
  `python3 narration/record.py --speaker zuri`); speak() uses her clips whenever she is the guide on screen, and her device
  voice prefers a non-male voice. Like Pip she never mentions a computer, AI or the team (owner, Dec 10, 2026) and never claims to be a friend (hard rule 6).
  **From the start** (owner, Dec 24, 2026: "Add Zuri to the start"): she stands beside Pip in the banner of Who is playing? (never on
  the picture above it) and on the welcome screen, where `ZURI_HI` is written under Pip's line and the "Hear Zuri" button plays her
  recording (`view.voice`, read by `guideId()`); a child coming back to the walk sees both, with Pip's line only. Test: `test/zuri_start_test.py`.
  The art-rights decision applies to her picture as to Pip's.
  **Her violin and Pip's piano** (owner, Nov 28, 2026: 10 seconds each since Nov 28 (15 seconds briefly before), "some hip-hop flavor", "make certain the kids are
  having fun while learning"): Zuri stands on the map row with Pip (since Dec 4, 2026 on the right: Pip, the idea button, Zuri; see Pause below); a tap (`zuriPoke`) puts a violin and bow over her picture
  (`VIOLIN`, drawn in code; the bow moves and notes float up only with motion on). Pip's piano act (second tap on Pip, or once
  when the map sits idle) now plays his own track. Both are original 10-second instrumentals at 96 BPM, 4 bars of 4/4: a
  boom-bap beat (kick, snare, swung hi-hats), a sub bass, electric-piano chords, and the lead (Zuri: violin in D major over
  Gmaj7 F#m7 Gmaj7 D; Pip: electric piano in C major over Fmaj7 Em7 Fmaj7 C), synthesized by `tools/art/music.py` (no samples,
  no words) into `sounds/zuri-violin.mp3` and `sounds/pip-piano.mp3`, matched in loudness. `playTune`/`stopTune`: one tune at
  a time, on the sound-effects volume, map only (leaving the map or opening a destination card stops it); cached offline.
  Tunes play through Web Audio (`loadTune`, preloaded when the map shows), the same route as Pip's voice, started by the tap
  itself: an <audio> element and a delayed start were silent on some devices (owner heard nothing, Nov 28). **Sound check**
  on the grown-ups page (`soundCheck`): a chime straight to the speakers, Pip's line "This is Pip. Can you hear me?" and a
  report (browser sound, Pip's recordings, the music, both volumes, then what to check outside the app). Nothing stored.
- **The Tenbright Discovery Universe** (words changed Dec 24, 2026, see "The owner's script edits"; owner, Nov 28, 2026): the map's identity. A starry night sky, the title "Tenbright
  Discovery Universe", and three categories, each shown only where real lessons exist: Mathematics, Money Smarts (was Financial Intelligence until Dec 10, 2026)
  and Thinking and Discovery (`DEST_CATS`). Every destination (`DEST`: the 11 regions plus Money Adventures, Math Games and
  the Lantern Line) has its existing name, a subject chip, one child-friendly line, a real-life line, a picture of its subject
  (`DEST_ART`: drawn in code or the app's own object art) and, for Zuri's two places, her face badge (`art/*-face.webp`,
  `tools/art/faces.py`). A tap opens a discovery card (`destCard`, a dialog; the page behind is inert; Escape closes): category,
  name, subject, description, "In real life", "What you will learn" (the region's engine skills for the chosen grade, the
  adventures grouped by idea with investing only when a grown-up turns it on, or the real games) and one "Start exploring"
  button, which runs what tapping the region used to. Pip reads the card (`destSay`, recorded). Not shown because the app has
  no lessons for them yet: percentages, bonds, banking, earning income, science and technology. Region names became subject
  names on Nov 28, 2026 (see Brand architecture).
- **The child of each language** (owner, Dec 26, 2026; `LANG_CHILD` in 27-views-shared.js): Xiao Ming (zh), Min-jun (ko), Omar (ar), Louis (fr), Hugo (es) and
  Sabine (ht), one picture paired with each language, shown when that language is chosen: on the first screen under the two cards, and on Who is playing? beside the players (above
  them on phones). English shows none. **"Please make sure not to change the cover picture"**: the cover (`welcome*.webp`) and the Who is playing? scene stay the same files in every language and
  the children never cover them; `test/language_children_test.py` locks their checksums. Cut from the owner's sheet (`art-source/language-children.webp`) by `tools/art/language_children.py`; made in another chat, so the
  art-rights decision applies. Native-speaker and cultural review of the pictures is pending (the owner's Visual Asset Audit asks for it before families see them).
- **Their superheroes** (owner, Dec 26, 2026: "create a super hero to match each character", "different super heroes outfits", "look 3D like the cover page", "Place the heroes beside the
  children"): `art/hero-<lang>.webp`, the `hero` of each `LANG_CHILD` row, always beside the child and the same size (`.kid-pair`): Xiao Ming a rod of ten, Min-jun a 3 × 4 shield, Omar an
  eight-point star, Louis halves, Hugo a number line, Sabine a plant that counts to 5; all wear the "T" belt. Modelled and rendered by code in Blender (`tools/art/heroes3d/`, full size in
  `art-source/heroes/`), no image generator. The hero names on the preview sheet are drafts and are not in the app. Cultural review is pending.
- **Brand architecture:** GMIA is the company. Tenbright is the product. The world is the Tenbright Discovery Universe (until
  Nov 28, 2026 "Number Kingdom"). **Place names are subject names since Nov 28, 2026 (owner's decision):** Place Value Peaks
  (was Bead Meadows), Addition Adventure (Ferry River), Multiplication Mountain (Orchard of Rows), Fraction Forest (Fraction
  Falls), Decimal Docks (unchanged), Geometry Galaxy (Shape Garden), Measurement Workshop (Measuring Workshop), Time Tower
  (Clock Tower), Pattern Palace (Lantern Village, the review hub), Money Mission (Money Market) and Word Problem Bridge
  (Story Bridge). Region ids in code are unchanged (meadows, river, orchard, falls, docks, shapes, workshop, clock, village,
  market, bridge); older notes below still use the old names.

## Current state (Tenbright 2.0, Nov 26, 2026; started from v22 of Nov 10)

The working MVP is a single-page HTML/JS app plus assets. **Family links since Dec 7, 2026 (owner: "One link per language"; one link holds at most 256 MB, all recordings are about 665 MB):** English + Kreyòl https://claude.ai/artifact/DzUkbiyZdo9DFxotvogjHT (version 65, `TB_VOICE_LANGS=ht`, 242 MB, 410 files); English + Spanish https://claude.ai/artifact/NjhmkPdSUJajziFc15rrLA (version 24, 243 MB, 411 files); English + French https://claude.ai/artifact/5v9GFmfmddV3akLd8FHmQP (version 24, 241 MB, 411 files); English + Chinese https://claude.ai/artifact/Q6JBnouTtCaAhde174Tbw1 (version 33, 248 MB, 437 files). All four republished Dec 10, 2026 with the approved child-language overhaul (`main` ae54f25; only changed files uploaded), and again the same day with worksheets printed fully in every language (`main` eb1b504; page, 6 language files and sw.js); on Dec 11 with the welcome data promise restored (`main` c4ba41a) and again with 79 more retired phrases removed (`main` 068f162); on Dec 11 again with Every Number Has a Friend Phase 1 (`main` abb0d17; page, language files, the new English clip and each link's language recordings; parity 99.72-100%); and on Dec 11 with Number Friends Phases 2-5 and the cheat sheets (`main` dc00f76; parity Pip / Zuri: ht 99.90 / 100, es 99.80 / 100, fr 99.77 / 99.92, zh 99.86 / 99.78); and on Dec 23 with the 12 content-review fixes and the PV04 freeze fix (`main` 3c2b669; parity Pip / Zuri: ht 99.84 / 100, es 99.77 / 100, fr 99.76 / 100, zh 99.86 / 99.71); and again on Dec 23 with the 25 "should fix" content fixes (`main` a238098; parity ht 99.81 / 100, es 99.86 / 100, fr 99.82 / 100, zh 99.84 / 99.86); and once more on Dec 23 with the 28 "polish" fixes and the 146 shorter sentences (`main` d934efe; parity ht 99.89 / 100, es 99.84 / 100, fr 99.77 / 100, zh 99.87 / 99.74; every stored file checked by sha256); and on Dec 24 with the trapezoid definition, the Shape families questions and Kreyòl "kap" (`main` 81b6024; parity ht 99.87 / 100, es 99.88 / 99.92, fr 99.82 / 100, zh 99.94 / 99.76; every stored file checked by sha256); and again on Dec 24 with the four lesson openings (`main` fd8ca79; parity ht 99.85 / 99.99, es 99.85 / 100, fr 99.84 / 99.97, zh 99.90 / 99.82; every stored file checked by sha256). The newest update, Dec 24 with the jointed figures and the lock-message and hint fixes (`main` 3deae0d): Kreyòl version 67, Spanish 25, French 26, Chinese 35; parity ht 99.88 / 100, es 99.87 / 100, fr 99.84 / 100, zh passed; every stored file checked by sha256. And once more on Dec 24 with Zuri from the start (`main` d2ce0f6; parity ht 99.84 / 100, es 99.88 / 100, fr 99.85 / 100, zh 99.91 / 99.67; every stored file checked by sha256). The newest link update, Dec 24 with counting on from the bigger number (`main` a8ff6a2): Kreyòl version 68, Spanish 26, French 27, Chinese 36; parity ht 99.88 / 100, es 99.78 / 100, fr 99.82 / 100, zh 99.87 / 99.81; every stored file checked by sha256. And with the Grade 2 Number Hacks Cheat Sheet, the hack lessons and the sheet choice (`main` 3ddf0ba, Dec 24): Kreyòl version 70, Spanish 28, French 28, Chinese 39; parity ht 99.94 / 99.96, es 99.80 / 100, fr 99.82 / 100, zh 99.82 / 99.79; every stored file checked by sha256. The newest link update, Dec 24 with the owner's script edits and the QC review (`main` 1ac46d1; 88 suites passed): Kreyòl version 72, Spanish 30, French 30, Chinese 42; parity Pip / Zuri: ht 99.88 / 100, es 99.80 / 100, fr 99.81 / 99.99, zh 99.88 / 99.83; every stored file checked by sha256. The newest link update, Dec 25 with the 13 missing topics, Draw a Shape and the centered map title (`main` 292ecea; 90 suites passed): Kreyòl version 76, Spanish 34, French 34, Chinese 46; parity Pip / Zuri: ht 99.78 / 100, es 99.69 / 99.99, fr 99.73 / 100, zh 99.92 / 99.72; every stored file checked by sha256. The newest link update, Dec 25 with the last untranslated phrases (`main` 78dc60d; 91 suites passed; recordings unchanged, 8 files each): Kreyòl version 77, Spanish 35, French 35, Chinese 47; parity Pip / Zuri: ht 99.84 / 99.99, es 99.72 / 99.99, fr 99.72 / 100, zh 99.84 / 99.82; every stored file checked by sha256. The newest link update, Dec 26 with the child of each language (`main` 6dd2eb0; 92 suites passed; 8 files each: page, sw.js and six pictures; recordings and their maps unchanged, so the parity test was not repeated on the link builds): Kreyòl version 78, Spanish 36, French 36, Chinese 48; sizes 238.0, 236.0, 235.8 and 241.3 MB; every stored file checked by sha256, and each page opened in all 7 languages before the update. Since the one before the English recordings are 24 kb/s copies on the Kreyòl, Spanish and French links and 16 kb/s on the Chinese link (`shrink_en.py --bitrate 24k` / `16k`, `TB_EN_VOICE_SRC`); at full quality none of the four would fit. Sizes: ht 237.6, es 235.7, fr 235.4, **zh 240.9 MB of the 256 MB limit**: measure the Chinese build first next time, and ask the owner before leaving anything out. The stored page on the links is the build inside the small claude.ai header (`<!doctype html><html><head>…</head><body>`, first line of the live page) that the older publishing tool added; it was kept on Dec 23 so pages display as before, plus a `claude:search` description after the title. Because of that header, browsers ignore the page's own Content-Security-Policy on the links (claude.ai applies its own there); publishing without the header needs a check that saving worksheets still works. Every link offers all 7 languages; the link's own language and English are recorded, the others use the device voice. To fit, the Spanish, French and Chinese recordings on their links are 16 kb/s copies (`record_lang.py --lang <l> --bitrate 16k --out <dir>`, build with `TB_VOICE_SRC=<dir>`), and the Chinese link's English is a 24 kb/s copy (`tools/narration/shrink_en.py --bitrate 24k --out <dir>`, build with `TB_EN_VOICE_SRC=<dir>`; clip lengths within 0.05 s). The repository keeps the 24/32 kb/s recordings. Each link build passed the narration parity test; the Chinese one also qa_narration, audio, audio_memory and zuri. Uploads go in parts of at most 60 MB and 240 files; the page <title> names the language ("Tenbright Español", "Tenbright Français", "Tenbright 中文"). The owner chose not to buy voices for now (Dec 7, 2026).

The live private link (updated Dec 6, 2026 at the owner's request: version 43 keeps the language list off the picture (inside the panel; globe-only button and logo-only brand on phones, `main` 281e675); version 42 adds the language button on Who is playing? (`main` 34e28ab); version 41 adds Korean (language files load on demand, `i18n/<lang>.js`) and the Kreyòl story-name fix, `main` 1bb2594 built with `TB_VOICE_LANGS=ht`, 383 files, about 230 MB, uploaded in two parts (v40, v41); version 39 carries recorded Kreyòl narration for Pip and Zuri, the same build as `main` ac98953, uploaded in two parts because one publish holds at most 64 MB (v38 = the Kreyòl audio packs 0-39 under the v37 page); 380 files, about 238 MB of the 256 MB a version may hold, so no other recorded language fits on this link; version 37 carries the multilingual audio fix for iPhone, the same build as `main` 325d0c1; version 36 carries the off-screen workbook, privacy notice v1.5 with saved worksheets and printing through the `downloads` capability, the same build as `main` 241d4bb; version 35 the Math Tricks & Treats pilot; version 34 the 6-children limit and compact saved answers, version 33 the voice memory fix, version 30 background music) is
https://claude.ai/artifact/DzUkbiyZdo9DFxotvogjHT

- A **deterministic math engine**: all problems, answers and worked steps come from code, never from an LLM.
  It covers 165 skills across Grades 1–5 (including money, time, measurement, geometry and the math of money since Nov 26, data, graphs, unit conversion, line plots with fractions, equal shares, liquid volume and mass, and kinds of angles and lines since Dec 1, and number bonds and division facts since Dec 11), with a misconception library (wrong-answer patterns mapped to "clue" feedback).
- **Discovery Adventure** (Tenbright 2.0 Phase 2, Nov 26, 2026): the adaptive starting walk, framed for the child as a
  number adventure. It starts near the child's school grade (gently, with an easier check, if the parent said math feels
  hard), checks key skills including one or two story problems, asks each in two kinds of question, and stops at 31 questions (25 until Nov 26, 29 until Dec 1; each raise keeps every core check when a spot check is added).
  A miss can bring one follow-up question: a story missed → the same kind of math without a story ("reading");
  a check failed → one question from the skill underneath ("foundation" or "new step"). Follow-ups never change pass or fail.
  Since Nov 26 each walk also has 2-question spot checks from the new strands, matched to the school grade, and since Dec 1
  (owner's consent) a third one for data and graphs (Grade 1 TM01+GE01+DA01, 2 MY02+MS01+DA02, 3 TM03+MS04+DA03, 4
  MY04+GE02+DA05, 5 GE03+TM04+DA06; `STRAND_ANCHORS`). A passed data check credits only data skills (`strandOf` in
  `applyPlacement`), not the measuring skills of the same region. The 42 simulated walks (6 grades × 7 answer profiles)
  decide the same core checks and pass the same skills as before (`test/walks_core.json`, checked in engine.test.js); walks are
  at most 2 questions longer (3 with a follow-up) and walks that fail early are not longer at all. They wait at the end of the queue and
  move forward once the questions left are just enough (`strandsForward`), so the core number checks come first; 2 of 2
  counts as known, anything less means practice on the map, with no follow-up. A child who has passed nothing is not
  asked them, and a passed spot check credits only skills of its own strand (`applyPlacement`). With the 29-question
  limit no core check is lost (checked in 42 simulated walks, all grades and answer profiles; about 4 questions longer
  on average than the 25-question walk; children who struggle get the same or a shorter walk).
  Rest stops every 3 checks; the walk is saved on the device and resumes. The child never sees a grade, level or score during
  the walk. (Outside the walk, lanterns lit and the grade chips on the map are mastery milestones, which the no-streaks,
  no-points rule allows.)
  Parents see "What the Discovery Adventure found" and an Understanding state per skill (understands, partly, with help,
  can do it but explaining why is next, not yet, still checking, not started). **Spaced-repetition mastery** rechecks each skill
- **Lessons:** illustrated step-by-step walkthroughs with Pip and "Work it with Pip" guided practice. Models include
  base-ten blocks, place-value charts, number lines, ten-frames, bar models, arrays and an interactive soroban.
- **Lantern Line**, a number-line warm-up game, plus a child journal and a parent dashboard.
- **Narration:** free, on-device **Kokoro TTS**, voice **`am_eric`** (American English, male) since Nov 27, 2026, at speed 0.8 since Dec 2, 2026 (was 0.95; see the narration standard below)
  (the owner's choice from 12 samples, to match Pip drawn as a boy; `af_heart` was used Nov 3 to 27), pre-recorded to `audio/pip-*.mp3`.
  Where the device voice speaks for Pip (other languages, or a line with no clip), `rankVoice` prefers a male device voice (`MALE_VOICE`).
  An earlier ElevenLabs "Simone" voice was dropped because the paid plan was insufficient.
  On Nov 25, 2026 the owner auditioned 13 Kokoro voices and kept `af_heart` as is; on Nov 27 he switched to `am_eric` (all clips re-recorded). His rule for Pip's speech:
  **no filler words** ("Hmm", "um", "well"...); use pauses instead (sentence breaks, commas).
  When Pip's English wording changes, run `python3 narration/record.py` after the build (see README.md):
  it records only the missing clips, from the app's own list of everything Pip says. The model files (about 350 MB) are not
  in the repo: a fresh cloud session must `pip install kokoro-onnx soundfile` and download them again (README.md says how).
  `kokoro-onnx` is used because PyTorch's download server is blocked in cloud sessions.
- **Voice answers** (opt-in) use the on-device Web Speech API. Children write problems on paper while Pip
  works them step by step, then answer by voice.
- **Languages:** English, Spanish (Latin America), French, Haitian Creole, Traditional Chinese (Taiwan),
  Modern Standard Arabic and **Korean** (added Dec 6, 2026 at the owner's request: all 7,665 phrases machine-drafted, story names
  in Hangul (`NAME_KO`), Sino-Korean number words, particles 은/는, 이/가, 을/를, 과/와, (으)로, 이에요/예요 chosen from the sound
  before them (`koJosa`; translations write the after-a-consonant form), Korean device voice, spoken answers and commands;
  not recorded: no Kokoro Korean voice). **Since Dec 6, 2026 the page holds English only; each other language's phrases are
  `i18n/<lang>.js`, loaded when chosen (`I.ensure`, `applyLang` returns a promise while loading) and cached offline,** which
  keeps the page at about 2.4 MB; with full RTL, an embedded Cairo font and LTR isolation for math. All translations are
  machine-drafted and need native-speaker review: `source/tenbright-mvp/tenbright-translation-review.xlsx`, rebuilt Nov 26, 2026
  with all 4,942 phrases and Arabic (`tools/translation-review/` regenerates it from the source).
- **"Living Pip"** animation: one character with moods, capoeira on correct answers with a berimbau sound, flyovers, a galaxy dive (about 1 in 3 correct answers, at
  most once per 20 s) and piano when idle. Settings are Full, Gentle or Still, and the app respects OS reduced-motion.
  **Jointed figures since Dec 24, 2026 (owner's quality directive; `docs/animation-system.md` section 7):** `18a-hero-rig.js` (poses), `18b-hero-draw.js`,
  `18c-hero-stage.js`, parts cut by `tools/art/rig.py`. Pip: ginga, esquiva, cocorinha, meia-lua de frente, queixada, aú (each once before any repeats; the old picture
  flips and the bananeira are gone). Zuri: Shape Spark (gathers light, releases a triangle, a square and a hexagon), leap, dance, with her own `spark` chimes. Rules in
  `test/hero_motion_test.py`: planted feet do not slide, limbs keep their length, no jumps, no flashing, pause holds, nothing moves under Gentle, Still or reduced motion.
  A capoeira teacher has not reviewed the movements.
- **Locked places say what opens them** (Dec 24, 2026; `firstLantern`/`lightFirst` in 03-map.js, `test/lock_message_test.py`): "Light this lantern first: <skill>", always
  a skill the child can open now. AS17 (Grade 2) no longer waits for a Grade 3 skill.
- **A hint names what the child sees** (Dec 24, 2026; `tipsFor(it)`, `test/hint_match_test.py`): the soroban question has its own hints (`PV03.build` in content.js); its
  beads are 64 px targets. Spanish says "farol" and Kreyòl "lantèn" for a lantern everywhere ("linterna" is a flashlight).
- **Map row and Pause (owner, Dec 4, 2026: "Move Zuri to the right... keep Pip exactly where he is"; "Pause Lesson" with
  "Great job! Take a little break. Your lesson is waiting for you!"):** the map row is Pip, the idea button, Zuri. The three
  keep the row's width, so Pip stands exactly where he did (checked to 0.6 px at 375, 820 and 1280 px); on phones (< 600 px)
  Pip keeps his old spot on the first line, Zuri goes to its right edge, the idea button is the line below; her violin caption
  is two short lines so it covers neither the button nor the screen edge. **Pause** (`pauseBtn()`, icon and the word; on
  phones icon over word, with Listen the same, and the title on its own line) is in the top bar of the lesson walkthrough,
  every question (all modes, Discovery Adventure included), games, adventures, Build Lab projects, labs, the Lantern Line and
  Shape Lab activities (`PAUSE_VIEWS`). It stops the guide's recorded line and keeps the rest from that moment
  (`AUDIO.play`, `clipsPlaying`), so Resume continues the same word, not the line; a device voice re-reads only the sentence it
  was in (`deviceFrom`, generation-guarded against late cancel events); speak()'s end, sprite loading, Play all, the voice-answer
  timer and sound effects wait (`whenLive`, `PAUSE.held`); CSS animations hold (`html.tb-paused`); the mic stops; the lesson
  clock (`session.start`) skips the break. The break screen (`#pause-layer`, outside `#app`, which is inert) shows Pip and
  Zuri at map size, the owner's message, three break ideas (stretch, a slow deep breath, a drink of water), Resume, Listen,
  Exit; the guide on screen reads it (`breakSay`, its own token, never `speakToken`). Exit asks "Leave this lesson now? You can
  come back to it any time." (Keep learning resumes; Escape steps back), then clicks the screen's own back button, so saving
  is exactly what Map/Games already did. Nothing is stored. The Play all toggle now says "■ Stop" (two "Pause" buttons would
  confuse). Owner confirmed the wording on Dec 4, 2026: "■ Stop", "Resume lesson", "Exit lesson" (sentence case) stay as is. Test: `test/pause_test.py`.
- **Voice audio memory fix (TB-QA-020/021/024, Dec 4, 2026; found by the full inspection, report
  https://claude.ai/artifact/3BqRzVmcAfYgLxvLUtf3PF):** recordings used to sit in 10-minute sprites, decoded whole (about 115 MB
  each); choosing a child preloaded all 44 of Pip's (+4.8 GB browser memory in 50 s) and one lesson decoded 5-9. Now
  `record.py` writes every clip as a standalone MP3 packed into ~0.6 MB files (`audio/pip-c*.mp3` 162, `audio/zuri-c*.mp3` 65;
  map format 2: [pack, byte offset, byte length, lead, duration]); the app (`loadSprite` = fetch a pack, `clipBuffer` = decode
  one clip's bytes, `prepareClips`) keeps at most 24 packs and 40 MB of decoded speech (`AUDIO_BUDGET`, oldest out) and
  only fetches pack 0 on choosing a child. Measured: +99 MB after the tap, +245 MB after 8 lessons, first line in 42 ms.
  Repacked from the recording cache (no new recordings). Test: `test/audio_memory_test.py` (in the gate, 55 suites).
- **Multilingual audio fix (owner's audio directive, Dec 5, 2026; owner's iPhone: music and narration played in English, both
  silent after switching to Haitian Creole).** Root cause, reproduced on an emulated iPhone: (1) only English narration
  touched the audio context inside a tap, so once iOS suspended the app's audio (background, lock) a tap woke it in English
  only; iOS's non-standard "interrupted" state was never resumed in any language; (2) outside English the music was lowered
  18 dB for every line's reading time even with no voice to hear (an iPhone has no Kreyòl voice), and a device-voice line that
  iOS dropped or never ended kept it lowered for good. Fix (`src/app/14-voice.js`): `audioCtx()` resumes any non-running state;
  `soundUnlock` on every click, touchend, keydown and pointerup (silent sample plus one silent utterance, which iOS needs
  before the device voice may speak); the music dips only when a recording or device voice really starts (`setTalking(on,
  heard)`, `musicDuck` in `playPlan` and the utterance's onstart); a 2.5 s start watchdog and an end limit for device speech;
  `applyLang` stops the old language's speech and picks the new language's own voice (never English or French for another
  language). Child notice `#sound-note` (`soundNote`): "Tap to turn on sound." (Turn on sound button), "This device has no
  voice for this language yet..." (once per language choice, hides after 8 s), "Getting the voice ready." (after 0.9 s of
  loading); the page keeps room to scroll under it. The grown-ups Sound check names the device voice for the language. Nothing
  stored. Permanent suite `test/audio_lang_test.py` (emulated iPhone, not a physical device; the standards' testing table
  makes it mandatory for any change to languages, narration, lessons or music). Recorded Kreyòl and Arabic narration would
  need a licensed voice or voice talent (owner decision, spend).
- **Recorded narration in every language (owner's narration parity directive, Dec 5, 2026; `source/tenbright-mvp/docs/MULTILINGUAL_NARRATION.md`).**
  Root cause measured: the words existed in all languages (48 of 50,854 utterances had an untranslated sentence), but only
  English was recorded; other languages used the device's voice, and no device has a Kreyòl voice, so a Kreyòl child heard
  no instruction on any event (and es/fr/zh/ar were silent on a computer with English voices only). Now each language has its
  own recordings, played by `speakLang` through the English player (pause, pace, ducking, one voice): clips from
  `I.sentencesL`/`I.segmentL`/`I.numberChunksL`/`I.planL` in i18n.js (fixed lines whole; generated lines as phrases plus number
  pieces in words, spelled-out numbers included); maps `audio/<lang>/<speaker>.json` fetched when the language is chosen
  (`loadLangVoices`, `/*AUDIOLANGS*/` index from build.js; `TB_VOICE_LANGS=ht` limits a build); a line without a recording
  uses the device voice of the same language, never English. Recorder `narration/record_lang.py --lang <l> --jobs 4`
  (corpus from `__tbSpeechCorpus(per, who, raw)`, cache in ~/.cache/tenbright-narration, 24 kb/s packs of 1.5 MB).
  **Voices (owner, Dec 5, 2026): all languages; male Pip except Kreyòl.** Kreyòl: Kokoro ff_siwis for Pip and Zuri, phonemes
  from `narration/kreyol.py` (phonemic official spelling, final stress); Spanish em_alex / ef_dora; French em_alex (Spanish male
  voice reading French) / ff_siwis; Chinese zm_yunxi / zf_xiaoxiao (misaki G2P). Arabic is not recorded (no voice here reads
  unvowelled Arabic; licensed voice = owner decision) and keeps the device voice. Kreyòl recorded (10,906 clips, 96.7 MB,
  99.76% coverage); Spanish recorded Dec 6 (Pip 10,293 clips 95 MB, Zuri 5,343 clips 48 MB; coverage 99.71% / 99.76%); French recorded Dec 6 (Pip 10,196 clips 86 MB, Zuri 5,371 clips 47 MB); Chinese recorded Dec 6-7 (Pip 11,177 clips 119 MB, Zuri 5,752 clips 70 MB). Coverage Dec 7 (Pip / Zuri): es 99.86 / 100.00, fr 99.83 / 99.81, ht 99.85 / 100.00, zh 99.88 / about 99.8. **Data things are clips of their own in every recorded language** (Dec 7, `thingClips`, whole words; found when the test's fresh sample put French Zuri at 99.39%). **Chinese joined sentences** (Dec 6): Chinese has no space after 。, so `planL` plays a joined sentence's recorded parts (`planS`, splits only at 。！？), and the ribbon colours red, blue, green are clips of their own in Chinese (`ZH_THINGS`), since a data question names two of them with no number between. The recorder samples 600 questions per data skill and 240 per Zuri skill (`__tbSpeechCorpus(per, who, raw, { dataPer, zuriPer })`). Family link: 256 MB per version, so English + Kreyòl only. **Story names are clips of their own** (Dec 6, 2026, `segmentL`/`nameL`): a phrase was recorded with only some of the 17
  names, so a line with another name fell back to the device voice (found by the parity test: Spanish "Elijah"); the parity test
  now replays every story line with every name. Fixed on the way: a
  comparison sign between numbers was named as a sign in all 5 languages ("25 the greater-than sign 19"); spoken answers:
  Kreyòl numbers ending in 14 ("katòz" lost its ò, 714 heard as 704) and French 420-429. Tests: `test/narration_parity_test.py`
  (11 instructional events x 6 languages x emulated iPhone and English-only computer, against English, plus 99.5% coverage),
  `node test/speech.test.js` (every number 0-999 round-trips in every language). Native-speaker listening review pending:
  voice review page https://claude.ai/artifact/4HmFGPBSTu8NL5s6Nv65jn
- **Children per device and saved-data room (TB-QA-022; owner, Dec 4, 2026: "Limit to 6 children per device"):** at most 6
  children (`MAX_CHILDREN`, the sample learner not counted); with 6, Add Player (Who is playing?) and + Add child (grown-ups page)
  disappear, the grown-ups page says why (`CHILDREN_FULL`), and the add form refuses; a device that already holds more keeps
  them all. Answer records are stored compactly: `save()` writes each {correct, format, hint, mis, at, kind} as the array
  [1/0, format, hint, mis, at, kind] (`packState`), `load()` turns them back into the same objects (`unpackAttempt`), and
  older object records load as they are. Same fields, so no notice change. Six children at the caps (60 answers on every skill,
  200 sessions) store 2.48 million characters, 47% of a browser's ~5 MB for the site (5.02 million before compacting, which
  barely fit). The helpers are function declarations because `load()` runs before that part of the script: as `const` they
  threw, and the saved data would have been set aside as unreadable (caught by the test). Test: `test/child_limit_test.py`.
- **Background music (owner, Dec 4, 2026; evidence and evaluation plan in `source/tenbright-mvp/docs/background-music-evidence.md`):**
  Focus, Explore and Relax, two loops each, **all composed and synthesized by AI (owner's rule, Dec 4, 2026: "all music are
  created by AI and no one can claim themselves as being the author")**: `tools/art/bgmusic.py` writes
  `src/sounds/music/*.mp3` (mono, 80 kb/s, 3.1 MB in all, loops padded so a decoder delay cannot open a gap, seams at the
  quietest moment) and `music.json` (loop points, injected by build.js at `/*MUSICMAP*/`). A Bach arrangement was replaced by an
  AI-composed etude for this rule. Every audio file is in `docs/AUDIO_ASSET_REGISTER.md` (AI-generated material has no human
  author under US Copyright Office guidance, so no one can claim it, and GMIA cannot stop copies). Behaviour (`MUSIC` in
  `src/app/21-music.js`): **off by default** (owner's decision, Dec 4, 2026: keep music off by default); "Match what I am doing" plays Focus in
  lessons and questions, Explore in games, labs, island, Shape Lab and Lantern Line, Relax on the map, journal, end and rest
  screens, nothing on grown-up screens (`MUSIC_AUTO`); one track at a time with a 1.2 s crossfade; ducks to 0.12 (about -18 dB)
  within 0.25 s whenever Pip or Zuri speaks (`setTalking` -> `musicDuck`), back over 1.2 s; gives way to Pip's and Zuri's
  tunes (`FX.tuneUntil`); fades out with a paused lesson and keeps its place (`MUSIC.pos`), resumes from there; silent while
  the app is hidden; a file that fails is skipped. Controls: the map's **Music** button opens a card (on/off, four kinds,
  Quieter/Louder in 5 steps) and the grown-ups page has the same settings. Preferences are device settings
  (`S.settings.music`, `musicEnv`, `musicVol`), nothing in the child record, so the notice is unchanged. Logging which music
  was on per session for the pilot would need notice v1.5 (owner decision). The clue sound is now a soft rising pair; one effect
  never repeats within 330 ms. Test: `test/music_test.py`.
- **Badges:** 9 badges that unlock Pip accessories (the 9th, Money adventurer (was Market maker until Dec 10, 2026), for 3 money adventures, gives a sun cap). Rewards are earned only and never sold.
- **Child separation:** each child can have "secret pictures" (tap 3 of 9) to open their profile. Pictures are salted and hashed,
  and the lock is on by default from the second child.
- **Pictures of what is being learned** (owner's rule, Nov 27, 2026: "show an image of a dime using the correct currency... the same
  rule should apply to everything else"): coin questions show real US coins (`art/coin-*.webp`, from public-domain US Mint images,
  `tools/art/coins.py`, sizes in proportion); money and story questions get a `{ type: 'paper', scene: [...] }` model or `obj` on
  their model in engine.js (`OBJ`, `coinsFor`, `billsFor`), drawn by `sceneHtml`/`objHero`/`grpHtml` in `src/app/24-pictures.js`: coins, cartoon
  bills (no realistic banknote images: 18 U.S.C. 504), price tags, the story's own things in groups, share circles. Pictures are
  decorative (aria-hidden): the question text carries the facts, and a tag only repeats a number from the question.
  Object art `src/art/obj/*.svg`: Microsoft Fluent Emoji (MIT, credit on the Terms page and `art/obj/LICENSE.txt`) plus 7 drawn to
  match; `build.js` copies them, adds them to the offline cache and fails if one holds a link or script. The nickel is a real
  Jefferson nickel but the 1938–2004 design (Wikimedia rate limits blocked the current one; swap `art-source/money/nickel-front.*`).
  ElevenLabs images made on the free plan (Zuri concept, `art-source/objects/sheet-1.png`) have no commercial licence: not in the app.
- **PWA:** installable and offline, using `sw.js` and `manifest.webmanifest`. The service worker registers only over http(s).
- **Art:** the welcome, celebrate and journal scenes in `art/` have depth maps for mouse and device-tilt parallax.

## Every Number Has a Friend (Number Intelligence System; owner, Dec 11, 2026: "Approve as recommended"; `docs/NUMBER_FRIENDS.md`)

- Assessment: https://claude.ai/artifact/NQVCTfRanwbbKhwLuSBm9V. Six phases, each merged only at 0 failed; Phase 6 (review,
  baseline, pilot) and every release are the owner's. Approved rules: no percentages or ratios; no times recorded (fluency =
  spaced rechecks right first time, no hint, on 3 different days); "explain your thinking" only by choices, ordering steps or
  a worksheet prompt to a grown-up; Phases 1-4 store nothing new (a per-strategy or per-fact record needs notice v1.6, decided
  before Phase 5); baseline before any claim; "friendly number" is now **"round number"** so "friend" means a number bond only.
- **Phase 1 (built Dec 11, 2026):** NB01 Number bonds to 10 (Grade 1) and NB02 Number bonds to 20 (Grade 2), new leaves in the
  Addition Adventure appended last (no older skill needs them; placement unchanged); `bondItem` asks a missing part, a missing
  whole, or taking away as a friend question ("Think adding: 4 + ? = 9."); picture model `bond` (`bondHtml`, "?" until the last
  step); `WAY_ORDER['−']` puts `think-add` first (fits within 20); the number-bonds strategy is taught (was a trial; 3 trials
  remain); fingers are welcome in the home activity. Grade totals 22, 43, 35, 29, 22. 47 phrases machine-drafted in all 6 languages, 14 replaced (7,495 per language). Test: `test/number_friends_test.py`.
- **Phase 2 (built Dec 11, 2026; owner approved the pictures):** seven Number Friends pictures drawn in code
  (`src/app/26a-number-friends.js`, `19d-number-friends.css`), the second frame of 12 lessons (`NF_SKILL`, `NF_LINE`), fixed
  example numbers, one-time animation with fill `backwards` (finished picture under Still, reduced motion and pause), Zuri's
  face on the doubles mirror. 15 sentences in 6 languages (7,510 per language), clips in 5 languages.
- **Phase 3 (built Dec 11, 2026, under the owner's go-ahead to keep working):** DV01 Division facts within 100 (Grade 3, new
  leaf after MU13; think multiplying, sharing, groups, fact families; `divgroups` picture); 7 ways to multiply and divide in
  `E.WAYS` (double-double, ten-less-one, five-and-more, skip-count, think-multiply, halve, count-groups); `WAYS_PILOT` now 20
  skills; `sentenceTrue`/Teach Pip read × and ÷. Totals 22, 43, 36, 29, 22 (152 skills). 39 sentences in 6 languages (7,549).
  The math specialist review for this phase is still the owner's to arrange.
- **Phase 4 (built Dec 11, 2026):** the Number Friends Challenge (`E.GAMES.friends`, `friendsRound`), six stages opened by
  C104, NB01/AS03, NB02, AS01/AS02, MU08/MU10, MU13/DV01; the newest stage about half the rounds; the which-way stage offers three
  way names with exactly one that fits (text choices in the game view). No clock, best or score; never changes mastery.
  15 sentences in 6 languages (7,564 per language).
- **Phase 5 (built Dec 11, 2026; nothing new stored):** worksheet Number Hack box (`worksheetPlan().hack`, own random stream so old
  sheet codes print the same questions; answers on the key) and the grown-ups card "Number Friends" (`friendsParentHtml`, from saved
  data only). Per-strategy or per-fact records need notice v1.6: the owner's decision, not built. 11 phrases in 6 languages (7,575).

## Page-by-page content audit (owner's directive, Dec 22, 2026; `docs/content-audit/README.md`)

- Stage 1 (extraction) done: 1,368 pages, 84,543 lines; viewer https://claude.ai/artifact/25eF1HWJ9r3N6EjiQX33yo (rebuilt Dec 24, 2026 from the fixed app: 1,383 pages, 84,411 lines (refreshed again Dec 24 after the script edits and the QC review: 1,383 pages, 84,568 lines, all 65 edits marked as in the app); people outside the organization are invited to it). **Since Dec 24 the owner edits lines right on that page** (Edit, Reviewed, Your changes, Change log); "apply my script changes" means: read its `edits` collection and follow the README. Stage 2 (review, scores, proposed rewrites)
  changes nothing in the app; the owner approves the rewrites before stage 5 (implementation).
- **Stage 2 done (Dec 22, 2026), waiting for the owner's approval:** 67 findings (12 "fix first") and 146 shorter sentences, every page scored:
  `docs/content-audit/tenbright-content-review-2026-12-22.xlsx`, page https://claude.ai/artifact/EALnBp1sXUtHDsKkVq7Mbe. Worst: 64 worksheets print
  questions without the picture or numbers they need (all of PV11 and F302).
- **The 12 "fix first" findings (owner, Dec 23, 2026: "Fix 12 and update links") and 25 of the 27 "should fix" findings (owner, Dec 23: "Yes, I approve it") are fixed, and so are the 28 "polish" findings (owner, Dec 23: "Yes, start on the 28 'polish' findings next"); the 146 shorter sentences are in too (owner, Dec 23: "Start on the 146 shorter sentences next").** M7 is decided (see Trapezoid below). One "should fix" finding is still the owner's: P2 (company name, address, email, phone).
  Rules to keep (`test/content_fixes.test.js`, `test/content_fixes_test.py`): a worksheet question prints the picture or the two
  numbers it needs in every section (`wbNeedsPic`, `wbSign`), and pictures print in colour (`print-color-adjust: exact`: blocks
  and shading are backgrounds, which browsers otherwise leave out); cheat sheets print every step; the asked digit appears once
  (`askOnce`); halfway is "We round halfway up", never "closer"; a bar's label (`lab`) hides the answer until it is given; one bar
  per whole; wrong reasons (`MIS_GRADE`, `reasonPool`) and "Why did that work?" choices never come from a later grade; four-digit
  tables have four headings (Th H T O when narrow); no picture is wider than its card at 375, 760 and 1280 px; the Lantern Line
  says which way the spot is (`lineVerdict`), with no percentages. Sheet codes made before Dec 23 print the same questions
  except for C103, PV04, F401 and F503.
- **"Should fix" rules to keep** (`test/content_should.test.js`, `test/content_should_test.py`): every number label on a question or lesson
  picture is at least 15 px on a phone (`picFs`, `inX`; the drawing's width is 308 px on a 375 px phone; the protractor's rows and
  Number Friends part labels are not covered yet); printed numbers are 9 pt or more and no screen card prints (`wbPicBox`, `onPaper`);
  "Write it on your paper" shows only real number sentences (`paperProblem`), a story problem says "Draw the story on your paper.";
  blocks taken away stay, crossed out (`blocksTake`, `.gone-b`); a story box `[label, value, 'after']` waits until the child has
  answered; AS17 choices never start with "Because", and Pip's closing sentence is the item's `because`; one thing is named as one;
  a real thing is never named for its own shape; no speed words; the starting walk is always the "Discovery Adventure".
- **"Polish" rules to keep** (`test/content_polish.test.js`, `test/content_polish_test.py`): paper says "Write", never "Type" (`wbAsk`); printed numbers of five
  digits or more have commas (`wbBig`, `wbKeyNum`); the drawing task names every place or splits a box into parts (`wbDrawTask`); a number under 100 shows no hundreds
  box (`blocksLabel`, `blocksStep`); a number sentence stays on one line and shrinks, never below 20 px (`oneLine`, `fitOneLine`); a race keypad's one extra key replaces
  Clear; the Growth Lab lists Jar A first and starts at 2 years; every lesson opens with something to think about; speed is never the reason to learn a skill; "We have
  1 ten", never "There are 1 ten"; "fewer" is a counting word for the {T} slot in i18n.js.
- **Shorter-sentence rules to keep** (`test/content_short.test.js`): one idea a sentence; what Pip did and every real-life line stay at 14 words or fewer, Grade 1 real-life
  lines at 10; none of the old long sentences comes back. Wording adapted from the approved list where it would mislead: C101 says "Say 82. Then count 1 more." (never the
  answer in step 1), numbers of 100 or more say "Then do the next place.", stories use the name and never "he" for a child, "First come tenths. Next come hundredths."; the
  piggy bank and toy shelf idea checks answer "More" or "Less". MX1 (multiplying) keeps its longer line, because a shorter one would repeat M09's.
- **Lesson openings** (owner, Dec 24, 2026; `test/lesson_opening.test.js`): a lesson never says the same sentence twice in a row, in any language, near repeats ("Every digit…", "Each digit…") included. PV04, PV05, AS03 and WP02
  now open with a question the next line answers.
- **Trapezoid (owner's definition, Dec 23, 2026, closes M7):** "A trapezoid is a four-sided shape with at least one pair of opposite sides that are parallel." The GE05 lesson says it word for
  word. So every parallelogram, rectangle, rhombus and square is a trapezoid too (the `family` lists in shapes.js), never "only one pair" as the rule. "Trapezoid" is not offered as a wrong name for a square,
  rectangle or rhombus in GE10 and GE14 (`wrongName`) or beside one in Shape Match; GE05 still offers it when asking for the best name, and explains that the best name is the most exact one. GE06 (Shape families)
  teaches it and asks 7 yes-or-no questions about it since Dec 24, 2026 (owner; older GE06 sheet codes can print other questions). Some school programs outside the US teach "only one pair": ask the native reviewers. Test: `test/trapezoid.test.js`.
- **Kreyòl writes "kap" in one word, never "k ap"** (owner, Dec 24, 2026: "Kiyès kap jwe?", "sa kap vini apre", every line). "fèk ap" is another word and stays. `test/translation_gaps_test.py` checks it.
- **Translation gaps** (`test/translation_gaps_test.py`): about 121,000 spoken and lesson lines are checked in all six languages; one line without a translation fails the
  gate. If `record_lang.py` reports "skipped as untranslated" above 0, a translation is missing: add it before recording.
- **Every screen in the child's language** (Dec 25, 2026; `test/screens_translated_test.py`, about a minute): the gate opens every page in Spanish (with `docs/content-audit/pages/extract.js`) and fails if a
  button, bubble or heading stays in English; all six languages must have the same phrases. 14 phrases added (machine-drafted). A line spoken after a number sentence is joined with `useSay`, never with a bare space.
- **Fix Pip's mistake froze on PV04** (since v22; fixed Dec 22, 2026 at the owner's request): `makeMistake` now passes the question's
  `highlight` on to the picture. `test/mistake_test.py` plays every skill's mistake question from the reason to the right answer.

## The owner's script edits (Dec 24, 2026; `docs/content-audit/script-edits-2026-12-24.md`)

- "Apply my script changes": all 65 of his edits are settled (edit 2 had the Word Problem Bridge, Grade 3 text on Place Value Peaks; it is on the Bridge, and Place Value Peaks keeps its own words). **The map's words live in `src/app/03a-map-words.js`**
  (`MAP_WORDS[place][all|1..5]` = tag, lines, list): the tile shows the tag and first line, the card all of them, and Pip reads exactly that (`destSay(id, grade)`, recorded). Every line must be true of what
  that place teaches in that grade. Kept out: racing a clock, speed, "champion / master / smart / star" labels, notes to adults, outcome claims. A place keeps one name at every grade; his other names are tags.
- **"Lantern Line" is now "Number Line"** and the third category is **"Thinking and Exploring"** (was Thinking and Discovery); older notes in this file still use the old names. Lanterns are "glowing". A grade with
  no lessons in a place says "For Grade 3 and up · Not part of Grade 1 yet." or "Find it in Grade 3." from the engine (`notHere`). "Light this lantern first: …" stays.
- **Pip's idea** has a card under the map row (`ideaNote`): the skill, a line or two, "Pip’s tip:" (the skill's own strategy; his make-a-ten words only for AS05) and Listen. PV04's check reads "Check: 200 + 30 + 8 = 238."
  Test: `test/map_words_test.py`.

## QC review (owner, Dec 24, 2026: "another in-depth QC review of the entire App"; `docs/content-audit/qc-review-2026-12-24.md`)

- Rules to keep (`test/real_sense.test.js`, `test/random_taps_test.py`, `test/translation_gaps_test.py`, `build.js`): a sharing question shows one group for each child; real things have real sizes, masses and prices; a "new story" needs
  the skill itself (volume in layers, a pattern used week after week); a sentence with a number inside it is translated whole, then the number is styled (never cut into pieces); translate a name first, then capitalize it (`capWord`);
  a translation uses only the slots its English line has (the build fails: "{Q}" and "{N}" had been shown to children); steps are joined with `joinSteps`, never `.join(' ')`.
- Pictures: a clock's numbers are drawn over the long hand, which reaches the minute marks; on a 15 cm ruler 11, 13 and 15 sit one row lower; 0 and 180 sit above the protractor's base line; a picture sits in the middle of its card.
- Phones up to 430 px: top-bar buttons are icon over word, 64 px (`19-pause.css`); every `svg.mpic` reads left to right in Arabic; Korean never breaks a line inside a word.
- Answer buttons (`.choices`) are at least 88 px wide on every screen, also in a card that hugs its content (races, hack lessons). A test that fails now and then is traced to its cause, never just run again.

## Missing topics (owner, Dec 25, 2026: "Build missing topics")

- 13 new skills close the gaps found by comparing the app with the 126 Common Core standards: GE15 Halves and fourths, WP06 Stories with three numbers (Grade 1); MS11 Estimate lengths, MS12 Measure with two units
  (2); FR01 Equal fractions, FR02 Compare fractions with the same top or bottom (3); GE16 Right triangles, MS13 Find a missing side (4); FR03 and FR04 fraction stories, FR05 Multiply to get more or less, EX01 Math sentences from words, PT01 Compare two
  patterns (5). All are leaves appended last: no older skill needs them, the Discovery Adventure does not ask them, saved progress is unchanged. Totals 24, 45, 38, 31, 27 (165 skills).
- **Draw a Shape**, the Shape Lab's 8th activity (`SL_DRAW`, `drawFacts`, `drawClue` in engine.js; 5 × 5 dots of 64 px): the child taps a corner at a time; a wrong shape gets a clue about what it is. The drawing is not kept.
- Clues MF13 (kept the same top number), MM7 (counted the other unit), PT1 (added the gap). MF1 and MF2 can now appear from Grade 3, so worksheet codes made before Dec 25 can print other wrong reasons for F301 and F302.
- Rules to keep: cups are halves, thirds, fourths, sixths or eighths, never fifths; a group in brackets never breaks over two lines (`.nw`); EX01 is never "worked out" on the paper card; the MS11 and MS12 worked example always
  has a picture; math in an answer button reads left to right in Arabic (`isolateMath` includes buttons). Arabic writes the names بيب and زوري. Tests: `test/missing_topics.test.js`, `test/missing_topics_test.py`.

## Cheat sheets (owner, Dec 11, 2026: "a cheat sheet hack for each individual subject ... easily accessible and printable")

- One printable sheet per subject (the 11 places on the map) and grade (`src/app/29c-cheatsheet.js`, `19e-cheatsheet.css`, view
  `cheat`): the subject's Number Hacks (lesson ways, with "Fingers and beans are good helpers." for Grades 1-2) and, for every
  skill, its hack (the skill's `strategy` line in content.js) and an engine example with up to three steps (fixed seed, so a
  sheet prints the same each time). Reached from a "Cheat sheet" button on each subject's map card (child, "Ask a grown-up to
  print") and the grown-ups card "Cheat sheets" (all 11). Printed like a worksheet: the print window, or one HTML file through
  the `downloads` capability on the family link (`csPrint`). Nothing stored; nothing about the child printed. 16 phrases in 6
  languages. Test: `test/cheatsheet_test.py` (every subject and grade, print layout, file hand-over, es/ar/ko, phone).
- **Counting on starts at the bigger number** (Dec 24, 2026; `countOn` in engine.js, `test/count_on.test.js`): C102 and AS01 steps said "Start at 8 and count on 11" under a hack that says the opposite. The
  lesson picture does the same now, and taking away within 20 crosses out the counters (it was drawn as "+ 0"). `test/step_pictures_test.py` reads the number sentence under every step picture.
- **The Number Hacks Cheat Sheet, Grade 2 (owner's text, Dec 24, 2026: "Please replace the current Tenbright Cheat sheet Grade2"):** `29d-number-hacks.js` is the first of two Grade 2 Addition Adventure sheets
  (all other sheets are engine-made); the earlier engine-made one stays one tap away, "Short list of hacks" (owner, Dec 24: "keep the earlier version as well so the children can select"; the choice is kept in memory only): "See the Numbers" (ten-frame, blocks, number line, bonds, drawn in code; his linked photos are other companies' and are not used), 5 hacks, the 14 skills, facts, checklist, challenge, answer
  key (shut until a tap; last page on paper). Two of his lines were corrected: "Trade 10 tens for 1 hundred. That leaves 30." (was "Trade 100 for 1 hundred.") and "Putting numbers together finds how many in all." (was "makes a bigger
  amount": 0 + 20 = 20). His words "smart", "friend" and "friendly number" are allowed on this sheet. Tests: `test/number_hacks_test.py`. An earlier text ("The Amazing Number Hacks!") was reversed; it stays on branch `claude/cheat-sheet-g2`.
- **Hack lessons (owner, Dec 24, 2026: "make it a living Number Hacks reference", "give every hack the same teaching sequence"):** `29e-hack-lessons.js`, view `hack`, button "Learn this hack" on every card. Seven steps: Meet the
  Problem, Discover the Hack, Watch It Happen, Try It Together, Your Turn, Explain It, Real-World Mission (Make a Ten: tap apples into a basket; the others use `E.useIt`). `hkScript(skill, numbers)` makes the words, the answer and one picture per
  line; pieces keep their name and move (ten ones stack into a rod), never made or lost. The child sets the pace; nothing stored, mastery unchanged. Test: `test/hack_lessons_test.py`. New hacks of other grades follow the same seven steps.

## Content audit and child language (owner's directive, Dec 10, 2026; `docs/content-audit/README.md`)

- Every written and spoken line is inventoried (`docs/content-audit/tenbright-content-inventory-2026-12-10.xlsx`, 8,251 items) and
  re-auditable with `bash docs/content-audit/tools/run_audit.sh` (about 70 s). **Approved by the owner ("Approve as recommended",
  Dec 10, 2026) and applied:** Pip and Zuri no longer say they are computer-made or name the team; the grown-ups pages drop the
  "AI voice model" and "computer's own voice" wording (the two "train AI" data promises stay); 146 child lines simplified to the
  5–6-year-old standard (one idea a sentence, under 14 words, plain words for item, promise, several, whether, instructions,
  materials, rate, number sense); math curriculum words stay with their explanations; renamed: Money Smarts, Patterns and Mystery
  Numbers, Thinking Puzzles and Math in Your Head, Money adventurer, Young Business Builder, Young Inventor, worksheet level
  "Getting started" (was Foundation), music "Thinking" (was Focus); rounding lessons say "the closer 100". 203 new phrases
  machine-drafted in all 6 languages. "Mastered"/"Certified" stay (grown-ups table only).
- **Worksheets print fully in every language (Dec 10, 2026).** The audit's 226 lines were one sheet per skill and level; across
  sheets the real count was 1,644 English sentences in Spanish. Causes: the answer key joined steps into one sentence, Pip's
  mistake joined two lines, a missing step's blank ("tens: 6 − 2 = ____") hid its pattern, and 54 home activities and labels
  had no translation. Now each sentence reaches the translator alone (`wbJoin`, one `escM` per line), a blank is translated
  with a stand-in number then blanked (`wbBlank`), Chinese sheets use 。 after math-only sentences (`wbZh`, display only, so
  the recorded narration is unchanged) and the 54 phrases are machine-drafted in all 6 languages (shown, not spoken: no new
  recordings). `test/workbook_test.py` renders every sheet and answer key (894 per language) in es, fr, ht, zh, ar, ko: 0
  English sentences.
- **Unreached phrases checked (Dec 10, 2026; `docs/content-audit/reachability-2026-12-10.csv`):** of 1,232, 673 are live (shown by
  current code on screens the audit crawl does not drive), 238 retired phrases were removed from all 6 language files (7,702
  each), 321 kept unconfirmed; on Dec 11, 79 of those (older versions of current sentences, old names) were removed too (7,623 per language); tracing the other 242 to the code they were written for removed 161 more (7,462 per language), 81 kept. The welcome note's "Nothing is sent to a server, shared, or used to train AI." (dropped by the
  morning's wording pass) is restored; `qa_security_test.py` requires both "train AI" promises word for word.

## Release audit rules (Nov 26, 2026; report: https://claude.ai/artifact/ApwqaLXDvYgev5PwtMUJzv)

- The page stands on its own: `src/app.html` starts with `<!doctype html>`, `<html lang>`, a phone viewport
  (`viewport-fit=cover`) and a Content-Security-Policy that allows only the app's own files. Until Nov 26 the claude.ai host
  added the doctype and viewport, so the app ran in quirks mode at 980 px on phones anywhere else. `build.js` fails without them.
- No regex lookbehind (`(?<=`, `(?<!`) anywhere in the app: Safari before 16.4 cannot parse it and the whole app goes blank
  (iPhone 6s/7, iPad Air 2, iPad mini 4). `build.js` fails if one appears; `i18n.js` has `splitAfter` for "split after a mark".
- Data safety (`DATA` in `src/app/02-storage-language.js`): unreadable saved data is copied to `tenbright-mvp-v1-unreadable-<time>` and never
  overwritten; once another tab saves or erases, this tab stops saving and shows a Reload card; a failed save shows a warning on
  the grown-ups page; `navigator.storage.persist()` is asked on grown-up screens; iPhone/iPad Safari (not installed) shows a
  Home Screen tip because Safari can clear site data after 7 days without use.
- Older Safari: every `color-mix()` declaration has a plain fallback before it; blur effects carry the `-webkit-` prefix.
- Child controls keep 64/88 px on every screen, including Pip's wardrobe, icon buttons in crowded bars and short translated labels.
- apple-design review (Nov 27, 2026; the design system in `source/tenbright-mvp/docs/design-system.md` is built on that skill):
  entrance animations use `backwards` fill, never `both`, so they do not hold `transform` and block the press scale; no
  full-screen moving backgrounds and no endless slow pulses (the who-page drift and glow were removed); every new glass
  surface gets `prefers-reduced-transparency` and `prefers-contrast` fallbacks; `.stage` fills the window (100dvh);
  captions on the night sky use the light caption colour in both themes. Living Pip's animations are the owner's and stay.

## Quality assurance program (owner's QA directive, Dec 2, 2026; report: https://claude.ai/artifact/SQ7zzTvvoVDpRrLGDZtd3f)

- `TENBRIGHT_QUALITY_STANDARDS.md` is permanent: read it before building a feature; `bash tools/qa/run_all.sh` (all 92 suites,
  logs in `.qa-logs/`) must report 0 failed before a merge. Defects use IDs `TB-QA-###` and severities P0 to P3.
- Fixed in the program: the unused intake answer `startHint` is no longer collected and is deleted on load (TB-QA-002); the
  privacy notice names the school grade (TB-QA-003; whether that needs a notice version bump is for the owner and attorney);
  the night sky is one kept fixed layer `#sky` (classes `sky-on`, `sky-map` on `<html>`, set in `render()`), and while it
  shows the page colour is the sky's dark blue so contrast checkers read it (TB-QA-004, 007). Never paint page-tall
  gradients on the element a render replaces.
- The child record's keys are checked against an allow-list in `qa_security_test.py`: a new stored field fails until it is
  reviewed against the privacy notice.

## Feature preservation and the competitive scorecard (owner, Dec 4, 2026; standards section 12)

- **Feature preservation requirement:** "Every new enhancement should have regression tests demonstrating that existing
  functionality still works." Every shipped feature is in `source/tenbright-mvp/test/FEATURES.json` (46 on Dec 4, 2026) with
  its suites and scorecard categories. `test/preservation_test.py` (in the gate) fails if a feature loses its suites, a suite
  is unclaimed, a feature is removed without the owner's recorded approval, a suite is deleted, or any suite has fewer check
  lines than `test/preservation-baseline.json` (1,621 on Dec 4, after the Math Tricks pilot). After adding a feature: add its entry and suites, then
  `python3 test/preservation_test.py --update` (only raises the baseline). Never weaken a test to make a change pass.
- **Competitive scorecard:** `docs/COMPETITIVE_SCORECARD.md`, used for **every feature and development decision**. Owner
  proposed EE 25, child experience 20, personalization and AI 15, UX and accessibility 15, parent and educator 10, technical
  10, differentiation 5. **Adopted by the owner on Dec 4, 2026 ("approve as recommended"):** EE 25, CX 15 (healthy engagement, not time-on-app),
  **SP safety, privacy and ethical design 15 plus a pass/fail gate**, PA personalization and adaptivity 10 (outcomes, not "AI"),
  UX 15, PV 10, TQ 10, differentiation shown as the gap to the best competitor (not scored twice). Criteria are 0–4 with written
  anchors and evidence grades (A independent, B ours, C vendor/secondary, U unknown, never guessed). Before building: a
  Feature Decision Record (gate, criteria moved, criteria at risk, preservation, effort) in the summary to the owner and
  `docs/SCORECARD_LOG.md`; after: the measured result. Baseline (Dec 4, public sources): Tenbright leads on safety, cost,
  offline and languages; its biggest gap is EE1 independent efficacy (DreamBox, Zearn, IXL are Evidence for ESSA "Strong"),
  closed only by the pilot and a study. Re-score quarterly. EE6 procedural flexibility (share of children who solve a
  problem a second valid way, measured on the device) was added on Dec 4, 2026.
- **Math Tricks & Treats pilot (owner approved Dec 4, 2026: "approve as recommended"; assessment and build notes in
  `docs/MATH_TRICKS_ASSESSMENT.md`):** a teaching method inside existing lessons, not a map destination. Grades 1-2 adding and
  taking away, 13 skills (`E.WAYS_PILOT`). Engine: `E.ways(item)` gives 2-3 valid ways from 15 (`E.WAYS`, each with its condition,
  so near doubles only 1 or 2 apart, make a ten only when it passes a ten); `SKILL_WAY` is the lesson's way. Screens
  (`src/app/29a-another-way.js`, `src/styles/19a-another-way.css`): the **"Another way!"** card after a right first answer
  (once a session, only after 3 right on the child's own, never with "Why did that work?"; "Which way uses fewer steps?" is
  evidence, "Which way is easier for you?" is not stored); **Teach Pip** (`E.makeTeach`: tap Pip's steps in order, one card
  is false, then why it works); **Many names** (`E.makeNames`: tap every expression that makes a number; wrong ones from real
  slips; multiplication only once MU03 is lit); **Things I can do** in the child journal (the five "I can" lines, each only with
  evidence; no counts); the grown-ups card "Solving in more than one way (pilot)". Answers kept as answer records of kind
  `ways`/`teach`/`names` (first tries, same six fields), never moving the mastery estimate or lantern rules; notice unchanged.
  Exclusions kept: no Trick of the Day, no typed explanations, no percent or ratios, no meter, no points. Translations
  machine-drafted (71 phrases x 5); Pip's clips recorded (packs `pip-c162`, `pip-c163`). Tests: `test/ways.test.js`,
  `test/ways_test.py`. Next: Number Detective "Which ones make 12?" rounds; Grades 3-5 after the pilot's results.

## Off-screen workbook (owner's specification, Dec 4, 2026; audit, design, QA and how to extend: `docs/WORKBOOK_PLAN.md`)

- Printable worksheets for all 149 skills at three levels (Foundation, Practice, Challenge), built by `E.worksheetPlan(skill,
  level, seed)` from the engine's own questions, answers and steps (deterministic; the footer code `skill-seed` reproduces a
  sheet). Suggested level `E.workbookLevel(st)` from what the child has shown (lit or understood → Challenge, partly →
  Practice, else Foundation). Each sheet: Tenbright name, grade, level, topic, Common Core code, blank Name and Date lines, worked
  example, hint questions (Foundation), on your own, draw it, real-life stories, hands-on (`content.js` `home`), reasoning
  (Fix Pip's mistake, missing step, two ways and many names on the Math Tricks skills), reflection. Pictures print only where
  they carry the facts (`WB_PIC`, `WB_PIC_IF_NEEDED`). Answer key page on request, grown-ups route only.
- Screens `src/app/29b-workbook.js` (views `workbook`, `workbookLib`, card `workbookCardHtml`), print layout
  `src/styles/19b-workbook.css` (US Letter, black on white). PDF = the browser's print dialog (no library, no outside URL).
  Entry: "Paper practice" on the lesson/practice end screen (child mode, "Ask a grown-up to print"), the grown-ups card and
  "All worksheets". Nothing printed about the child; nothing stored (notice unchanged).
- **Privacy notice v1.5 (owner, Dec 4, 2026: "update the privacy notice to v1.5 to allow save for later including the ability
  to print"):** `ch.saved` = [{s, l, seed, at}] (skill, level, sheet code, date; 20 at most; 13-month clean-up; removable on
  the sheet and the grown-ups card); "Save for later" / "Saved for later" only once a parent agrees to v1.5. `noticeAtLeast(v)`
  gates features by the version agreed (Maker Island v1.4+, saved sheets v1.5+), so a v1.4 parent keeps the island.
  **Printing on the claude.ai family link:** the host ignores print, so the button hands the sheet over as one self-contained
  HTML file through the host's `downloads` capability (`wbPrint`, `wbFileHtml`; pictures inline, nothing about the child, opens
  the print window); elsewhere it opens the print window. The family link is published with `capabilities: {downloads: true}`.
  Completion records and parent feedback are not built (another notice update). Teacher classes need accounts (open item 4). Samples: `docs/workbook-samples/` (one per grade). Tests: `test/workbook.test.js`,
  `test/workbook_test.py`.

## Narration standard (owner's narration directive, Dec 2, 2026; full rules in `source/tenbright-mvp/docs/narration-standard.md`)

- **One narration engine:** `speakable()` in `src/speech.js` turns written math into spoken words for the recordings, the clip
  player and the device voice; `speakableL()` in `src/i18n.js` does the same in the five other languages. Never convert math to
  words anywhere else. Rules: money ("4 dollars and 50 cents"), cents, clock times ("4 oh 5", "4 o'clock"), mixed numbers ("2 and
  3 fourths"), ordinals ("twentieths"), counting units ("tens"), a group in parentheses ("the sum of 2 and 9, then times 3"), a
  missing number ("plus what", "the missing number"), a sign on its own ("the less-than sign"), degrees, percent, short units,
  negatives, powers, millions. Commas are pauses between clips (`TBSpeech.PAUSE` in the plan). Tests: `node test/speech.test.js`.
- **Pronunciation lexicon** (`LEXICON` in speech.js): checked IPA for Kokoro (applied by `record.py` through a placeholder) and a
  respelling for device voices: Zuri (ZOO-ree), Priya, rhombuses, nonagon, decagon, hexagonal, pentagonal, "live" as a verb, Vedic,
  Vedas, Bharati, Tirtha, capoeira, berimbau. Every word is audited against CMUdict with `tools/narration/pron_audit.py`
  (verdicts in `narration/pron_reviewed.json`); a new flagged word fails until reviewed.
- **Recordings:** Kokoro speed 0.8, 0.2 s pause at commas, every clip levelled to -20 dBFS speech with a 0.84 peak ceiling (both
  voices). `record.py --jobs 3` records in parallel. Before Dec 2 the median rate was 216 words a minute and Zuri had 3 clipped clips.
- **Listening:** grown-ups choose "Speaking pace for Pip and Zuri" (`S.settings.pace`: standard or slower; slower stretches clips
  with `TBSpeech.stretch`, pitch kept, and lengthens pauses). One voice at a time; every screen has a speaker button to replay.
- Test: `test/qa_narration_test.py` (heard words, levels, clipping, rate cap 205 wpm, pauses, pace, no overlap, replay buttons).
- **Third-party register:** `docs/THIRD_PARTY_REGISTER.md`; nothing third-party enters the build without a verified row
  (BEEP excluded: research only; PhET, Illustrative Mathematics, OER Commons: ideas only).
- Human listening review by speech and math professionals is a release gate and has not been done.

## Readability standard (owner, Dec 2, 2026; full rules in `source/tenbright-mvp/docs/design-system.md`)

- Readability is a core requirement. Tokens in `:root` of `src/styles/01-base.css` plus one final style layer ("Tenbright readability
  standard") apply to every screen; new screens inherit them. Fix root causes in the tokens, never screen by screen.
- All text at least 7:1 contrast (WCAG AAA; large text 4.5:1). `--muted` is `#3C3C43` light / `#D1D1D6` dark (no mid
  grays); text on the night sky is solid (`--text-on-sky`); text is never faded with opacity. Accent blue `--river` is
  `#0052B5` (7.3:1 with white); `--clue` `#7E3A0E`, `--danger` `#96000D`, dark-mode links `#9ACBFF`.
- Nothing visible smaller than 15 px (`--fs-min`); hints 17 px; worded questions 24–34 px (`--fs-question`); word answers
  22 px (`--fs-choice`); questions, answers, speech and feedback bold (700), never negative letter spacing.
- Disabled controls keep readable words and get a dashed outline; a selected answer gets a 3 px border and bolder text.
- Dark mode: line drawings (`svg.mpic`, Shape Lab pictures) sit on a light paper card. Inline styles and SVG labels follow
  the same sizes (protractor outer numbers 18 and inner 16 drawing units, full width on phones).
- The six-place chart shows periods (THOUSANDS, ONES) and, under 560 px, H T O column letters (full names stay for screen
  readers). `test/readability_test.py` enforces contrast, size, clipping, tokens, question sizes and cursive placement.
- Conflicts resolved Dec 2, 2026: the journal record is **"Things I made"** (only the path is "Tenbright Journey"); Zuri's
  Shape Race keeps one name everywhere (in the Shape Lab it is described as a geometry challenge); badges are named for what
  the child did: "Why explainer" (was "Why wizard", a talent label against hard rule 5) and "Warm-up finisher" (was
  "Warm-up friend"); the timed-run code is gone.

## Language rules (owner's language review, Nov 28, 2026)

- Clear, simple English for children; educational clarity over sophisticated words. `test/language_test.py` enforces the
  rules below over every sentence Pip and Zuri can say and every lesson, question and main screen.
- **"100", not "hundred", for the amount**: "10 tens make 100", "Break 100 into 10 tens", "Can you make 100…",
  "Round to the closer 100" / "numbers ending in 00". Place-value counts stay ("7 hundreds and 8 tens", "the hundreds digit").
  No "hundreds of…" (it means "many"). `BIG()` in explain.js says "100" / "1,000" for what is broken.
- **Agreement after 1**: generated sentences go through `I.grammarEn` (i18n.js) on English screens (`polishEnglish`), in
  `speak()` and in the speech corpus: "1 group", "1 box is full", "There is 1.", "1 rod of ten makes 10", "3 ones are not
  enough". Add a noun to `SING` when a new counted noun appears.
- "fewer" for counted things ("1 fewer ten"), "multiply" (never "times by"), no semicolons in child text, no "friend"
  for Pip or Zuri (hard rule 6), no old "Kingdom" name. Adventure ideas are short child sentences.
- Changing English text means new translation keys (all 5 languages, machine-drafted, then the review workbook) and new
  clips (`record.py`, both speakers). The review workbook was rebuilt Nov 28, 2026 (5,243 phrases, 301 new).

## Hard rules (do not break)

1. **COPPA / privacy:** no child data leaves the device. No analytics, trackers, ads, external fonts, CDNs or any
   outside URL in the build. The original build failed if any `http(s)://` appeared in the page. Keep that check.
2. Before any child profile exists, the app requires an adult gate (birth year 18+, answer not stored) and recorded parental consent
   (notice version plus method). There must be no path around consent. This was compliance finding F1.
3. Children never type free text. Their input is limited to numbers, choices and taps. Collect no real name, photo, voice recording,
   location or contacts. Voice answers are recognized on-device only.
4. **No LLM-generated math.** Pip may *phrase* things, but every number comes from the engine.
5. Praise strategy, not "smartness". Mistakes are "clues": no red X and no buzzer. Use the same math words every time
   ("regroup", never "borrow").
6. Pip and Zuri never mention a computer, AI or the team, and no page (grown-ups pages included) uses "computer generated" wording (owner, Dec 10, 2026; until then they said they were computer-made helpers). They never say "don't tell your parents", never guilt a child into staying, and never claim to be a friend. `test/language_test.py` checks every spoken sentence and the app source.
7. Make no IQ, "brain training" or outcome claims. Vedic and soroban methods are taught for their math, with an honest history note.
8. Accessibility: child touch targets at least 64 px (88 px for primary actions), text contrast at least 4.5:1 (7:1 for numbers),
   audio-first instructions with captions, and no flashing above 3 times per second.
9. Retention: answer records older than 13 months are deleted on the device. The grown-ups PIN is stored only as a salted hash.
10. Check every change with tests before calling it done. Owner approval is required for phase gates, spend and release.

## Files in this folder

```
CLAUDE.md                 ← this file
START_HERE.md             ← owner's step-by-step setup guide
app/                      ← the latest BUILT app, refreshed from source/tenbright-mvp/dist/ after every source change
  index.html              ← the whole app (5.32 MB on Dec 4, 2026 after Pause, measured in bytes; the five translations are 3.2 MB of it; build.js fails above 6 MiB, 6,291,456 bytes)
  sw.js, manifest.webmanifest, icon-*.png, art/, audio/
source/tenbright-mvp/     ← the full source (v22 plus the Tenbright 2.0 work) (build.js, src/, test/, narration/); dist/ is build output, not committed
docs/                     ← planning and legal documents (Phases 1–3, compliance, accounts plan, art brief, release plan)
docs/DECISIONS_AND_HISTORY.md, docs/LINKS.md
```

### The built app vs. the real source

`app/index.html` is the **built output**. Never edit it by hand; change the source and rebuild.
Up to Nov 25, 2026 it was the copy downloaded from the live artifact, with a small claude.ai hosting header on line 1.
Since then it is the plain build output, without that header.

The **real project** is `source/tenbright-mvp/` (from `tenbright-mvp.zip`, the last file attached in the original chat, v22).
The owner uploaded it without the art and audio; `src/art/*.webp` and `narration/audio/*.mp3` were restored from `app/`.
On Nov 21, 2026 `node build.js` reproduced the live v22 page byte for byte (apart from the claude.ai hosting wrapper),
with identical sw.js, manifest, icons, art and audio. It contains:
- `src/app.html`: the page template (head, Content-Security-Policy, script slots). **Split into parts on Dec 4, 2026** (owner: "Split the
  main source file into smaller modules to make future changes safer"): styles in `src/styles/01-base.css` … `20-readability.css`
  (the readability layer stays last) and app code in `src/app/01-core.js` … `31-input-selftest.js`, one `/*@include …*/` line
  each, in file-name order. The JS parts are pieces of the one app closure, not separate modules: they share its variables,
  so a part may use what an earlier part defined (and helpers that `load()` calls early stay function declarations).
  `src/assemble.js` (`appSource()`) joins them; `build.js`, `test/qa_security_test.py`, `test/qa_nostreaks_test.py`,
  `test/buildlab.test.js`, `narration/build-manifest.js` and `tools/translation-review/extract.js` read the page through it.
  A new part must be listed in the template or the build fails (`test/assemble.test.js`). The split changed no byte of the
  built page (`dist/index.html` and `dist/test.html` sha256 identical before and after). Search the code with
  `grep -rn X src/app src/styles` (or `node src/assemble.js | grep -n X`). Also `src/i18n/*.js` (es, fr, ht, zh, ar), `src/art/`, `narration/audio/map.json`.
- `build.js`: run `node build.js` to produce `dist/index.html` (and `dist/test.html` with test hooks).
- Tests: `node test/engine.test.js` (math engine, millions of generated checks); `node test/explain.test.js` (plain-words lessons); `node test/strategies.test.js` (strategy library); Playwright suites
  `test/e2e.py`, `test/features_test.py`, `test/audio_test.py`, `test/living_test.py`,
  `test/separation_test.py`, `test/discovery_test.py`, `test/adaptive_test.py`, `test/games_test.py`, `test/strategies_test.py`, `test/money_time_test.py`, `test/measure_shape_test.py`, `test/dashboard2_test.py`, `test/adventure_test.py`, `test/data_safety_test.py` (unreadable data, two tabs, failed saves, standards mode and phone viewport), `test/keyboard_test.py` (keyboard-only journey, focus rings), `test/who_test.py` (the "Who is playing?" screen), `test/pictures_test.py` (pictures of what is being learned), `test/zuri_test.py` (Zuri: where she guides, her hello, her voice), `test/race_test.py` (Pip's and Zuri's races), `test/map_test.py` (the Discovery Universe map and its cards), `test/language_test.py` (English wording rules over every spoken sentence, lesson and question), `test/useit_test.py` and `node test/useit.test.js` ("Where will I use this?"), `test/buildlab_test.py` and `node test/buildlab.test.js` (Build Lab), `test/growthlab_test.py` and `node test/growthlab.test.js` (Growth Lab, Prices Then and Now), `test/loanlab_test.py` and `node test/loanlab.test.js` (Loan Lab, Two Shops), `test/island_test.py` and `node test/island.test.js` (Maker Island), `test/journey_test.py` (My Journey), `test/data_graphs_test.py` (data and graphs), `node test/shapes.test.js` (shape engine), `node test/shapelab.test.js` and `test/shapelab_test.py` (shape skills, Shape Lab, Journey path), `test/readability_test.py` (contrast, type sizes, clipping, tokens), the QA suites (Dec 2, 2026) `node test/qa_content.test.js`, `node test/qa_reading.test.js`, `test/qa_scenarios_test.py`, `test/qa_security_test.py`, `test/qa_nostreaks_test.py`, `test/qa_perf_test.py` and `test/qa_visual_test.py` (baseline in `test/visual-baseline/`, `--update` after a reviewed design change), and `test/i18n_test.py` (axe-core accessibility in light and dark, all languages; `LANGS=en,ar` limits the run), `test/pause_test.py` (Pause and the map row, Dec 4, 2026), `test/music_test.py` (background music, Dec 4, 2026), `test/audio_memory_test.py` (voice memory and download budget, Dec 4, 2026), `test/child_limit_test.py` (6 children per device, compact saved answers, Dec 4, 2026).
- `docs/animation-system.md` and `README.md`.

Make changes in `source/tenbright-mvp/src/`, rebuild and run every suite.

**Owner's standing instruction (Nov 25, 2026): refresh `app/` every time the source changes.** Once the suites pass,
copy the build into `app/` in the same commit as the source change:
`index.html`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, and replace `app/art/`, `app/audio/`, `app/sounds/` and `app/i18n/` whole.
**Never copy `dist/test.html`**: it carries the test hooks, and shipping a test hook was compliance finding F11.
Afterwards `diff -rq source/tenbright-mvp/dist app` must report only `test.html`.
Refreshing `app/` in the repository is not a release. Publishing to families (the live link, a website or the app stores)
still needs the owner's approval.

## How to run

- Quick look: open `app/index.html` in a browser. It works offline, without the service worker.
- As a real web app: `cd app && python3 -m http.server 8080`, then open http://localhost:8080
- Source build: `cd source/tenbright-mvp && node build.js && node test/engine.test.js`
- Playwright tests need `pip install playwright` (match the Node Playwright version) and a full Chrome or Chromium at
  `/usr/bin/google-chrome`, which the test scripts use. In Claude Code cloud sessions that path already wraps
  `/opt/pw-browsers/chromium`, so do not run `playwright install`. Use a full Chrome or Chromium:
  Playwright's bundled headless shell crashed on this 1.7 MB page during the Nov 10 handoff check. Full Chrome loaded it
  with 0 errors and 0 outside requests, at desktop and phone width, over http and from file://.

## Open items (blocking public launch)

1. **Operator details** for the privacy notice and terms: legal entity name, mailing address, contact email and phone (compliance F12).
2. **USPTO trademark search** for "Tenbright" in Class 9 and Class 41 (F13).
3. **Licensed privacy attorney sign-off.** Shortlist and scope are in `docs/Tenbright_Commissioning_and_Release_Plan.txt`.
4. **Verifiable parental consent ("email plus") plus a backend,** required before any data syncs off the device
   (`docs/Tenbright_Accounts_Consent_and_Sync_Plan.txt`). The recommendation is managed Postgres with row-level security and an append-only event log.
5. **Rights to the superhero Pip art.** It was cut out of an image the owner supplied; **the owner confirmed on Nov 27, 2026 that
   it is computer-generated (AI)**. Consequences: under US Copyright Office guidance (Copyright and AI, Part 2, Jan 2025) and
   Thaler v. Perlmutter (D.C. Cir., Mar 2025), purely AI-generated images get no copyright, so GMIA cannot stop others copying
   that exact picture (trademark on the name and character, and copyright in human-made changes, are separate). Owner (Nov 27):
   Pip and Zuri were made with Claude (paid plan) or the free ChatGPT. Both tools' consumer terms assign whatever rights they
   hold in outputs to the user, with no free-plan or non-commercial limit (OpenAI Terms of Use; Anthropic Consumer Terms, Oct
   2025), so commercial use is allowed by the tool; the remaining risks are no copyright, other users getting similar
   output, and resemblance to someone else's character. The planned human commission (full copyright to GMIA) closes them. Earlier scene art was AI-generated, then upscaled and restyled. Final art is planned as a human commission
   with no generative AI and full copyright assignment (`docs/Tenbright_Art_Commission_Brief.txt`).
6. **Native-speaker review** of all 5 translations.
7. **Next build step the owner was offered:** App Store prep (store build with preview items hidden, iOS project, store listing).
8. **Gate G3 usability sessions** with 5–8 children aged 7–9 (Phase 3 test plan), planned through Gwinnett County homeschool co-ops.

## Working style the owner expects

He wants work that is business-focused, factual and no-nonsense, with thorough research. Lead with the result. Flag decisions that need him clearly.

**Git workflow (owner's standing instruction, Nov 25, 2026):** do each piece of work on a `claude/...` branch. Once every
test suite passes, merge it into `main` yourself (fast-forward; rebase first if `main` moved), push, and then tell him what
was merged. He does not need to approve each merge. This covers development work only: anything that publishes to
families (the live link, a website, the app stores) still needs his approval.
Current focus (Nov 25, 2026): developing the app. Do not raise launch items or plans unless he asks.

**Tenbright 2.0 program (owner approved Nov 26, 2026):** the owner's master prompt and its Phase 1 audit are in the doc
"Tenbright 2.0: Phase 1 Audit" (https://claude.ai/artifact/Cnw1YufTXrKQPPHx4ULdCx). He accepted every recommendation:
- **Pip's adaptive tutoring runs on the device.** No AI at run time and no child data off the device. Explanation variants
  are written ahead of time (AI may help draft them offline), verified against the engine, reviewed and recorded.
- **Coins only as math objects** (a Money Market world), never a reward currency.
- **Parent intake:** only two optional questions (enjoys math? how confident?), kept under privacy notice v1.3 (v1.4 since Dec 1, 2026 adds Maker Island).
  Any new kind of stored data needs a notice version bump and re-agreement (the parent page shows the update card).
- **Build order:** 2 Discovery Adventure (done Nov 26) · 3 foundation lessons (done Nov 26: all 126 skills, Grades 1–5; the 23 money, time, measuring, shapes and money-math skills got plain words on Nov 26 too) (micro-step rewrite, Grades 1–2 first,
  keep math words with plain explanations, translations in the same pass) · 4 adaptive Pip + independence and mastery
  evidence (done Nov 26) · 5 games (done Nov 26) · 6 strategy library (verify the cited research first; done Nov 26) · 7 geometry, measurement, time, money (done Nov 26) ·
  8 parent dashboard v2 (done Nov 26) · 9 pilot and effectiveness study (needs the owner: families, consent, study design).
- The four wording issues were fixed on Nov 26, 2026 ("Regrouping in adding and taking away", "You looked closely at every clue.
  That is how you learn.", the Lantern Line note without the outcome claim, glowmoth labels removed).

**How lessons explain (Phase 3):** `src/explain.js` turns an engine question into plain words: a "what the numbers mean"
frame, one plain step per engine step (same count and order, ending with the same number sentence, because lesson
pictures, Work it with Pip and the checks key off the step index and the last "= result"), and a check frame.
The engine's short steps stay as they are for the pictures and the "on your paper" view. `test/explain.test.js`
enforces: same result per step as the engine, every number sentence true, sentences of 16 words or fewer, no
"borrow"/"carry"/fillers. Within a step that asks for a result, never say the result in words before its number
sentence (Work it with Pip hides only the number). Add a builder per skill in `explain.js`; a skill without one keeps
the engine's steps. Fix Pip's mistake questions always keep the engine's steps.
The 23 newer skills (MY, TM, MS, GE, FN) read the engine's own steps and picture model (coins, clock hands) with regexes,
so if an engine step's wording changes, its builder returns null and the engine steps show until the builder is updated
(test/explain.test.js then fails, because every Grade 1–5 skill must get plain words for all 2,000 test questions).
MS03 and the rectangle picture say "length" and "width" sides (not "long" and "short": the width can be the longer side).
**How Pip adapts (Phase 4):** all on the device, no AI at run time.
- *Explanation variants* (`explainPick`/`explainShown`/`explainOutcome` in engine.js): steps (Phase 3 plain words),
  pictures (the lesson's step pictures, for questions that have a picture model) and the big idea (the skill's teach lines,
  then this problem's last step). They appear after the second miss and at the top hint. The next first try at that skill
  records whether it helped; after a miss, the next explanation is a different kind. The parent page says what helps most.
- *New question kinds*: the same math in a new story (`makeTransfer`, word-problem wording, the item's own numbers, steps and
  answer) and fill in the missing step (`makeStepFill`, one middle result of the engine's steps as a box). "Why did that work?"
  and choosing what went wrong in Fix Pip's mistake are the reason evidence.
- *Mastery* (`masteryMet(st, id)`) keeps the old gate (10 independent plain answers, 90%, two formats, mastery estimate 0.95)
  and also needs two of story, missing step and reason, or as many as the skill can offer (`canOffer`, `evidenceMissing`).
  Skills already lit stay lit.
**Games (Phase 5):** Build the Bridge (missing part on a bridge number line), Pizza Shop (tap slices: fractions,
equivalent fractions, adding with the same bottom number) and Number Detective (hidden numbers in patterns and number
sentences). Rounds come from `gameRound` in engine.js; a game opens only when its skills are lit (`gameLevel`). A miss
brings a clue, a second miss shows how. No clock and no best time (the optional timed run was removed on Dec 2, 2026 under the no-streaks, no-points rule).
Games never change mastery.
**Races (owner, Nov 27, 2026: "give two races, one to Zuri and one to Pip"):** Pip's Lantern Race and Zuri's Shape Race in
the games list (`E.GAMES.race`/`zrace`, `E.raceRounds`, `RACE_STOPS` = 6). Each round is an engine question from the child's
lit skills: every region but Zuri's for Pip, GE and MS for Zuri. A right answer (or "here is how" after two misses, in the
lesson's plain words) moves the racer one stop on the track (`raceTrack`): Pip lights lanterns, Zuri draws glowing shape
stones; never sent back. Same game rules: no clock, no best time, no effect on mastery. Zuri's race uses her
voice (`guideId()` covers `zrace`).
Touch targets: `--t-child` 64 px and `--t-primary` 88 px (hard rule 8), on every screen size. Raised from 60/76 px in
Phase 5; the owner confirmed on Nov 26, 2026 to keep 64/88 (do not revert).
**Strategy library (Phase 6):** `src/strategies.js` (window.TBStrategies), 18 strategies taught today plus 4 trial
additions (number bonds picture, mental abacus, numbers near 100 / Nikhilam, vertically and crosswise), each with the
owner's 14 parts, an honest origin note and a research note (sources named in words: no outside URL in the build).
Worked examples, practice and the 4-question independent mastery test (3 of 4) are generated, so every number is the
engine's. Parents read it from the grown-ups page (searchable; the body is English for now, pending native-speaker
review of translations). Children see trial methods only when a parent turns on "Offer extra ways to solve" (off by
default); trial results are kept on the device (`ch.trials`) for the pilot, which decides whether each trial stays.
Research checked Nov 26, 2026: mental abacus (Barner et al. 2016 RCT, gains moderated by spatial working memory; 2018
one-year trial, first graders struggled); make ten/decomposition (correlational: Laski and Yu 2013; Vasilyeva, Laski
and Shen 2015); comparing methods (Rittle-Johnson and Star 2007, grades 7 to 8); number lines and representations
(WWC practice guide 2021); bar models (small studies only); Vedic methods (no rigorous study found; 1965 book, not in
the Vedas per Dani and the book's own editor).
**Money and time (Phase 7, first slice):** two new regions, Money Market (MY01 coin values, MY02 count coins, MY03 money
stories, MY04 change from a dollar by counting up) and Clock Tower (TM01 hour and half hour, TM02 to 5 minutes, TM03 to
the minute, TM04 elapsed time). Coins are drawn with their value printed on them and appear only as math objects, never as
a reward or wallet. A clock's spoken description gives where the hands are, never the time. New clues: MY1 counted coins
not value, MY2 change digit by digit, MT1 hands swapped, MT2 next hour, MT3 clock number as minutes, MT4 time as hundreds.
In other languages the coin description is built from short translated pieces (`Coins:` plus `{N} dime` and so on).
**Measurement and geometry (Phase 7, second slice):** Measuring Workshop (MS01 measure with a ruler, including objects that
do not start at 0; MS02 compare lengths; MS03 perimeter and a missing side; MS04 area by rows of squares and by length ×
width) and Shape Garden (GE01 name shapes by their sides; GE02 angles that make a right or straight angle; GE03 across and
up on a grid). Clues: MM1 read the end of the ruler, MM2 only two sides, MM3 area and perimeter mixed, MG1 right angle as
100, MG2 up before across. The grid's spoken description says where the star is (owner's decision, Nov 26, 2026), so a
child using a screen reader can answer the grid questions. Common Core codes with a one-letter
domain (2.G.A.1) are a `{C}` slot in translation.
**Parent dashboard v2 (Phase 8):** "Over the last 8 weeks" shows minutes of practice, the share of answers given on their
own (hint level 0 or 1, plain questions) and lanterns lit, one column per week, plus the last 2 weeks against the 2
before (only when both have 5 or more answers). Everything is computed from data already on the device (sessions,
answers, `masteredAt`); no new kind of data is stored, so the privacy notice stays v1.3. "What {child} is working on,
and why" lists up to 3 skills in progress with a plain line per region (`REGION_WHY`, no outcome claims), what each
builds on (its prerequisites) and what it opens next (skills that list it as a prerequisite).
**Money & Wealth Adventures (owner accepted all 7 recommendations, Nov 26, 2026):** plan in the doc "Money & Wealth
Adventures: Integration Plan" (https://claude.ai/artifact/PHhg5uFNNrJQwKjNVfFRFA). Decisions: Grades 1–5 only (no teen or
adult content); no AI at run time (Pip's on-device rules tell a math gap from a money-idea gap); pretend money exists only
inside one adventure, fresh each time, never earned, kept or spent; animations drawn by code and narrated by Pip, scripts
for a later human studio, no generated video; no options trading or life insurance for children; growth taught with
tenths (no percent or exponents); spending choices are not kept (keeping them needs notice v1.4). Investing stories and
invitations get parent switches. Every adventure step is an engine question; a first answer counts as story evidence
(`kind: 'transfer'`) for its skill; adventures never light a lantern by themselves.
Step 1 (done Nov 26): skills FN01 price × quantity, FN02 revenue/cost/profit, FN04 saving plan, FN05 share of a company,
FN07 growth year by year (Money Market region); clues MW1 revenue as profit, MW2 forgot a cost, MW3 added the costs,
MW4 growth added once, MW5 whole instead of part (MW, not MF: MF1-MF12 are fraction clues; a repeated code silently
replaced four fraction clues until Nov 26, and test/engine.test.js now fails on any clue code defined twice); `E.ADVENTURES`/`adventure(id, r)`/`adventureOpen`; the runner is the
games shell with `game: 'adventure'` (story strip, idea-check choices, "What math did you use?" end screen), reached by a
"Money adventures" map button shown only when an adventure is open; results in `ch.adventures` (at, first, steps, idea).
Step 2 (done Nov 26): ten adventures in `ADV_BUILD` (piggy, shelf, kite, jar, change, twenty, stall, lemonade, company,
growth; each names its math skills, a money idea, a real-life line and a home activity); company and growth are investing
stories (`investing: true`), open only when the parent turns on "Investing stories". Story strip = `[label, value]` pairs.
Explainers (`adventureExplainer`: lemonade, growth, company; 5 frames of a picture and one Pip line, numbers from the
engine, bars grow unless animation is Still) play before the first try, skippable, and on demand after. The invitation
after mastery appears once on the practice end screen when the session's skill was just lit and powers an open
adventure (`session.wasLit`), with Later. Parent card "Math in real life" with switches `S.settings.adventures` (on),
`investing` (off), `invites` (on). Badge "Market maker" (3 adventures) gives Pip a sun cap. Step 3 (done Nov 26, at the owner's request before the pilot): skills FN03 dollars and cents (decimal answers; the
adventure keypad gets a decimal key and answers are compared with `E.check`, so 0.30 = 0.3), FN06 unit price, FN08 read
a price line (picture `priceline`); clues MW6 price not the change, MW7 price not the week; ten more adventures
(pricetest, rainy, shopping, cents, better, split, dividend, bulk, early, updown; dividend, early and updown are
investing stories). All 20 adventures of the plan are built (22 with Prices Then and Now, Nov 28, and Two Shops, Dec 1). Story names must come from `NAMES` in i18n.js so they
translate (a name outside it stays English).
**Real-World Math & Build Lab (owner's master prompt, Nov 28, 2026):** plan in the doc "Real-World Math & Build Lab: Audit and
Integration Plan" (https://claude.ai/artifact/X1gbHsyQhzfw8LmtBzXhQF). **Owner approved all five recommendations (Nov 28,
2026):** 1 growth stays in tenths, with an "out of 100" bridge only after hundredths are mastered (no percent, sales tax or
exponents otherwise); 2 loans and borrowing for Grades 4–5 only, whole dollars, interest in tenths, behind a parent switch
"Borrowing stories" that is off by default; 3 the five level titles (Young Explorer, Young Creator, Young Entrepreneur, Young
Innovator, Future Builder) are earned Builder badges, never a rank on screen; 4 every simulation is self-contained (no money
or choices kept across visits; keeping them would need notice v1.4); 5 investing uses fixed, written scenarios for fictional
companies, no random prices, no leaderboard.
**Build Lab (step 2, done Nov 28):** destination `lab` (Thinking and Discovery, `go: 'buildlab'`), view `buildlab`, projects in
engine.js (`E.PROJECTS`, `E.project(id, r)`, `E.projectOpen`): Bridge Builder (Zuri; needs MS03; boards, a triangle's
perimeter, slanted beams, a Warren truss of 4k − 1 beams, a right angle split by a brace; idea: triangles keep their
shape), Dream House (Zuri; needs MS04; two room areas, total floor, garden fence, carpet cost, budget left; idea: perimeter
for a fence) and Lemonade Company (Pip; needs FN02; revenue, cup costs, day 1 profit after the start cost, cups to break
even, days of saved profit to buy a second stand, profit with 2 stands; idea: reinvesting). Runner = the adventure shell
with `session.project`; `projPic(id, plan, n, fresh)` draws one part per finished step (never removed; the newest fades in
unless Still). Results in `ch.projects[id]` (at, first, steps, idea), like adventures; first answers are story evidence;
projects never light a lantern. Parent card "Math in real life" lists them. Tests: `test/buildlab.test.js` (9,000 projects)
and `test/buildlab_test.py`. **Growth Lab and Prices Then and Now (step 3, done Nov 28):** the Growth Lab (`growlab` view, a card at the top of Money
Adventures, shown only with "Investing stories" on and open once FN07 is lit) is a self-contained experiment: the child taps
what to compare (`compound` grow on growth vs add the same, `early` Maya starts a year before Kai, `each` all at once vs a
fifth each year for 5 years), the start ($100, $500, $1,000), the growth (one or two tenths a year) and the years (1 to 5).
`E.growthSim` computes exact fractions (start × (10 + t)^y / 10^y) shown to the cent with an "exact" flag; the page says
"Amounts are rounded to the nearest cent." when one is. Bars (aria-hidden) plus a table and Pip's summary; the note "Real
banks choose their own rates, and rates can change." `E.growthQuiz(mode, start, t)` asks whole-dollar questions on the
child's own settings plus one idea check (runner: adventure shell with `session.lab`, results not kept beyond sessions and
story evidence). Nothing the child picks is stored (decision 4). The Lemonade Company end screen links to it. New money
adventure `prices` (Prices Then and Now, needs FN03): loaves at $2 to $5, prices up one tenth a year (exact cents), change
after 9 loaves, then "$100 today or in 5 years?" (Today). Tests: `test/growthlab.test.js` (every amount against BigInt
fractions) and `test/growthlab_test.py`.
**Loan Lab and Two Shops (step 4, done Dec 1, 2026):** the Loan Lab (`loanlab` view, a card at the top of Money Adventures)
shows only when a grown-up turns on "Loan stories" (`S.settings.loans`, checkbox `#loan-on`, off by default), is for Grades 4
and 5 only (`ch.grade` >= 4; a younger child sees "For Grades 4 and 5.") and opens once FN07 is lit. The child taps the loan
($100, $500, $1,000), the interest (one or two tenths of what is still owed, once a year), the payment each year (a quarter,
two fifths or half of the loan, `E.LOAN_PAYS`) and an extra payment in year 1 (a tenth of the loan). `E.loanSim` works in
cents: interest = owed × t / 10 rounded half up (flagged, "Interest is rounded to the nearest cent."), the payment pays the
interest first, the rest pays the loan down. Stacked bars (interest red, paid down blue, aria-hidden), the year-by-year
table (the "Owed at the start" column hides under 600 px), the summary and "Compare the payments" (every payment: years,
interest in all, paid back in all; "A smaller payment takes more years and costs more interest."). Plan doc figures:
$1,000 at one tenth costs $1,207.70 over 4 years paying $400, $1,342.66 over 6 paying $250. `E.loanQuiz` asks whole-dollar
questions on the child's own settings plus the idea "Is a smaller payment each year cheaper in all?" (No). **Child text says
"loan" and "pay back", never "borrow"** (hard rule 5 and test/language_test.py keep that word out of child text); nothing the
child picks is kept. New investing adventure `twoshops` (Two Shops, needs FN05, behind "Investing stories"): a fixed written
scenario, a rainy year then a sunny year, umbrella and sunscreen shares; owning both pays the same in all as one shop but the
same each year; the idea check says it "does not promise more money" (decision 5). Shared lab plumbing: `session.lab`
(`growlab` or `loanlab`), `LAB_NAME`, `LAB_DONE`. Tests: `test/loanlab.test.js` and `test/loanlab_test.py`.
**Tenbright Maker Island (owner, Dec 1, 2026: "create something from scratch... way more superior" than the Minecraft idea;
he chose: inside Tenbright, builds saved on the device, the name "Maker Island"):** destination `island` (Thinking and
Discovery, `act: 'islandOpen'`), view `island`. A 10 × 10 island of 64 px tiles (the grid scrolls inside its frame on phones)
built with taps or the keyboard (arrows move, Enter builds, Delete erases); 11 materials drawn in code (`TILE_ART`), wood,
stone and glass stack to 5, the eraser takes one block. Crop opens with MU02, Fence with MS03 (open), Glass with F301 and
Lantern with PV03 (lit), never with coins (`E.matOpen`). **The island checks what is built:** 7 challenges in engine.js
(`E.ISLAND_QUESTS`, `E.islandQuest`, `E.islandCheck`, `E.islandFollow`): Lookout Tower (C101), Two-Wood Wall (C102), Crop Field
(MU02, rows × plants, either way round), Town Hall Floor (MS04, any rectangle of 12 to 24 tiles; each new shape is kept in
`ways` and "Can you find another?"), Fenced Garden (MS03, a fence tile next to every side: fence tiles = perimeter), Mirror
Garden (MU01, flowers mirrored across a gold line) and Pattern Path (MU06). A near miss gets a kind clue; a match brings one
question computed from the child's own build (first answer = story evidence), then "Where will I use this?". Maker badges
(owner's decision 3, earned, never a rank; renamed Dec 10, 2026: Young Business Builder, Young Inventor): Young Explorer, Young Creator, Young Entrepreneur (the Lemonade Company), Young
Innovator (2 rectangles for one floor), Future Builder (all 7). **Privacy notice v1.4 (Dec 1, 2026):** `ch.island` = { g (200
characters), done, ways, quest } is kept on this device only once a parent agrees to v1.4; before that the island works in
memory only and says "Your island is not saved yet."; the update card names Maker Island. Tests: `test/island.test.js`
(15,000+ builds and near misses) and `test/island_test.py`.
**Course after the Global Educational Architecture report (Dec 1, 2026).** The owner asked for expert agents to decide
the next step and gave permission to proceed. Three reviews (curriculum, learning science, architecture and privacy) agreed:
1 do **not** make the "Tenbright Journey" the product's organizing measure yet; 2 build a quiet **My Journey** record from
data already kept; 3 add **data and graphs**, the largest Common Core gap (no 1.MD.C, 2.MD.D, 3.MD.B, 4.MD.B or 5.MD.B before).
- **Retention fix:** Build Lab results (`ch.projects`) were not pruned at 13 months (hard rule 9); the load-time clean-up now
  includes them.
- **Things I made** (was "My Journey" until Dec 2, 2026; `journeyHtml`, top of the child journal): "Things I built" (Build Lab projects, Maker Island challenges) and
  "Stories I solved" (money adventures), newest first, each with Listen and "Build it again" / "Play it again" / "Go to the
  island". No counts, scores, percentages, dates or empty slots; nothing new is stored (opening it leaves saved data
  byte-identical), so the notice stays v1.4. The parent card says lab experiments are not saved. Test: `test/journey_test.py`.
- **Data and graphs** (`SKILLS_DA`, appended last; Zuri guides them in the Measurement Workshop, `isZuriSkill`/`zuriSkill` match
  `DA`): DA01 Count with a tally chart (1.MD.C.4), DA02 Picture and bar graphs (2.MD.D.10), DA03 Graphs with a scale (3.MD.B.3,
  keys of 2, 5 or 10, half pictures). Categories are story things with object art and a `{T}` translation slot (`DATA_THINGS`).
  Pictures `tally`, `bargraph`, `picto` (descriptions built from translated pieces, like the coins). Clues DG1 read the wrong
  group, DG2 counted pictures not the key, DG3 left out a group (not `MD`: MD1–MD7 are decimal clues). **Rules kept:** no
  existing skill lists a DA skill as a prerequisite (so `migrateLearner` cannot mark one placed), and the Discovery Adventure
  does not ask them (placement results unchanged); `test/engine.test.js` checks both and that an older saved child keeps every
  status. Grade totals on the parent page rise by one each for Grades 1–3 (16, 39, 31). Test: `test/data_graphs_test.py`.
- Chinese translations drop a thing's measure word when it does not follow a number (`fill` in i18n.js: "比較貝殼和橡實").
- **Second slice (done Dec 1, owner: "proceed"):** MS06 Convert to smaller units (4.MD.A.1; ft/in, yd/ft, m/cm, kg/g, h/min,
  min/s from `UNIT_PAIRS`, asked directly or from a table, picture `convtable`; clues MM4 added the units, MM5 used 100 for every
  unit, MT4 for time) and DA04 Line plots (2.MD.D.9; X marks over whole lengths of leaves or shells, picture `lineplot`; how many
  at one length, longest minus shortest, how many longer than, how many in all; clue DG6 gave the length, not the count).
  Both are new leaves in the Measurement Workshop with Zuri. Grade totals now 16, 40, 31, 25, 19 (131 skills).
- **Third slice (done Dec 1, owner: "proceed with the next step"):** line plots with fractions, answered as top numbers like
  the fraction skills ("?/4"): DA05 Line plots with halves and quarters (3.MD.B.4; how many at 2 3/4, longer than a whole, in
  all), DA06 Add and subtract on a line plot (4.MD.B.4; longest minus shortest in quarters, clue MF4; same lengths end to end),
  DA07 Share equally from a line plot (5.MD.B.2; jars of water in quarter liters, total then divide; new clue DG7 the total,
  not each share). The `lineplot` picture takes `q: 4` for quarter marks (`quarterName` in engine.js). Totals 16, 40, 32, 26,
  20 (134 skills).
- **Fourth slice (done Dec 1; owner: "continue with the development without asking me until 7:30 AM"):** GE04 Equal shares
  (2.G.A.3; equal or not, name halves, thirds, fourths, how many make a whole; picture `shares`, unequal cuts clearly unequal),
  MS07 Liquid volume and mass (3.MD.A.2; read a jug marked in liters, pour more, equal groups, total and difference in grams
  or kilograms; picture `jug`), GE07 Kinds of angles and lines (4.G.A.1; acute, right or obtuse; parallel, perpendicular or
  neither; how many more degrees make a right angle; pictures `angle1`, `lines`). GE skills sit in Geometry Galaxy (`shapes`).
  MS05 (volume with unit cubes) is left out: F515 "Volume of a box" already covers 5.MD.C. Totals 16, 41, 33, 27, 20 (137).
- **Fifth slice (done Dec 1, overnight):** GE05 Kinds of quadrilaterals (3.G.A.1; best name among square, rectangle, rhombus,
  trapezoid from a picture with right-angle marks and equal-side ticks; "Is every square a rectangle?"; right angles and pairs
  of parallel sides; picture `quad`) and GE08 Lines of symmetry (4.G.A.3; how many for a square 4, rectangle 2, equal-sided
  triangle 3, pentagon 5, hexagon 6, slanted parallelogram 0; is the dashed line a line of symmetry; picture `sym`). Geometry
  Galaxy now has a Grade 3 skill (e2e's "regions with no Grade 3 skill" count is now 2, its minimum). Totals 16, 41, 34, 28, 20.
- **Garden Plot (done Dec 1, overnight; Real-World plan step 5):** a fourth Build Lab project (Zuri; needs MS04 and MU02): bed
  area, fence, split into 2 to 4 equal parts, tomato rows × plants, tomatoes from all plants, liters of water for the rows;
  idea: equal rows are quick to count. `projPic` draws bed, fence, parts, plants, tomatoes and water drops. Pip's Path and the
  Builder badges of step 5: the five level titles are already the Maker badges.
- **Pip's Path (done Dec 1; Real-World plan step 5, "coding"):** a card in the Build Lab, open once GE03 is open (`pathOpenOk`),
  view `pathlab`. A 7 × 7 across-and-up grid; the child taps arrow blocks (each moves Pip 1 square; tapping the same arrow again
  makes it 2 or 3), taps a block to remove it, and runs the program; Pip walks the path (instantly under Still). Three kinds of
  puzzle in turn (`E.PATH_KINDS`, `E.pathPuzzle`): straight to the lantern (4 blocks), around the rocks (5 blocks), and a
  staircase that needs the repeat (2 blocks, × 2 or × 3). `E.pathRun` stops Pip before a rock or the edge; `E.pathCheck` gives a
  kind clue ("Pip stopped at 3 across and 1 up. The lantern is at …") or one question about the child's own path (steps in all,
  GE03; or blocks × repeats, MU06), whose first answer is story evidence. Nothing else is kept (decision 4). Tests:
  `test/path.test.js` (12,000 puzzles: each solvable within its limit, rocks block the straight route, repeat puzzles need the
  repeat) and `test/path_test.py`.
- **Page size budget:** `build.js` fails if the release page passes 6 MiB (it is 5.32 MB in bytes on Dec 4, 2026; the build printed characters, about 0.35 MB less, until then).
- **GE06 Shape families (done Dec 1; 5.G.B.3):** only the inclusive families every Common Core source agrees on (square,
  rectangle, rhombus, parallelogram, quadrilateral); trapezoids were added on Dec 24, 2026 with the owner's definition. "Is every
  rhombus a square?" (No), the most exact name from a described shape, and how many of four names fit every square (4),
  rectangle or rhombus (3), parallelogram (2). Picture `quad` gains `para`. Wording flagged for the specialist review.
- **Grade 1 measuring (done Dec 1):** MS09 Order by length (1.MD.A.1; which ribbon is longest or shortest from a picture of
  ribbons in squares lined up at one end, by reasoning "red is longer than blue, blue is longer than green", and how many
  squares longer; picture `ribbons`) and MS08 Measure with paper clips (1.MD.A.2; clips end to end under a pencil, crayon or
  ribbon whose end meets the last clip, and how many clips longer; picture `clips`). Grade 1 now has 18 skills (141 in all).
- **GE09 Measure angles with a protractor (done Dec 1; 4.MD.C.5–6):** a large protractor (`protractor` picture, 460 px wide,
  marks every 5 degrees, an outer row with 0 on the right and an inner row with 0 on the left, numbers drawn over the sides
  with a light outline). One side on 0 (read the angle), or both sides off 0 (end − start), and degrees in a quarter, half or
  full turn. Clues MG3 read the other row, MG4 gave the end number. The description says where each side points on the outer
  row, as the ruler's does. 143 skills.
- **MS10 Convert units both ways (done Dec 1; 5.MD.A.1):** to a bigger unit by dividing (60 inches is 5 feet; clue MM6
  multiplied to a bigger unit), mixed units (4 kilograms and 500 grams in grams), and two steps (a 3 m rope cut into 25 cm
  pieces: 3 × 100 = 300, 300 ÷ 25 = 12). Uses `UNIT_PAIRS`. 144 skills.
- **Shape Families completion (Dec 1, 2026; owner's master directive).** `src/shapes.js` (window.TBShapes, also `require`d by
  engine.js) is the one shape catalog and drawer: 2D (circle, oval, half circle, triangles, square, rectangle, rhombus,
  parallelogram, trapezoid, kite, pentagon to decagon, irregular 3- to 10-gons) and 3D (cube, rectangular prism, triangular
  prism, square and triangular pyramid, hexagonal prism, pentagonal pyramid, octahedron, sphere, hemisphere, cylinder,
  cone); marks (equal-side ticks, right angles, parallel arrows, symmetry lines) are computed from the geometry, solids
  are projected with dashed back edges (`svg3d`, `visible3d`), plus everyday objects, pattern-block compositions,
  tessellations and flips/turns/slides. `build.js` puts it in the page at `/*SHAPES*/`. Tests: `test/shapes.test.js`.
  **Asset library:** `node tools/art/shapes-export.js` writes 245 original SVG files to `art-source/shapes/` (manifest,
  LICENSE.txt, gallery index.html), all generated by code: no third-party or AI art.
  New skills (leaves, Zuri guides): GE10 Flat shapes all around (1.G.A.1, defining vs non-defining attributes), GE11 Solid
  shapes (1.G.A.2), GE14 Make shapes from shapes (1.G.A.2), GE12 Faces, edges and corners (2.G.A.1), GE13 Shapes with up to
  10 sides (3.G.A.1; heptagon to decagon go past Common Core, flagged for the specialist). Pictures `flat`, `solid`,
  `thing`, `compose`. Clues SH1 counted only what shows, SH2 edges and corners mixed up, SH3 counted only the pieces shown.
  Totals 21, 42, 35, 29, 22 (149 skills, 148 core).
  **Shape Lab** (destination `shapelab`, Mathematics, `act: 'shapeLab'`; views `shapelab` and `shapeact`; engine
  `E.SHAPE_ACTS`, `E.slRounds`): Shape Detective, Shape Sorting (tap a shape, then a box), Shape Match, Missing Shape,
  Real-World Geometry, Shape Builder (fill an outline with one kind of pattern-block piece; misfits get a clue) and Shape
  Explorer (turn 12 solids, show faces, edges or corners), plus Zuri's Shape Race as the Geometry Challenge. Every answer
  comes from the catalog; activities never change mastery; a finished one is kept as a play in `ch.games['sl-…']`
  (already covered by the notice and the 13-month clean-up). Tests: `test/shapelab.test.js`, `test/shapelab_test.py`.
  **Tenbright Journey path** (view `journeypath`, button on the map): every skill as a stone by grade and place, the next
  stop from `E.nextActivity`, Shape Lab as a stone; built from saved data only (opening it changes nothing stored), no
  counts or scores. The map stays the home screen (owner, Dec 2, 2026): the path complements it.
- **Map header** (owner, Dec 25, 2026): only the cursive title, centered on the page (the star hangs beside it, above it on phones). Its small print copy and "Tap a place to see what you will learn." are removed (the tiles, headings and cards keep their print twins).
- **Map refresh (owner, Dec 2, 2026).** The map stays the home screen; the Journey path complements it. **Cursive** only
  for the map's place names (tile `h3`, discovery card title), the three category headings and the "Tenbright Discovery
  Universe" title (class `.cursive`, font "Tenbright Script" = Playwrite US Modern 400, OFL 1.1, embedded by build.js from
  `src/fonts/playwrite-us-modern-latin-400-normal.woff2`; chosen over Playwrite US Trad and decorative scripts because its
  capitals stay recognizable to children who cannot read cursive yet). Every cursive label has a small **print twin**
  (`.twin`, aria-hidden). Instructions, descriptions, lessons and navigation stay in print. In Chinese and Arabic the
  cursive and twins are off. **Colors:** every place has a deep base for white text (`--tc`) and a bright accent
  (`--ta`, top edge and picture ring); Shape Lab, Maker Island and Build Lab were white with white text before. One
  calm meter per place (`.dest-meter`) replaced the row of small lanterns; the card still lists every skill. Phones show
  the grade chips as a 3 × 2 grid. **No streaks, no points (owner, Dec 2, 2026: a fundamental rule):** no streaks,
  points, XP, leaderboards, attendance rewards, loss for breaks or speed scoring. The games' optional timed run ("Race the
  clock", best time) was removed for this reason; old saved best times are left untouched and never shown.
  `test/map_test.py` checks the cursive, twins, colors and that none of these words appear on the map.
- **Still waiting (curriculum review):** drawing shapes and estimation. The data spot check in the
  Discovery Adventure is done (Dec 1, owner's consent; see the Discovery Adventure notes above).
- Owner decisions still open: a paid subject specialist (spend). Decided Dec 2, 2026: the map stays the home screen and the
  Tenbright Journey path complements it (it does not become the organizing measure or the home screen).

Step 1 (done Nov 28): **"Where will I use this?"** The last question of every lesson session (`learn` mode: the question at
`cap - 1`, or the next one if time runs out after 2 or more) is `E.useIt(skill)`: the skill set in real life under a card
(`.useit`) with the skill's line `E.USE_REAL[id]` (126 lines, 16 words or fewer, no outcome claims), which Pip or Zuri says
from recorded clips. The question is the engine's own: a real-life sentence before the unchanged question (`USE_SET`,
`it.setting`, only numbers already in the question, or 10 and 100), else the same math in a new story (`makeTransfer`), else
a skill whose question is already a story. Once per lesson session, never in practice, review or checks. Tests:
`test/useit.test.js` (50,400 questions) and `test/useit_test.py`.

Do not claim legal sign-off, hiring or payments. Those are his.
