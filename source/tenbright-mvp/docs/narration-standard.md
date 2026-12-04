# Tenbright narration standard

Adopted Dec 2, 2026 after the narration audit. Every spoken word in Tenbright follows this document. It is enforced by
`test/speech.test.js` (every rule), `test/qa_narration_test.py` (what a child actually hears, the recordings, playback,
replay) and `tools/narration/pron_audit.py` (pronunciation of every word against CMUdict, run when wording changes).
Automated checks do not replace human listening: see "Human review" at the end.

## 1. One narration engine

All speech passes through one function, `speakable()` in `src/speech.js`, used by:
- the recordings (`narration/record.py` records exactly the words the app will play),
- the app's clip player (`speak()` → `TBSpeech.plan()` → `playPlan()` in `src/app/14-voice.js`),
- the device voice fallback (`deviceSpeak()`), which also applies the lexicon respellings (`TBSpeech.deviceText`).

No lesson, game or screen converts math to words on its own. A new symbol or notation gets a rule in `speakable()` and a
line in `test/speech.test.js`, never a local workaround.

## 2. Voices and roles

| Narrator | Role | Voice (Kokoro-82M, Apache-2.0) | Pace | Notes |
| --- | --- | --- | --- | --- |
| Pip | Guide everywhere except Zuri's places; Fix Pip's mistake | `am_eric`, American English | speed 0.8, 0.2 s at commas, 0.3 s between sentences | Owner's choice of voice (Nov 27, 2026) |
| Zuri | Guide for geometry, measurement and data (GE, MS, DA), Shape Lab, her race and projects | `af_heart`, American English | same | Same pace and loudness as Pip |
| Device voice | Only when a line has no recording, or in Spanish, French, Haitian Creole, Chinese and Arabic | Best local voice of the device (male for Pip, non-male for Zuri) | rate 0.9 (× 0.85 at Slower) | Not controllable in quality; lexicon respellings applied in English |

No other voices. Both narrators say they are computer-made helpers and never claim to be a friend (hard rule 6). Delivery:
warm, patient, plain; no filler words ("um", "well"); mistakes are clues; praise names the strategy, never "smart"; no points,
streaks or speed talk.

## 3. Pace

- Measured before the audit: median 216 words a minute (Pip, recorded clips of 6+ words), 208 (Zuri); single lines up to
  about 300. Recorded English conversation runs at about 152 to 170 words a minute (University of Pennsylvania
  telephone study); audiobook narrators commonly aim for 150 to 160 (a practitioner convention, not a research finding).
- Research is mixed: slower speech helped some children's comprehension (higher working memory) and showed no effect in
  other studies. So Tenbright slows the default moderately and offers a slower option rather than forcing a very slow pace.
- Standard pace: recordings at Kokoro speed 0.8 (was 0.95), 0.2 s pause at commas, colons and semicolons, 0.5 s between
  sentences and 0.22 s at a comma between clips in the app. The test caps the median at 205 words a minute.
- Measured after re-recording (Dec 2, 2026): median 176 words a minute (Pip, 9,204 clips) and 170 (Zuri, 3,304 clips);
  speech level -20.4 and -20.5 dBFS; no clip over 0.9 peak. A line lasts 1.32 times as long at Slower as at Standard.
- Slower pace (grown-ups page, "Speaking pace for Pip and Zuri"): every clip is stretched to 1/0.85 of its length with the
  pitch kept (WSOLA, `TBSpeech.stretch`), and pauses grow (0.38 s at commas, 0.85 s between sentences). Measured on
  recordings: length × 1.17, pitch within 2%, average spectrum correlation at least 0.98; consonants lose a little of their
  high-frequency energy (to be judged by ear).
- Replay: every question, lesson step, clue and activity has a speaker button that repeats the words (checked by
  `qa_narration_test.py`). Words are always on screen too; audio is never the only way to get information.

## 4. Spoken math rules

Numbers stay as digits inside the engine, so the recorded number clips are reused; the rules only add words around them.

| Written | Spoken | Rule |
| --- | --- | --- |
| 38 + 27 = ? | 38 plus 27 equals what? | operators; a "?" answer is "what" |
| 9 − 4, 6 × 7, 42 ÷ 6 | minus, times, divided by | "times" for ×; "multiply" in instructions |
| 17 R 2 | 17 remainder 2 | |
| 3/4, 1/2, ?/4 | 3 fourths, 1 half, how many fourths | fractions as fraction words ("fourths", not "quarters", except where the lesson says quarters) |
| 2 3/4 | 2 and 3 fourths | mixed numbers use "and" |
| 20ths, 3rd | twentieths, third | ordinals |
| count by 10s, 6s | count by tens, sixes | counting units |
| 0.2s | groups of 0.2 | decimal counting units |
| 3.05, 0.120 | three point zero five | decimals digit by digit after "point"; place-value words come from the lesson text itself |
| $4.50, $1, $0.75 | 4 dollars and 50 cents, 1 dollar, 75 cents | money is never read as a decimal |
| 25¢ | 25 cents | |
| 4:00, 4:05, 1:40 | 4 o'clock, 4 oh 5, 1 40 | clock times |
| (2 + 9) × 3 | the sum of 2 and 9, then times 3 | groups as in 5.OA.A.2: sum, product, "the result of" for − and ÷; a pause after the group |
| 4 × (2 + 3) | 4 times the sum of 2 and 3 | |
| 8 + 5 = 9 + ? | 8 plus 5 equals 9 plus what | a missing number is always spoken |
| so ? = 5 | so the missing number equals 5 | |
| 110, 115, 120, ? | 110, 115, 120, what comes next? | sequences |
| 7 > 3, 0.4 < 0.5 | is greater than, is less than | |
| The answer is < | the less-than sign | a sign on its own |
| ≤ ≥ ≠ ≈ | is less than or equal to, … is about | |
| 90° | 90 degrees (1 degree) | |
| 25% | 25 percent | (not used in Grades 1–5 today; kept for safety) |
| 12 cm, 1 ft, 3 kg | 12 centimeters, 1 foot, 3 kilograms | short units, singular after 1 |
| -3 | negative 3 | subtraction always has spaces and stays "minus" |
| 10³, 10^4, √16 | 10 cubed, 10 to the fourth power, the square root of 16 | |
| 1,000,000 | one million | numbers up to 999,999,999 have clips |
| (3, 4) on a grid | written as "3 across and 4 up" by the app | coordinates are written in words, so they are spoken as written |

Commas, colons and semicolons are pauses: between recorded clips the player waits 0.22 s, so "110, 115, 120" is never run
together. A group in parentheses is followed by a pause and "then".

## 5. Pronunciation dictionary

Words the voice model gets wrong are fixed in `LEXICON` in `src/speech.js`. Each entry has the checked phonemes (IPA, given to
Kokoro when recording), a respelling for device voices, and the reason. Found by comparing the model's pronunciation of all
1,770 words Tenbright says with CMUdict, then reviewed.

| Word | Spoken | Problem found |
| --- | --- | --- |
| Zuri | ZOO-ree /ˈzuːɹi/ | model said "zyoo-ree" (her own name) |
| Priya | PREE-yuh | model said "PRIH-yuh" |
| rhombuses | ROM-buh-sez | model said "rom-byoo-sez" |
| nonagon, decagon | NON-uh-gon, DECK-uh-gon | stress on the wrong syllable |
| hexagonal, pentagonal | hex-AG-uh-nul, pen-TAG-uh-nul | stress on the wrong syllable |
| live (verb: "numbers live on the number line") | liv | model used "live" as in "a live show" |
| Vedic, Vedas | VAY-dik, VAY-duz | history note |
| Bharati, Tirtha | BAH-ruh-tee, TEER-tuh | history note (Bharati Krishna Tirtha) |
| capoeira, berimbau | kap-oo-AY-ruh, beh-rim-BOW | Pip's dance (Brazilian Portuguese) |

Words checked and kept (correct variants or names): see `narration/pron_reviewed.json` (105 words with a verdict, for
example "multiply" with either stress, "lemonade", every story name). Heteronyms checked in context: "close/closer" (near),
"estimate" (noun in every sentence), "minute" (time), "read", "row(s)", "use(s)", "project", "present", "compound" are
correct; "live" (verb) was the only error.

Consistency rules (also in the language rules of CLAUDE.md): "regroup" (never "borrow" or "carry"), "multiply" (never
"times by"), "fewer" for counted things, "100" for the amount, "fourths" for fractions, "the same as" for the equals sign
in explanations.

## 6. Recording and audio quality

- Engine: Kokoro-82M via kokoro-onnx on the build machine; phonemes by eSpeak NG (GPL-3.0, build machine only, not shipped).
- Every clip is levelled: speech at -20 dBFS (median over the frames that hold speech), peak at most 0.84 (about -1.5 dBFS),
  so no clip clips and Pip and Zuri play at the same loudness. MP3 32 kbit/s mono 24 kHz. Since Dec 4, 2026 (TB-QA-020/021) every clip is its own standalone MP3 (0.1 s of silence before the
  speech, 0.12 s after) and clips are packed back to back in files of about 0.6 MB (`pip-c*.mp3`, `zuri-c*.mp3`); the map gives
  each clip [pack, byte offset, byte length, lead, duration]. The app fetches a pack, keeps at most 24 packs, and decodes only the
  clips it is about to say, at most 40 MB of decoded speech, oldest first out. Before, whole 10-minute sprites were decoded (about
  115 MB each) and all of Pip's were preloaded on choosing a child (+4.8 GB of browser memory). Test: `test/audio_memory_test.py`.
- Before the audit Zuri had 3 clips that clipped (peak 1.0) and played 1.6 dB quieter than Pip.
- `qa_narration_test.py` fails on a clip over 0.9 peak, a voice more than 1.5 dB from -20 dBFS, voices more than 1.5 dB
  apart, more than 1% of clips 2 dB off, or a median rate above 205 words a minute. `audio_test.py` and `zuri_test.py`
  fail when more than 0.2% of sentences have no recording or a clip is silent.
- Playback: one line at a time (a new line stops the last one); Web Audio from the app's own files; if a sprite cannot load,
  the device voice reads the line; volumes from the grown-ups page; the Sound check reports what works.

## 7. Changing what Pip or Zuri say

1. Change the English text; add translations (5 languages); rebuild.
2. `node test/speech.test.js` (a new notation needs a rule and a test line).
3. `python3 tools/narration/pron_audit.py` — review any new flagged word (lexicon entry, or a verdict in
   `narration/pron_reviewed.json`).
4. `python3 narration/record.py --jobs 3` and `--speaker zuri --jobs 3` (records only missing clips).
5. `bash tools/qa/run_all.sh`.

## 8. Human review (required, not automated)

Not yet done; owner decision and people needed (standards section 7):
- A listening review by an English speech professional and an elementary math educator of a sample of at least 300 lines
  per voice (all lexicon words, every rule in section 4, the Slower pace), recording each problem in the defect register.
- Supervised listening checks with children (Gate G3 sessions), with parental consent and a safeguarding adult.
- Device checks: phone speaker, laptop speaker, tablet, headphones, at low and normal volume.
- A native-speaker review of the device voices in the five other languages (Tenbright has no recordings in those languages).
