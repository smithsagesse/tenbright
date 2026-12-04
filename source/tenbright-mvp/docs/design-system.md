# Tenbright design system 2

This system is built on the `apple-design` skill (Apple's WWDC design guidance, translated for the web) and keeps Tenbright's brand: the lantern gold, the night-sky Tenbright Discovery Universe, Pip and Zuri. The code lives in `src/app.html`, in the `:root` tokens and the "Design system 2 — components" block.

## Foundations

- **Type**
  - The font is the system's rounded face (`ui-rounded`, which is SF Pro Rounded on iPhone, iPad and Mac). Nunito is embedded for other devices, and Cairo for Arabic.
  - Hierarchy comes from weight, size and leading used together.
  - Tracking: never negative in child text (questions, answers, instructions, Pip's and Zuri's lines); large grown-up
    titles may use −0.02 em.
  - The full type scale and contrast rules are in **Readability standard** below; it overrides older sizes.
- **Colour**
  - Grown-up screens use the iOS grouped style: `#F2F2F7` page, white cards, `#1C1C1E` ink. In dark mode: black page, `#1C1C1E` cards, white ink.
  - The accent blue (`--river`) is `#0052B5`: white text on it measures 7.3:1 (AAA). The earlier `#0066D9` (5.4:1) was darkened on Dec 2, 2026.
  - Green, orange and red are darkened variants that keep AA contrast.
  - Child screens use a deep night-sky gradient. The lantern gold (`#F4A425`) marks the one main action on each screen.
- **Materials**
  - Child controls are translucent glass: a 10% white fill, a background blur, a light top edge and a fine border.
  - The grown-ups navigation bar is a translucent material that content scrolls under. The bar background reaches the window edges.
  - The sheet a question sits on is solid, with a deep shadow, so the math is always on a calm surface.
  - Never use a light glass on a light glass.
- **Shape**
  - Corner radii are 12 (fields), 14 (buttons), 18 (cards), 20 to 28 (child sheets) and capsules for child buttons.
- **Press feedback**
  - Every button responds on pointer-down: a scale to 0.97 (keypads 0.94) within 60 ms, released over 140 ms with an ease-out.
  - On iPhone, a passive `touchstart` listener makes `:active` fire on touch.
- **Controls**
  - Text fields: iOS filled fields with a blue focus ring.
  - Settings: on/off switches.
  - Consent statements: round checkmarks, because agreeing is not a setting.
  - Sliders: iOS-style, with a white thumb and a thin track.
  - Grown-ups PIN: a round passcode keypad.

## Fitting every screen

| Width | Layout |
|---|---|
| Phones (≤ 600 px) | Single column, with child buttons of at least 64 px (88 px for the main action; hard rule 8). On practice questions Pip sits beside the answer box, so the keypad and Check stay on screen, and the top bar stays on one line. |
| Small tablets and large phones (601–700 px) | Single column at full size. |
| Tablets (701–1099 px) | The question and the keypad sit side by side. Map regions use two columns. |
| Computers (≥ 1100 px) | Content is centred at most 1,120 px wide on child screens and 880 px on grown-up pages. Map regions use four columns. |
| Short windows (≤ 560 px tall) | Phones held sideways get a smaller keypad and Pip is hidden, so Check stays reachable. |

Safe areas (notches, home indicator) are respected on every edge.

## Accessibility

- **Contrast:** axe-core WCAG 2.2 AA passes in light and dark on every screen, and the readability audit holds all text to 7:1 (4.5:1 for large text), see below.
- **Reduced motion:** the device setting, or the parent's "Still", gives cross-fades only (see `animation-system.md`).
- **Reduced transparency:** every glass surface and the navigation bar become solid.
- **More contrast:** controls get solid 2 px borders and muted text becomes full ink.
- **Right-to-left:** Arabic mirrors the layout; math, keypads and switches are handled separately.

## Readability standard (Dec 2, 2026)

One standard for every screen. The tokens live in `:root` in `src/styles/01-base.css`; a final style layer ("Tenbright readability
standard") applies them, so a new screen inherits them without extra work. `test/readability_test.py` checks it.

**Type scale (tokens)**

| Token | Size | Use |
|---|---|---|
| `--fs-min` | 15 px | The smallest visible text anywhere: tags, table headings, captions. Nothing is smaller. |
| `--fs-small` | 16 px | Secondary lines on cards (subjects, lantern counts, grades). |
| `.hint-text` | 17 px | Instructions and hints under a task. |
| `--fs-body` | 18 px | Grown-up body text and lesson steps (lesson steps are 19 px). |
| `--fs-lead` | 20 px | Feedback ("A clue!", "Right!") and Pip's and Zuri's speech. |
| `--fs-choice` | 22 px | Answer choices that are words. |
| `--fs-question` | 24 to 34 px | Questions in words. |
| `--fs-number` | 34 to 52 px | Number sentences and number answers (Atkinson Hyperlegible digits). |

Weights: 600 for running text, 700 for questions, answers, speech and feedback, 800 for headings and selected answers.
Line height: 1.3 for questions, answers and feedback; 1.45 for running text.

**Colour and contrast**

- All text: at least 7:1 against its background (AAA), large text at least 4.5:1. Numbers in questions keep 7:1 (hard rule 8).
- Secondary text uses `--muted`: `#3C3C43` in light mode (9.8:1 on the page), `#D1D1D6` in dark mode. Never a mid gray.
- Text on the night sky uses `--text-on-sky` (`#E6EBFA`, 11:1) or white; never translucent text.
- Text is never faded with `opacity`. Disabled controls keep readable words (70% opacity at most) and are marked by a
  dashed outline, so the state does not depend on colour alone. A selected answer gets a 3 px blue border and bolder text.
- Map tiles use deep bases (`--tc`) with white text at 7:1 or more; the bright accent (`--ta`) is decoration only.
- In dark mode, line drawings (shapes, rulers, protractors, graphs) sit on a light paper card so their dark ink stays visible.

**Typefaces**

- Print (`--font-display`: SF Pro Rounded or Nunito; `--font-num`: Atkinson Hyperlegible digits) for everything a child
  must read to learn or act: questions, answers, instructions, lessons, feedback, navigation and buttons.
- Cursive (`.cursive`, Playwrite US Modern) only for the map's place names, its three category headings, the map title and
  the discovery card title, each with a print twin (`.twin`) under it. Never for questions, answers or instructions.
- Arabic uses Cairo; Chinese uses the system face; the cursive is switched off in both.
