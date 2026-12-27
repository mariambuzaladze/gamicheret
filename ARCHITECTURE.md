# Architecture

This describes the intended design. So far the project setup and the game rules
(`game/`) exist. `input/` and the interactive part of `ui/` do not.

## The main idea

The game rules never know how the player shouted. A button and a microphone both
produce the same small message, a **command**:

```ts
type Command = { type: 'shout'; loudness: number }; // loudness is 0 to 1
```

That lets us build and balance the whole game with a button, then add voice later
without touching the rules.

```
 button ──────┐
              ├──> Command ──> game rules ──> new state + events ──> screen, sound
 voice (later)┘                    ^
                                   └── time passing (dt)
```

Data flows one way. The screen shows the state but never changes it.

## Game rules

The heart of the game is one pure function:

```ts
step(state, commands, dt) => { state, events }
```

- **State** is the current situation: position, speed, where the stop is, whether the
  driver heard you.
- **Events** are things that just happened, such as `driverHeard` or `rideFinished`. The
  UI uses them for one-off effects like a sound or a speech bubble.
- **dt** is how many seconds passed. The function is told the time and never reads a
  clock.

*Pure* means the same inputs always give the same outputs, with no side effects. A test
can therefore play a full ride in milliseconds without a browser. For the same reason,
any randomness will come from a seed stored in the state, not from `Math.random()`.

The game advances in **fixed time steps** (for example 1/60 s). If it used the raw time
between frames, the same shout could succeed on a fast phone and fail on a slow one.

## Project structure

```
gamicheret/
├── index.html
├── package.json
├── tsconfig.json
├── public/              static files: icons, later sounds
└── src/
    ├── main.ts          connects the parts and runs the loop
    ├── game/            rules only: no DOM, no translated text
    │   ├── types.ts     State, Command, GameEvent
    │   ├── config.ts    tunable numbers: speeds, distances, thresholds
    │   ├── step.ts      the rules
    │   ├── step.test.ts
    │   └── tsconfig.json  checks this folder without browser types
    ├── input/           turns player actions into Commands
    │   └── button.ts    (voice.ts joins it later)
    ├── ui/              draws the state
    │   ├── render.ts
    │   └── styles.css
    └── i18n/            ka.ts, en.ts and a small lookup function
```

Folders appear when their first file does, so there are no empty placeholders.

### Dependency rules

| Folder   | May import from           |
| -------- | ------------------------- |
| `game/`  | nothing else in the project |
| `input/` | `game/` (types only)      |
| `ui/`    | `game/` (types only), `i18n/` |
| `i18n/`  | nothing else in the project |
| `main.ts`| everything                |

TypeScript helps enforce the first rule: `src/game/tsconfig.json` checks that folder
without browser types, so writing `document` or `window` there is a compile error.

## Technology choices

| Choice | Why | Rejected alternative |
| --- | --- | --- |
| Web app | One codebase for phone and desktop, opened by link | Native app: two platforms and app stores before we know the game is fun |
| TypeScript, strict | Catches mistakes early; types document the state | JavaScript |
| Vite | Dev server with instant reload, and a production build | Hand-made build setup |
| Vitest | Shares Vite's configuration | Jest: needs separate setup |
| HTML and CSS | A few moving elements; text and accessibility come free | Phaser or another engine: large, and built for physics and sprites we don't need |
| No UI framework | One screen, redrawn from one state object | React: adds concepts without solving a current problem |

All of these are development tools. The MVP ships **zero runtime dependencies**.

Revisit the interface choice if we have many screens with complex forms (consider a
framework) or many animated objects (consider Canvas). Because the rules are separate,
either change would replace `ui/` only.

## Languages

- Georgian is the source of truth. `en.ts` must contain exactly the same keys, checked
  by TypeScript, so a missing translation fails the build.
- The rules emit codes such as `tooFar`; only the UI turns them into sentences.
- Georgian is always shown. English is an optional extra, off by default.
- Avoid CSS `text-transform: uppercase`. It converts Georgian to Mtavruli capitals,
  which some fonts cannot display.

## Voice: known risks

Voice is not being built yet, but these findings shape the design now.

1. **Georgian recognition is unconfirmed.** The browser's `SpeechRecognition` API has
   uneven support, and we found no source confirming Georgian (`ka-GE`) in Chrome or
   Safari. It has to be tested on real phones.
2. **Recognition and volume metering may conflict.** Developers have reported that on
   some phones the two compete for the microphone: one goes silent while the other
   runs. The Android reports are old, so this also needs testing. We must not assume
   both work at the same time.
3. **Recognition is slow compared with a shout.** Words arrive after a delay, while
   volume is available immediately. Timing should be judged from when the shout began.
4. **Privacy.** Some browsers send audio to a server for recognition. Players must be
   told before the microphone is turned on.
5. **HTTPS is required.** Browsers block the microphone on plain `http://` pages except
   on `localhost`, so testing on a phone will need an HTTPS address.

The consequence is a **volume-first** plan: test loudness first and make it a complete
voice mode by itself. Georgian word recognition stays a goal, to be decided by testing on
real phones. Buttons always remain available, both as a fallback and for players who
cannot or prefer not to shout.
