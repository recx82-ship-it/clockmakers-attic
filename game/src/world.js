// The Clockmaker's Attic — the rules. One painted attic, one apprentice
// (Wren), four hotspots and two inventory objects. The goal: wake the
// grandfather clock and light the brass lantern before midnight chimes.
// Everything the player can do goes through this file, so the screenshot
// staging in shots.js plays the real game, not a mock of it.
import { HOTSPOTS, ITEMS, START_ITEMS, TYPE_SPEED, WREN } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const INTRO =
  'Wren: The town clock stopped at midnight — and the whole town sleeps by it. Tonight I wind it, or nobody wakes on time.';

const LINES = {
  clockDry: 'Wren: Stopped at midnight. The gears are dry as old bones — no wonder it gave up.',
  clockOiled: 'Wren: Oiled and waiting. It only needs the brass key now.',
  clockWound: 'Wren: Tick… tock… tick… tock. Music, after all that silence.',
  chestLocked: 'Wren: Locked tight. Something small rustles inside — it sounds like paper wings.',
  chestOpen: 'Wren: Empty but for a moth-eaten scarf. The moth has flown.',
  windowMoon: 'Wren: Moonlight spills in. Something small flutters outside, drawn to the light.',
  windowMoth: 'Wren: There — the moon moth, dancing in the moonbeam. It wants a warmer light.',
  lanternDark: 'Wren: Dark. It needs a little living light to burn.',
  lanternMoth: 'Wren: The moth has settled on the lantern. One spark and the whole attic glows.',
  lanternLit: 'Wren: Golden light, everywhere. The attic feels awake.',
  keyChest:
    'Wren: The key turns with a rusty sigh — and out flutters the moon moth, all paper wings and dust!',
  oilClock: 'Wren: The gears drink the oil and sigh. Smooth as a lullaby now.',
  keyClockDry: 'Wren: The key sticks — the gears are too dry to turn. It needs oil first.',
  keyClock:
    'Wren: I wind it slow… and the clock wakes. Midnight chimes through the whole house!',
  lightLantern:
    "Wren: I touch the wick — and the moth's wings catch the spark. The attic glows gold, and midnight chimes!",
  wrong: 'Wren: That will not help here.',
  wrenSelf: "Wren: Me? I'm the one doing the winding, thank you very much.",
  floor: 'Wren: Quiet floorboards. The whole attic is holding its breath.',
};

export function createWorld(random) {
  const state = {
    screen: SCREEN_TITLE,
    random,
    elapsed: 0,
    clicks: 0,
    startedAt: 0,
    wonAt: 0,
    chestOpen: false,
    clockOiled: false,
    clockWound: false,
    moth: 'chest', // chest | window | lantern
    lanternLit: false,
    won: false,
    inventory: [...START_ITEMS],
    selected: null,
    hover: null,
    focusIndex: -1,
    dialogue: { text: INTRO, shown: 0, done: false },
    wren: { x: WREN.x, targetX: WREN.x, facing: 1, walking: false },
    events: [],
  };

  function say(text) {
    state.dialogue = { text, shown: 0, done: false };
  }

  function event(name) {
    state.events.push(name);
  }

  function takeEvents() {
    const out = state.events;
    state.events = [];
    return out;
  }

  /** Advance typing and Wren's walk; dt in seconds. */
  function step(dt) {
    state.elapsed += dt;
    const d = state.dialogue;
    if (!d.done) {
      d.shown = Math.min(d.text.length, d.shown + dt * TYPE_SPEED);
      if (d.shown >= d.text.length) d.done = true;
    }
    const w = state.wren;
    const dx = w.targetX - w.x;
    if (Math.abs(dx) > 2) {
      w.walking = true;
      w.facing = dx > 0 ? 1 : -1;
      w.x += Math.sign(dx) * Math.min(Math.abs(dx), 170 * dt);
    } else {
      w.walking = false;
      w.x = w.targetX;
    }
  }

  function startGame() {
    state.screen = SCREEN_PLAY;
    state.startedAt = state.elapsed;
    say(INTRO);
    event('start');
  }

  function finishDialogue() {
    state.dialogue.shown = state.dialogue.text.length;
    state.dialogue.done = true;
  }

  function hotspotAt(x, y) {
    for (const h of HOTSPOTS) {
      if (h.shape === 'circle') {
        const dx = x - h.x;
        const dy = y - h.y;
        if (dx * dx + dy * dy <= h.r * h.r) return h.id;
      } else if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        return h.id;
      }
    }
    return null;
  }

  function wrenAt(x, y) {
    const w = state.wren;
    return x >= w.x - 42 && x <= w.x + 42 && y >= WREN.y - WREN.height && y <= WREN.y + 8;
  }

  function floorPoint(id) {
    if (id === 'clock') return 300;
    if (id === 'chest') return 950;
    if (id === 'window') return 640;
    if (id === 'lantern') return 830;
    return WREN.x;
  }

  function examine(id) {
    if (id === 'clock') say(state.clockWound ? LINES.clockWound : state.clockOiled ? LINES.clockOiled : LINES.clockDry);
    else if (id === 'chest') say(state.chestOpen ? LINES.chestOpen : LINES.chestLocked);
    else if (id === 'window') say(state.moth === 'window' ? LINES.windowMoth : LINES.windowMoon);
    else if (id === 'lantern') say(state.lanternLit ? LINES.lanternLit : state.moth === 'lantern' ? LINES.lanternMoth : LINES.lanternDark);
    state.wren.targetX = floorPoint(id);
  }

  function useItemOn(item, id) {
    state.selected = null;
    if (item === 'key' && id === 'chest' && !state.chestOpen) {
      state.chestOpen = true;
      state.moth = 'window';
      say(LINES.keyChest);
      event('unlock');
      event('flutter');
    } else if (item === 'oil' && id === 'clock' && !state.clockOiled) {
      state.clockOiled = true;
      say(LINES.oilClock);
      event('oil');
    } else if (item === 'key' && id === 'clock' && !state.clockWound) {
      if (!state.clockOiled) {
        say(LINES.keyClockDry);
        event('wrong');
      } else {
        state.clockWound = true;
        state.moth = 'lantern';
        say(LINES.keyClock);
        event('chime');
      }
    } else {
      say(LINES.wrong);
      event('wrong');
    }
    state.wren.targetX = floorPoint(id);
  }

  function clickLantern() {
    if (state.moth === 'lantern' && !state.lanternLit) {
      state.lanternLit = true;
      state.won = true;
      state.wonAt = state.elapsed;
      state.screen = SCREEN_OVER;
      say(LINES.lightLantern);
      event('light');
      event('win');
      return;
    }
    examine('lantern');
  }

  /** A click at scene coordinates (x, y). Returns nothing; sounds and text flow through events/dialogue. */
  function click(x, y) {
    if (state.screen !== SCREEN_PLAY) return;
    state.clicks += 1;
    if (!state.dialogue.done) {
      finishDialogue();
      return;
    }
    const id = hotspotAt(x, y);
    if (id) {
      if (id === 'lantern' && !state.selected) {
        clickLantern();
        return;
      }
      if (state.selected) useItemOn(state.selected, id);
      else examine(id);
      event('click');
      return;
    }
    if (wrenAt(x, y)) {
      say(LINES.wrenSelf);
      event('click');
      return;
    }
    state.wren.targetX = Math.max(80, Math.min(1200, x));
    say(LINES.floor);
    event('click');
  }

  function selectItem(item) {
    if (!state.inventory.includes(item)) return;
    state.selected = state.selected === item ? null : item;
    event('pick');
  }

  function cycleFocus(dir) {
    state.focusIndex = (state.focusIndex + dir + HOTSPOTS.length) % HOTSPOTS.length;
    state.hover = HOTSPOTS[state.focusIndex].id;
    event('pick');
  }

  function activateFocused() {
    if (state.focusIndex < 0) return;
    const id = HOTSPOTS[state.focusIndex].id;
    if (id === 'lantern' && !state.selected) clickLantern();
    else if (state.selected) useItemOn(state.selected, id);
    else examine(id);
    event('click');
  }

  function restart() {
    const fresh = createWorld(state.random);
    Object.assign(state, fresh.state);
    state.screen = SCREEN_PLAY;
    say(INTRO);
  }

  function progress() {
    let done = 0;
    if (state.chestOpen) done += 1;
    if (state.clockOiled) done += 1;
    if (state.clockWound) done += 1;
    if (state.lanternLit) done += 1;
    return { done, total: 4 };
  }

  function itemName(id) {
    return ITEMS[id] ? ITEMS[id].name : id;
  }

  return {
    state,
    step,
    startGame,
    finishDialogue,
    hotspotAt,
    click,
    selectItem,
    cycleFocus,
    activateFocused,
    restart,
    takeEvents,
    progress,
    itemName,
    say,
  };
}
