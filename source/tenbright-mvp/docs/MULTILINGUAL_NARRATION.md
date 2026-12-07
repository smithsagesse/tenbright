# Multilingual instructional voice: root cause, architecture, status

Owner's directive: "Universal multilingual instructional voice, teaching guidance and cross-device consistency" (Dec 5, 2026).
Standard: five languages, one teaching standard, every device.

## 1. Root cause (measured, Dec 5, 2026)

| Finding | Evidence |
| --- | --- |
| **The words exist in every language.** | Of 50,854 utterances Pip and Zuri can say, 48 had an untranslated sentence (all singular forms such as "1 lantern" that `speak()` never sends in another language). Narration triggers are identical in all languages: all 92 call sites go through one `speak()`, and no narration is gated to English. |
| **The voice did not exist outside English.** | English is pre-recorded (Kokoro, about 6 hours of clips that ship with the app). Every other language was read by the device's own speech voice, so whether a child was taught depended on the device. |
| Haitian Creole | No iPhone, iPad, Android, Windows or Mac device voice was found for Kreyòl. Tenbright refuses online voices (privacy) and other languages' voices (owner's rule). Result: a Kreyòl child heard **no instruction at all**, on every event. |
| Spanish, French, Chinese, Arabic | Taught only where the device has that language's voice installed. A computer with English voices only (common on Windows) gave **silence on every event**. |

`test/narration_parity_test.py` shows this on the build before the fix:
- **Emulated iPhone:** Kreyòl is silent on all 11 instructional events.
- **Emulated English-only computer:** Spanish, Kreyòl and Arabic are silent on all 11 events.
- **English:** plays its recordings on every event, on both devices.

## 2. Architecture (the same design as English, per language)

- **One narration path.**
  - `speak(text)` translates the line (`T`), turns its math into that language's words (`I.speakableL`), then plays that language's recordings (`speakLang` in `src/app/14-voice.js`).
  - Through the same player as English (`playPlan`), so Pause, Resume, speaking pace, music ducking, one voice at a time and the replay buttons all carry over.
  - A line with no recording is read by the device voice of **the same language**. With neither, the child sees the notice and the words.
  - English is never used for another language.
- **Clips.**
  - `I.sentencesL`, `I.segmentL`, `I.numberChunksL` and `I.planL` in `src/i18n.js`, the same functions in the app and the recorder.
  - A fixed line is one whole clip.
  - A generated line (questions, steps, hints with numbers) is its phrases plus number pieces in words: up to 999 whole, then thousands, millions, Chinese 萬, and decimals.
- **Files.**
  - `narration/audio-<lang>/` holds the packs, plus `<speaker>.json` maps (format 2, as English) and `index.json`.
  - `build.js` copies them to `audio/<lang>/` and gives the page only the small index (`/*AUDIOLANGS*/`).
  - A language's map is fetched when that language is chosen (`loadLangVoices`), so the page stays within its 6 MiB budget.
- **Recorder.** `narration/record_lang.py --lang <l> --jobs 4`:
  - the corpus comes from the app itself (`__tbSpeechCorpus(per, who, raw)`, translated exactly as `speak()` does);
  - the sound standard is the same as English (levelled to -20 dBFS, ceiling, trim);
  - packs are 1.5 MB at 24 kb/s mono;
  - recording resumes from a cache.
- **Pronunciation.**
  - Spanish and French: eSpeak-NG rules inside Kokoro.
  - Chinese: misaki's Mandarin G2P (tones).
  - Haitian Creole: `narration/kreyol.py`. The official spelling (IPN 1979) is phonemic, so each letter group maps to one sound; stress is final; the French voice says the phonemes.
- **Record of what was heard.** `AUDIO.log` holds the last 60 lines (memory only): recordings, device voice (with its language) or none. The tests read it through `__tbNarrLog()`.

## 3. Voices

| Language | Pip | Zuri | Notes |
| --- | --- | --- | --- |
| English | Kokoro am_eric | Kokoro af_heart | unchanged |
| Haitian Creole | Kokoro ff_siwis | same voice | Owner's decisions (Dec 5, 2026): all languages; a male voice for Pip except in Kreyòl, where the female French voice reads for both. No Kreyòl voice model with a commercial licence was found (Meta MMS is CC-BY-NC), so Kreyòl phonemes (`narration/kreyol.py`) are said by the French voice. **Needs a native-speaker listening review.** |
| Spanish | Kokoro em_alex | Kokoro ef_dora | |
| French | Kokoro em_alex (male, reading French) | Kokoro ff_siwis | Kokoro has one French voice (female). For a male Pip (owner's decision), the Spanish male voice reads French phonemes, so it has an accent. **Needs native review**; a native male French voice would need a licensed voice or voice talent. |
| Chinese (Taiwan) | Kokoro zm_yunxi | Kokoro zf_xiaoxiao | Mainland Mandarin voices reading Traditional characters. Polyphone errors are possible (e.g. 地). **Needs native review.** |
| Arabic | not recorded | not recorded | Written Arabic leaves out short vowels. eSpeak produced consonant clusters, and Kokoro has no Arabic voice, so Arabic keeps the device voice (iPhone, Android and Mac have one). A licensed Arabic voice is an owner decision (spend). |

Kokoro-82M and its voices are Apache-2.0. Recordings are made on this machine; nothing is sent anywhere.

## 4. Size and hosting

| Language | Clips | Speech | Size at 24 kb/s |
| --- | --- | --- | --- |
| English (existing, 32 kb/s) | 12,600 | about 500 min | about 136 MB |
| Haitian Creole | about 10,800 | about 400 min (estimate) | about 72 MB |
| Spanish | about 14,600 | about 650 min | about 117 MB |
| French (recorded Dec 6, 2026) | 16,341 | about 580 min | 137 MB |
| Chinese (recorded Dec 6, 2026) | 16,844 | about 960 min | 187 MB |

The claude.ai family link holds at most 256 MB and 511 files per version, and it already uses about 141 MB. Only one more language fits there, so the owner decides which. A website or app-store build has no such limit.

Chinese: written Chinese has no space after 。, so a question such as 比較珠子和葉子。葉子少多少？ reached the player as one sentence, and every pair of data things or ribbon colours needed a recording of its own (coverage 98.66%). The player now plays a joined sentence's recorded parts, and in Chinese the eight data things and red, blue and green are clips of their own, like story names (coverage 99.89% Pip, 99.90% Zuri).

## 5. Inventory of instructional voice events (all through `speak()`)

| Event | Where (module) | Spoken by English automatically |
| --- | --- | --- |
| Welcome and introductions (Pip's hello, Discovery Adventure intro, Zuri's hello) | 30-events, 19-zuri, 29-sessions | yes |
| Lesson introduction and each lesson screen (hook, teach lines, worked steps) | 26-walkthrough, 30-events (frameNext, Play all) | yes |
| Question read aloud | 29-sessions, 28-views (Listen) | on Listen, and when a session starts |
| Work it with Pip / Zuri (guided steps, "your turn") | 17-workit | yes |
| Hints and explanation variants (steps, pictures, big idea) | 30-events (hint), 29-sessions | yes |
| Wrong answer: clue (misconception library) and encouragement | 29-sessions | yes |
| Right answer: praise (strategy, not smartness) | 29-sessions | yes |
| Why did that work? / Fix Pip's mistake / missing step / Another way / Teach Pip / Many names | 29-sessions, 29a-another-way | yes |
| Where will I use this? | 29-sessions | yes |
| Games: Build the Bridge, Pizza Shop, Number Detective, Pip's and Zuri's races | 06-games-adventures, 30-events | yes |
| Money adventures, explainers, Growth Lab, Loan Lab | 06-games-adventures, 07-growthlab-path, 10-loanlab | yes |
| Build Lab projects, Pip's Path, Maker Island challenges | 12-buildlab, 07-growthlab-path, 11-island | yes |
| Shape Lab activities and Shape Race | 08-shapelab | yes |
| Map discovery cards, Journey, journal | 30-events, 09-journey | yes |
| Break screen (Pause) | 15-pause (breakSay) | yes |
| Strategy library trial lessons | 05-strategy-library | yes (strategy text is English-only pending review) |

The directive's examples "mathematical soccer", "slingshot" and "bubble-popping" games **do not exist** in Tenbright. The Minecraft-inspired activity is Maker Island.

## 6. Tests

- `test/narration_parity_test.py`: 11 events × 6 languages × 2 emulated devices, using the parity rules above.
- `test/audio_lang_test.py`: iPhone audio unlock, switching stress test, music.
- Both are in the gate. The standards make them mandatory for any change to languages, narration, lessons, games or music.

## 7. Open (owner decisions and reviews)

1. **Native-speaker listening review** of each recorded language before families rely on it. Kreyòl first: its voice is French reading Kreyòl phonemes.
2. **Family link space:** which languages to carry there (256 MB cap).
3. **Arabic recorded voice:** a licensed Arabic TTS (spend), or human voice talent.
4. **Pip's male voice in French** is a Spanish male voice reading French sounds (owner chose a male Pip, Dec 5, 2026; Kreyòl uses the French female voice by the owner's choice). A native male voice would need a licensed voice or voice talent.
5. **Physical-device testing** (iPhone, iPad, Android, Windows, Mac). Everything here is automated or emulated in Chromium.
