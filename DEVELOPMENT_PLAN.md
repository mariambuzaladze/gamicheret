# Development plan

Each step is small, ends with something you can check, and is approved before the next
one starts.

## Working agreement

- One step at a time, with important decisions explained before or alongside the code.
- Rules in `game/` get tests. Visual details are checked by eye, on a phone.
- A new dependency needs a stated reason.
- Commit at the end of each step, with tests passing.

## Agreed game design

1. The player is a **passenger**, not the driver.
2. The core challenge is calling out at the right **time** and **loudness**.
3. One round is one ride to one stop, short enough to replay immediately.

## MVP rules

- The marshrutka drives towards your stop.
- Hold the button to build up loudness; release to shout.
- Too quiet: the driver doesn't hear, and you can try again.
- Heard: the driver brakes, which takes some distance.
- The result depends on where you end up: too early, at your stop, or too far.
- Never being heard before the stop is behind you also counts as too far.

Holding the button stands in for volume, so the button game exercises the same rules
that voice will use.

## Phase 1: button-only MVP

### Step 0: documentation

- [x] Architecture and plan written
- [x] Game-design assumptions confirmed

### Step 1: project setup

- [x] Install Node.js; create the Git repository
- [x] Set up Vite, strict TypeScript and Vitest
- [x] Show a page with the title „გამიჩერეთ!“
- [ ] Open the page on a real phone

**Done when:** the page opens on a computer and a phone, and the test, type-check and
build commands all pass. No gameplay.

**You learn:** what each tool and configuration file does.

### Step 2: game rules, no graphics

- [x] Confirm the draft MVP rules above
- [x] Compile `game/` without browser types, so it cannot depend on the UI
- [x] Define state, commands and events
- [x] Movement, then hearing, then braking, then the result, each with tests

**Done when:** tests play complete rides covering all three results and a shout that is
too quiet.

**You learn:** pure functions, state modelling, testing.

### Step 3: playable screen

- [ ] Game loop with fixed time steps
- [ ] Moving marshrutka, stop, and distance remaining
- [ ] Hold-to-shout button for touch, mouse and keyboard
- [ ] Result and "play again"

**Done when:** a full round can be played on a phone and on a desktop.

**You learn:** game loops, pointer events, rendering from state.

### Step 4: language and feel

- [ ] Georgian text throughout, with an English toggle that is remembered
- [ ] Driver reactions, visual style, basic sounds
- [ ] Tune the numbers in `config.ts` by playing

**Done when:** someone who has never seen the game can play without being told how.

This completes the MVP. Decide here whether the game is fun before investing in voice.

## Phase 2: voice

### Step 5: experiment on real phones

A throwaway test page, kept out of the game, that answers:

- Does recognition understand „გამიჩერეთ“ on Android Chrome and iPhone Safari?
- Can volume detection run at the same time as recognition?
- How long is the delay?

### Step 6: volume input

Loudness from the microphone produces the same `shout` command. Includes calibration
for quiet and noisy rooms, and clear handling of refused permission.

### Step 7: word recognition

Only if Step 5 shows it works. Otherwise, decide between staying volume-only and using
a speech service, which would need a backend.

## Later ideas, not scheduled

Several stops and routes, passengers and events, music that drowns you out, different
driver moods, scores, offline install.
