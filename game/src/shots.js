// The screenshot scenes behind ?shot=cover|dialogue|puzzle|complete. Each one
// plays the real rules forward from a fresh world, calling the same methods
// a player's clicks call, so every frame is what the game really looks like
// at that moment — and the same seed always gives the same frame.
// (A click while a line is still typing only finishes that line, as in play,
// so the staging finishes each line before the next click.)
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

/** Run the world forward `seconds` of typing/walking so a frame settles. */
function settle(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP);
}

/** The win chain, played through the public methods: key on chest (moth out), oil on clock, key on clock (wound, moth to lantern). */
function playWinChain(world) {
  world.state.screen = SCREEN_PLAY;
  world.finishDialogue();
  world.selectItem('key');
  world.click(1088, 540); // chest, with the key selected: the moth escapes
  world.finishDialogue();
  world.selectItem('oil');
  world.click(188, 300); // clock, with the oil can selected: gears freed
  world.finishDialogue();
  world.selectItem('key');
  world.click(188, 300); // clock, with the key selected: wound, the moth lands on the lantern
  world.finishDialogue();
  settle(world, 0.4);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: title over the live attic, intro line typing. dialogue: Wren at the
 * stopped clock, moth still in the chest. puzzle: clock wound, moth on the
 * lantern, ready to light. complete: lantern lit, midnight chimes.
 */
export function stageShot(name, world) {
  const s = world.state;
  if (name === 'dialogue') {
    s.screen = SCREEN_PLAY;
    world.finishDialogue();
    world.click(188, 300); // examine the stopped clock
    settle(world, 2.7);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'puzzle') {
    playWinChain(world);
    // The line the game itself says on examining the lantern with the moth on it.
    s.dialogue = { text: 'Wren: The moth has settled on the lantern. One spark and the whole attic glows.', shown: 0, done: false };
    settle(world, 2.4);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'complete') {
    playWinChain(world);
    settle(world, 6); // a little attic time passes before the final spark
    world.click(884, 420); // light the lantern: the win
    settle(world, 1.5);
    world.finishDialogue();
    return { screen: SCREEN_OVER };
  }
  // cover (and anything else): title over the attic, intro typing.
  settle(world, 4.6);
  return { screen: SCREEN_TITLE };
}
