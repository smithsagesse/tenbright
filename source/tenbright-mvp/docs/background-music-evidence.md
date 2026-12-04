# Background music: evidence, design decisions and evaluation plan

Owner's request, Dec 4, 2026 ("Evidence-Informed Adaptive Background Music System"). Owner's rule, same day: **all music is
created by AI and no person can claim to be its author.** This document is the evidence base and the reasons for each design
choice. It makes no claim that music improves learning: every track and setting is a candidate for controlled testing.

## 1. What the research says (checked Dec 4, 2026)

| Source | What it found | What we took from it |
| --- | --- | --- |
| Kämpfe, Sedlmeier & Renkewitz (2011), *Psychology of Music* 39(4), 424–448. Meta-analysis, adults | Overall effect of background music close to zero. Small negative effects on memory and reading; a possible small benefit only for easy or automatic tasks | Music is not a learning aid by default. **Off until someone turns it on.** |
| Vasilev, Kirkby & Angele (2018), *Perspectives on Psychological Science* 13(5), 567–597. Bayesian meta-analysis, reading | Background music slightly impairs reading (about g = −0.19). Music with lyrics distracts much more than instrumental music. Background speech is the worst distractor | **Instrumental only: no words, no voices, no humming.** |
| de la Mora Velasco & Hirumi (2020), *Educational Technology Research and Development* 68(6), 2817–2837. Systematic review | No definitive effect of background music on learning, found by vote counting over 30 studies (2008–2018) | Treat any benefit as unproven. |
| de la Mora Velasco, Chen, Hirumi & Bai (2023), *Psychology of Music*. Meta-analysis | Reported as beneficial unless the material is highly complex (summary from a citing paper; the full text was not available to us) | Keep it quiet and simple. Watch hard tasks in the pilot. |
| Hallam, Price & Katsarou (2002), *Educational Studies* 28(2), 111–122. Children aged 10–12 | Music heard as calming and relaxing went with better arithmetic and memory scores. Music heard as arousing, aggressive or unpleasant disrupted memory. The authors attribute the effects to arousal and mood, not a direct effect on thinking | **Calm, consonant, slow-to-moderate tempo, narrow dynamics. No sudden loud events.** |
| Thompson, Schellenberg & Husain (2001), *Psychological Science* 12(3), 248–251 | The "Mozart effect" disappears once arousal and mood are controlled | **No Mozart or "smart music" claims.** Any effect is about mood and arousal. |
| Pietschnig, Voracek & Formann (2010), *Intelligence* 38, 314–323. Meta-analysis | Little support for a Mozart effect on spatial ability. Larger effects came mainly from the original authors' labs; publication bias suspected | Same as above. |
| Pelham et al. (2011), *Journal of Abnormal Child Psychology* 39(8), 1085–1098. Boys with and without ADHD | Video distracted strongly. With music, some boys did worse and some did better than in silence | **Large individual differences: easy for each family and child to switch off or change.** |
| Moreno & Mayer (2000), *Journal of Educational Psychology* 92, 117–125. Coherence principle | Adding background music and sounds to a narrated lesson lowered retention and transfer | Narration comes first: **the music dips far down whenever Pip or Zuri speaks.** |
| Klatte, Bergström & Lachmann (2013), *Frontiers in Psychology* 4:578. Review | Children are more disrupted by noise than adults. Their speech perception in noise is worse | **Children need speech clearly above the background.** |
| Leibold & Buss (2019), *Frontiers in Psychology* 10:1981; Leibold (2017), *JSLHR* 60(10). Speech in noise | Young school-age children need about 2–10 dB more signal-to-noise ratio than adults, more against speech-like maskers | **Duck the music by about 18 dB under narration, and keep the music's energy out of the speech band.** |
| Garcia-Argibay, Santed & Reales (2019), *Psychological Research* 83, 357–372. Meta-analysis, binaural beats | Effects vary with frequency, exposure and timing. Later work is mixed | **Excluded by the owner's rule.** Every file is mono, so no binaural beats are possible. |

Not used and never claimed: Mozart effects, binaural beats, "special frequencies" (432 Hz, solfeggio), "brain music", or any
promise of better attention, intelligence or scores.

## 2. Design decisions and the evidence behind each

1. **Off by default.**
   - Why: the overall effect is near zero or slightly negative (Kämpfe 2011; Vasilev 2018), and children differ (Pelham 2011).
   - How it is turned on: a grown-up on the grown-ups page, or a child from the Music button on the map.
   - **Owner decision (open):** keep it off by default, or turn it on by default.
2. **Instrumental, calm, consonant, steady.**
   - No words or voices (Vasilev 2018), calm arousal (Hallam 2002).
   - Tempos: Focus 63–66 BPM, Explore 92–96 BPM, Relax 56 BPM or no beat.
   - All six tracks are levelled to the same loudness (-27 dBFS RMS), with peaks at or below -9 dBFS and no stereo effects.
3. **Narration first** (Moreno & Mayer 2000; Leibold & Buss 2019).
   - The music level is at most half the effects bus, and the volume steps default to 0.4.
   - When Pip or Zuri start speaking, the music dips to 0.12 within 0.25 s (about -18 dB). It returns over 1.2 s, starting 0.6 s after the line ends.
   - Every track has a gentle EQ dip around 1–3.5 kHz (about -5 dB) and a roll-off above 4.5 kHz, so its energy stays out of the speech band.
4. **One sound source at a time.**
   - Only one music track plays, apart from a 1.2 s crossfade.
   - Pip's piano and Zuri's violin play alone; the music returns after them.
   - The music pauses with a paused lesson and while the app is hidden.
5. **Matched to the activity** ("Match what I am doing", the default kind):
   - Focus in lessons and questions; Explore in games, adventures, labs, the island, the Shape Lab and the Lantern Line; Relax on the map, the journal, end screens and rest stops.
   - Grown-up screens stay silent.
   - A child or grown-up can fix one kind instead.
6. **Effects.**
   - The existing soft synthesized chimes stay.
   - The clue sound is now a soft rising pair: "let's look again", never a buzzer (hard rule 5).
   - The same effect never plays twice within a third of a second.
7. **Privacy.**
   - Preferences are device settings (`S.settings.music`, `musicEnv`, `musicVol`), like the existing volumes and pace.
   - Nothing about the child is stored, so the privacy notice is unchanged.

## 3. How to evaluate it (pilot, owner's item 9)

The question to answer: for a given child, does Focus music change learning outcomes compared with silence?

- **Design:** within-child, alternating conditions by session (silence, Focus A, Focus B), counterbalanced over 4 weeks, with
  parental consent.
- **Outcomes Tenbright already measures on the device:**
  - first-try accuracy;
  - the share of answers given independently (hint level 0 or 1);
  - clue recovery;
  - time per item;
  - accuracy on the 7- and 30-day rechecks.
- **Secondary:** a child rating after each session (three faces), and a parent observation.
- **Analysis:** mixed-effects models with the child as a random effect.
  - Report results for each child as well as the average, because responses vary between children (Pelham 2011).
  - Pre-register the hypotheses.
- **Data:** logging which condition was on in each session is a new kind of stored data.
  - It needs privacy notice v1.5 and re-agreement before it can be kept.
  - **Owner decision.** Until then nothing about music is recorded.
- **Stop rule:** turn music off for a child whose first-try accuracy or independence drops by 10 points or more under music.

## 4. Limits

- The tracks were checked by measurement (loudness, peaks, loop seams, spectrum), not by human listeners.
- Before release, a listening review on a phone speaker and headphones should confirm three things: the tracks sound pleasant, the voices stay clear over them, and nothing in them is startling.
- Two meta-analyses were read from abstracts and citing sources, not in full (noted in the table).
