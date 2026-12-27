# გამიჩერეთ! (Gamicheret!)

A one-minute interactive Georgian comedy sketch. You are standing in a packed yellow
marshrutka. Call out **„გამიჩერეთ!“** ("Stop for me!"), and then squeeze past grandma, her
bags and everyone else to the door.

There is one button. It is designed for phones first and also works on desktop. The game
is in Georgian.

## Status

**Playable from beginning to end.** See the [development plan](DEVELOPMENT_PLAN.md) for
what comes next.

- **Riding:** hold the button to get louder and release it to shout.
- **Getting out:** the same button now says what you would say or do. Tap to talk, hold to
  squeeze through, tap quickly to free a caught bag. Close the door gently, or don't.
- **Keyboard:** Space or Enter is the button.

The ending depends on where you stopped, how you left and what you did to the door.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): how the code is organised, and why
- [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md): the steps, and what "done" means for each

## Technology

TypeScript, Vite and Vitest. The picture is real-time 3D with
[Three.js](https://threejs.org), the only runtime dependency. Every model and texture is made
by code, so there are no image files. ARCHITECTURE.md explains the reasoning.

## Prerequisites

- Git
- Node.js 26 (LTS), installed with [nvm](https://github.com/nvm-sh/nvm). Ubuntu 24.04's
  own `nodejs` package is version 18, which is too old for Vite.

## Getting started

```bash
nvm install    # installs the Node version named in .nvmrc
npm install    # downloads the development tools
npm run dev    # starts the game at http://localhost:5173
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the game on this computer, reloading as you edit |
| `npm run dev:phone` | The same, but also reachable from devices on your Wi-Fi |
| `npm test` | Runs all tests once |
| `npm run test:watch` | Reruns tests as you edit |
| `npm run typecheck` | Checks types without building |
| `npm run build` | Type-checks, then writes the finished site to `dist/` |
| `npm run preview` | Serves the built `dist/` locally |

Stop a running server with `Ctrl+C`.

### Playing on your phone

1. Connect the phone and computer to the same Wi-Fi.
2. Run `npm run dev:phone`.
3. Open the `Network:` address it prints on your phone.

Anyone on the same network can open that address, so use `npm run dev` on public Wi-Fi.
