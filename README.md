# გამიჩერეთ! (Gamicheret!)

A Georgian marshrutka game. You are a passenger, your stop is coming up, and the
driver will only stop if you call out **„გამიჩერეთ!“** ("Stop for me!") at the right
moment and loudly enough to be heard.

It is designed for phones first and also works on desktop. The game is in Georgian,
with optional English translations. It will be playable with buttons or with your voice.

## Status

**Game rules done.** The rules work and are tested, but they are not connected to the
page yet, so it still shows only the title. Next is Step 3, the playable screen, in the
[development plan](DEVELOPMENT_PLAN.md).

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): how the code is organised, and why
- [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md): the steps, and what "done" means for each

## Technology

TypeScript, Vite and Vitest, with plain HTML and CSS for the interface. There is no
UI framework or game engine; ARCHITECTURE.md explains the reasoning.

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
