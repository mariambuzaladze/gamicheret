import './ui/styles.css';
import { chats } from './dialogue/chats.ka';
import { createChatter } from './dialogue/chatter';
import { endingOf, endings, type EndingKind } from './dialogue/endings.ka';
import { createNarrator } from './dialogue/narrator';
import { createJourneyRunner } from './game/journeyRunner';
import { planJourney } from './game/plan';
import type { GameEvent } from './game/types';
import { ka } from './i18n/ka';
import { holdButton } from './input/holdButton';
import { loudnessAfter } from './input/loudness';
import { createScreen } from './ui/screen';
import { drawStill, shareStill } from './ui/share';
import { createSpeech } from './ui/speech';
import { createWorld, type World } from './world/world';

/** Seconds between the last event and the final shot, and then its caption. */
const LAST_LOOK = 1.5;
const BEFORE_CAPTION = 2.2;

const screen = createScreen();

function play(world: World) {
  const speech = createSpeech(screen.bubble, world.whereIs, ({ who }, seconds) => world.talk(who, seconds));

  function newJourney() {
    const plan = planJourney(Math.random);
    world.start(plan, Math.random);
    speech.stop();
    screen.show('riding');
    screen.playTitle();
    return {
      runner: createJourneyRunner(plan),
      narrator: createNarrator(Math.random),
      chatter: createChatter(chats, Math.random),
      time: 0,
      hasOpened: false,
      shouts: 0,
      tooQuiet: 0,
      finale: null as null | { kind: EndingKind; time: number; hasCut: boolean; caption: string | null },
    };
  }
  let journey = newJourney();

  const voice = holdButton(screen.button, {
    start() {
      if (journey.runner.state.stage === 'leaving') journey.runner.send({ type: 'press' });
    },
    end(seconds, cancelled) {
      if (journey.runner.state.stage === 'leaving') return journey.runner.send({ type: 'release' });
      if (journey.runner.state.stage !== 'riding' || cancelled) return screen.shoutOut();
      journey.shouts += 1;
      screen.voice(Math.max(0.01, loudnessAfter(seconds)));
      screen.shoutOut();
      journey.runner.send({ type: 'shout', loudness: loudnessAfter(seconds) });
    },
  });

  screen.again.addEventListener('click', () => (journey = newJourney()));
  let still: HTMLCanvasElement | null = null;
  screen.share.addEventListener('click', async () => {
    if (still && (await shareStill(still)) === 'saved') screen.toast(ka.saved);
  });

  function handle(event: GameEvent) {
    speech.say(journey.narrator.about(event));
    switch (event.type) {
      case 'notHeard':
        journey.tooQuiet += 1;
        world.driverMood(-0.8, 2);
        break;
      case 'argued':
        world.driverMood(1, 3);
        break;
      case 'agreed':
        world.driverMood(0.1, 2);
        break;
      case 'braked':
        world.driverMood(event.why === 'inTime' ? 0.4 : 1.1, 3);
        break;
      case 'beatDone':
        world.react(event.beat);
        if (event.beat.action === 'door' && journey.runner.state.exit.slammed) world.bang();
        break;
      case 'tugged':
        world.tug();
        break;
      case 'slipped':
        world.slip();
        break;
      case 'driverAnnoyed':
        world.driverMood(1.1, 4);
        break;
      case 'journeyFinished': {
        const whispered = journey.shouts > 0 && journey.tooQuiet === journey.shouts;
        journey.finale = { kind: endingOf(event.outcome, whispered), time: 0, hasCut: false, caption: null };
        break;
      }
    }
  }

  /** The last look, the cut to the final shot, and the joke. */
  function finish(seconds: number) {
    const { finale } = journey;
    if (!finale) return;
    finale.time += seconds;
    if (!finale.hasCut && finale.time > LAST_LOOK) {
      finale.hasCut = true;
      speech.stop();
      const isOut = journey.runner.state.exit.result === 'out';
      world.end(isOut ? 'street' : 'grandma');
    }
    if (finale.caption === null && finale.time > LAST_LOOK + BEFORE_CAPTION) {
      const jokes = endings[finale.kind];
      finale.caption = jokes[Math.floor(Math.random() * jokes.length)] ?? jokes[0];
      // The canvas can only be copied right after drawing, and that has just happened.
      still = drawStill(world.canvas, finale.caption);
      speech.stop();
      screen.show('ending');
      screen.ending(finale.caption);
    }
  }

  let last = performance.now();
  function frame(now: number) {
    // The first frame can carry a time from just before we started.
    const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.1);
    last = now;
    journey.time += seconds;
    const { runner, narrator, chatter } = journey;

    for (const event of runner.advance(seconds)) handle(event);
    const { stage, ride, exit } = runner.state;

    if (stage === 'riding') {
      if (!journey.hasOpened && journey.time > 1.1) {
        journey.hasOpened = true;
        speech.say(narrator.opening());
      }
      const help = narrator.onTheWay(runner.state);
      if (help.length) speech.say(help);
      else if (journey.hasOpened && speech.isQuiet()) {
        const chat = chatter.listen(seconds, ride.stopPosition - ride.position);
        if (chat) speech.say(chat.lines);
      }
    }

    const beat = exit.beats[exit.index];
    if (stage === 'riding') {
      const heard = ride.phase !== 'driving';
      screen.offer('shout', heard, journey.shouts === journey.tooQuiet && journey.time > 3);
    } else if (stage === 'leaving') {
      screen.show('leaving');
      const isWaiting = exit.busy > 0 || !beat;
      if (beat) screen.offer(beat.action, isWaiting, exit.idle > 1.4 || exit.index < 4 || beat.action === 'door');
    } else if (!journey.finale?.caption) screen.button.hidden = true;

    const loudness = voice.isHeld() && stage === 'riding' ? loudnessAfter(voice.seconds()) : 0;
    screen.voice(loudness);
    if (stage !== 'riding') screen.hush();
    world.update(seconds, runner.state, loudness);
    speech.update(seconds);
    finish(seconds);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

let world: World | null = null;
try {
  world = createWorld(screen.canvas);
} catch (error) {
  // Very old phones, or browsers with 3D switched off
  console.error(error);
  screen.fail();
}
if (world) play(world);
