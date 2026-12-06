// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between three screens:
// title, play and over (the win). Keyboard and mouse both play it.
//
// ?seed=N fixes the dust and the moth's drift. ?shot=cover|dialogue|puzzle|complete
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { ACTION_CONFIRM, ACTION_CYCLE, ACTION_CYCLE_BACK, ACTION_ESCAPE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
let muted = false;

/** Play every sound the world queued since the last frame. */
function playEvents() {
  for (const name of world.takeEvents()) {
    if (name === 'click') audio.click();
    else if (name === 'pick') audio.pick();
    else if (name === 'wrong') audio.wrong();
    else if (name === 'unlock') audio.unlockChest();
    else if (name === 'oil') audio.oil();
    else if (name === 'chime') audio.chime();
    else if (name === 'flutter') audio.flutter();
    else if (name === 'light') audio.light();
    else if (name === 'win') audio.win();
  }
}

/** Screen readers (and anyone watching the page's text) hear the screen changes and each line. */
function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  // Sounds are not played for a staged shot, but the dialogue is typed out
  // by the staging itself; paint twice so fonts and gradients settle.
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, muted);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      window.__shot = {
        screen: scene.screen,
        chestOpen: world.state.chestOpen,
        clockOiled: world.state.clockOiled,
        clockWound: world.state.clockWound,
        moth: world.state.moth,
        lanternLit: world.state.lanternLit,
        won: world.state.won,
        clicks: world.state.clicks,
      };
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toScene);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    world.startGame();
    screen = SCREEN_PLAY;
    announce(`Playing. ${world.state.dialogue.text}`);
    playEvents();
  }

  function handleActions() {
    const actions = input.takeActions();
    const inv = input.takeInventoryClick();
    if (inv === 9 && (screen === SCREEN_PLAY || screen === SCREEN_OVER)) {
      world.restart();
      screen = SCREEN_PLAY;
      announce('A fresh night in the attic. The clock has stopped again.');
      return;
    }
    if (inv === 8) {
      muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (inv === 0 || inv === 1) {
      if (screen === SCREEN_PLAY) {
        world.selectItem(world.state.inventory[inv]);
        playEvents();
      }
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER) {
        world.restart();
        screen = SCREEN_PLAY;
        announce('A fresh night in the attic. The clock has stopped again.');
      } else if (!world.state.dialogue.done) world.finishDialogue();
      else world.activateFocused();
    }
    if (actions & ACTION_CYCLE && screen === SCREEN_PLAY) {
      world.cycleFocus(1);
      playEvents();
    }
    if (actions & ACTION_CYCLE_BACK && screen === SCREEN_PLAY) {
      world.cycleFocus(-1);
      playEvents();
    }
    if (actions & ACTION_ESCAPE) {
      if (world.state.selected) {
        world.state.selected = null;
        audio.pick();
      } else if (world.state.dialogue.done === false) world.finishDialogue();
    }
  }

  function handleClick() {
    const point = input.takeClick();
    if (!point) return;
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_OVER) return;
    // The inventory strip: a click on a slot selects that item.
    if (point.y >= 668) {
      const slot = point.x >= 170 && point.x < 302 ? 0 : point.x >= 320 && point.x < 452 ? 1 : -1;
      if (slot >= 0 && world.state.inventory[slot]) {
        world.selectItem(world.state.inventory[slot]);
        playEvents();
      }
      return;
    }
    world.click(point.x, point.y);
    playEvents();
    if (world.state.screen === SCREEN_OVER) {
      screen = SCREEN_OVER;
      announce(`Midnight chimes. ${world.state.dialogue.text}`);
    }
  }

  function handleHover() {
    const point = input.takeHover();
    if (!point || screen !== SCREEN_PLAY) {
      if (world.state.hover) world.state.hover = null;
      return;
    }
    world.state.hover = world.hotspotAt(point.x, point.y);
  }

  function step() {
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_OVER) {
      world.step(STEP);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    handleHover();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, muted);
    // Keep the status line on the current line once it is fully typed.
    if (world.state.dialogue.done) announce(world.state.dialogue.text);
  }

  // Leaving the tab does nothing dangerous (a point-and-click waits), but the
  // loop's catch-up cap already drops long stalls.
  announce("The Clockmaker's Attic. Click or press Enter to begin.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
