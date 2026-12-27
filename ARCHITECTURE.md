# Architecture

## The main idea

The game rules never know how the player acted or what the screen looks like. The one
button produces small messages, called **commands**. The rules answer with a new state and
a list of **events**. Everything the player sees and reads is a reaction to those.

```
 button ──> command ──> game rules ──> state + events ──┬──> world   (3D picture)
                            ^                           ├──> dialogue (who says what)
                            └── time passing (dt)       └──> ui      (button, bubbles)
```

## Game rules

```ts
stepJourney(state, commands, dt) => { state, events }
```

This function is *pure*: the same inputs always give the same outputs. A test can play a
whole journey in milliseconds without a browser. Randomness stays outside: `planJourney(random)`
chooses the stop, the speed and the crowd before the journey starts.

- **The ride** (`ride.ts`): too quiet is not heard. Far too early is argued about, and the
  third time the driver stops on the spot. Close to the stop he agrees and stops there. Late
  shouts stop the van late.
- **The exit** (`exit.ts`): a list of *beats*, each with a person and an action. Words are
  tapped, squeezing is held, and letting go slips back. Every beat can always be finished, so
  nobody gets stuck. Doing nothing for 18 seconds makes the driver leave.

The game advances in fixed steps of 1/120 s, so it plays the same on slow and fast phones.

## Project structure

| Folder | What it does | May import from |
| --- | --- | --- |
| `src/game/` | The rules, and `config.ts` with all tunable numbers | nothing |
| `src/dialogue/` | What everyone says, when, and the endings | `game/` |
| `src/i18n/` | Labels and signs | `game/` (types) |
| `src/input/` | The button, and how loudness grows | nothing |
| `src/world/` | The 3D picture | `game/`, `dialogue/` (types), `i18n/` |
| `src/ui/` | HTML: button, speech bubbles, ending, share image | all of the above |
| `src/main.ts` | Connects them and runs the loop | everything |

`src/game/tsconfig.json` checks the rules without browser types, so using `document` there
is a compile error. Tests sit next to the file they test.

### Inside `world/`

| File | Contents |
| --- | --- |
| `kit.ts`, `textures.ts`, `materials.ts` | Shapes, painted patterns and surfaces |
| `person.ts`, `cast.ts` | How a person is built and moves, and how each character looks |
| `people.ts` | Who stands where, and how they react to the player |
| `van.ts`, `vehicles.ts` | The inside of the van, its bags, and vehicles from outside |
| `street.ts`, `traffic.ts` | Plans the street and moves the cars, without drawing |
| `city.ts` | Builds the street in 3D |
| `light.ts` | Evening sun, dust and reflections |
| `world.ts` | Puts it together. The camera is the player's body |

Distances are in metres. The van stays still, facing -z, and the city moves past it. The
street uses the ride's own `position`, so the picture and the rules always agree about where
the stop is. Tests check that the stop sign can be seen in time on every street.

The street's light is painted onto its shapes once, and only the inside of the van has real
lights and shadows. That keeps phones fast. If the picture is still slow, its resolution is
lowered automatically.

### Adding things

- **A conversation:** add it to `dialogue/chats.ka.ts`.
- **A joke at the end:** add it to `dialogue/endings.ka.ts`.
- **A passenger:** add a name to `Passenger` in `game/types.ts`. TypeScript then lists what is
  missing: their beats, looks and lines. Also add them to `everyone` in `game/plan.ts`.

## Technology choices

| Choice | Why | Rejected alternative |
| --- | --- | --- |
| Web app | Opened by a link, on phone and desktop | Native app: app stores before we know it is fun |
| Three.js | The camera has to push between people, with real light and depth | Flat pictures: the first version used them, and it felt like an arcade game |
| Models made by code | No downloads, licences or waiting for artwork; one character is a few numbers | AI images or bought models: can still replace these later |
| TypeScript, Vite, Vitest | Early mistakes, instant reload, one configuration | |
| No UI framework | One button and one bubble | React |

Three.js is most of the download, about 180 kB compressed in total.

## Languages

- Georgian is the source of truth, and tests check that no Latin letters slip into it.
- The rules emit codes such as `notHeard`; only `dialogue/` turns them into sentences.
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
