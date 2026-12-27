# Development plan

Each step is small, ends with something you can check, and is approved before the next
one starts.

## Working agreement

- One step at a time, with important decisions explained before or alongside the code.
- Rules in `game/` get tests. Visual details are checked by eye, on a phone.
- A new dependency needs a stated reason.
- Commit at the end of each step, with tests passing.

## Agreed game design

1. The player is a **passenger** in an interactive comedy sketch, not an arcade game.
2. There is **one button**, no menu, no score and no distance counter.
3. The stop is seen through the **windows**, and grandma helps.
4. Getting out is an animated scene, not a puzzle, and cannot be failed by a wrong choice.
5. It takes about a minute and ends with a picture worth sending to a friend.

The exact rules are in ARCHITECTURE.md and their numbers in `src/game/config.ts`.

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

- [x] Game loop with fixed time steps
- [x] Moving marshrutka, stop, and distance remaining
- [x] Hold-to-shout button for touch, mouse and keyboard
- [x] Result and "play again", with a driver reaction for each ending
- [x] Visual style: illustrated marshrutka and Tbilisi street
- [ ] Played on a real phone

**Done when:** a full round can be played on a phone and on a desktop.

**You learn:** game loops, pointer events, rendering from state.

### Step 4: inside the marshrutka

- [x] View from inside, standing in the crowd
- [x] The stop is seen through the windows instead of a counter
- [x] Longer stop area, and the 5 m cutoff
- [x] Occasional conversations, some of which hint at the stop
- [x] Second phase: getting to the door
- [ ] Played on a real phone

**Done when:** a player can notice the stop, call out and get out without any numbers.

### Step 4b: improvements after the first playtest

- [x] Getting out: clues, explained buttons, progress, feedback, hints, tutorial, retry
- [x] Every arrangement of people is tested to be winnable, even with mistakes
- [x] Marshrutka seating: 2 + 1 forward-facing rows and a crowded aisle
- [x] More forgiving stopping, with perfect and good stops
- [x] Tbilisi traffic, parked cars, crossings, wires, shops and Soviet blocks
- [ ] Reviewed, and played on a real phone

### Step 4c: from arcade game to comedy sketch

Replaces the screens and the exit puzzle of steps 3 to 4b.

- [x] Real-time 3D van, characters and Tbilisi street
- [x] One button for everything
- [x] Exit scene: talking, squeezing, a caught bag, paying, the door
- [x] Seven kinds of ending, with a picture to share
- [ ] Georgian lines reviewed by a native speaker
- [ ] Reviewed, and played on a real phone

### Step 5: language and feel

- [ ] Optional English text, with a toggle that is remembered
- [ ] Sound: engine, radio, the shout, the door
- [ ] Tune the numbers in `config.ts` by playing

**Done when:** someone who has never seen the game can play without being told how.

This completes the MVP. Decide here whether the game is fun before investing in voice.

## Phase 2: voice

### Step 6: experiment on real phones

A throwaway test page, kept out of the game, that answers:

- Does recognition understand „გამიჩერეთ“ on Android Chrome and iPhone Safari?
- Can volume detection run at the same time as recognition?
- How long is the delay?

### Step 7: volume input

Loudness from the microphone produces the same `shout` command. Includes calibration
for quiet and noisy rooms, and clear handling of refused permission.

### Step 8: word recognition

Only if Step 6 shows it works. Otherwise, decide between staying volume-only and using
a speech service, which would need a backend.

## Later ideas, not scheduled

Several stops and routes, more people to get past, moving through the crowd by hand, music
that drowns you out, scores, offline install.
