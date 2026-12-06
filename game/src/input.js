// Input only: mouse and keyboard, turned into game actions. The canvas
// listens; this module owns no game state, it just calls the world.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const ACTION_CONFIRM = 1;
const ACTION_CYCLE = 2;
const ACTION_CYCLE_BACK = 4;
const ACTION_ESCAPE = 8;

export function createInput(canvas, toScene) {
  let actions = 0;
  let clickPoint = null;
  let hoverPoint = null;
  let inventoryClick = -1;

  function scenePoint(e) {
    return toScene(e.clientX, e.clientY);
  }

  canvas.addEventListener('mousemove', (e) => {
    hoverPoint = scenePoint(e);
  });
  canvas.addEventListener('mouseleave', () => {
    hoverPoint = null;
  });
  canvas.addEventListener('click', (e) => {
    clickPoint = scenePoint(e);
  });
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') actions |= ACTION_CONFIRM;
    else if (e.key === 'Tab') {
      actions |= e.shiftKey ? ACTION_CYCLE_BACK : ACTION_CYCLE;
      e.preventDefault();
    } else if (e.key === 'Escape') actions |= ACTION_ESCAPE;
    else if (e.key === '1') inventoryClick = 0;
    else if (e.key === '2') inventoryClick = 1;
    else if (e.key === 'r' || e.key === 'R') inventoryClick = 9; // restart signal
    else if (e.key === 'm' || e.key === 'M') inventoryClick = 8; // mute signal
  });

  return {
    takeClick() {
      const p = clickPoint;
      clickPoint = null;
      return p;
    },
    takeHover() {
      return hoverPoint;
    },
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    takeInventoryClick() {
      const v = inventoryClick;
      inventoryClick = -1;
      return v;
    },
  };
}

export { ACTION_CONFIRM, ACTION_CYCLE, ACTION_CYCLE_BACK, ACTION_ESCAPE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE };
