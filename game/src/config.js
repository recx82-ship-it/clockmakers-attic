// The Clockmaker's Attic — a point-and-click adventure.
// Every tuning number, colour and hotspot in one place. The scene is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Dialogue typewriter speed, characters per second. */
export const TYPE_SPEED = 34;

/** Where the hero stands, and how tall she is, in scene pixels. */
export const WREN = { x: 470, y: 566, height: 176 };

/** Hotspots: id, label, click shape (circle or rect) and where it sits. */
export const HOTSPOTS = [
  { id: 'clock', label: 'Grandfather Clock', shape: 'rect', x: 104, y: 108, w: 168, h: 472 },
  { id: 'window', label: 'Round Window', shape: 'circle', x: 640, y: 168, r: 98 },
  { id: 'chest', label: 'Dusty Chest', shape: 'rect', x: 986, y: 478, w: 204, h: 142 },
  { id: 'lantern', label: 'Brass Lantern', shape: 'rect', x: 836, y: 372, w: 96, h: 108 },
];

/** Inventory items the player starts with. */
export const START_ITEMS = ['key', 'oil'];
export const ITEMS = {
  key: { name: 'Brass Key', blurb: 'Heavy, warm, cut for old locks.' },
  oil: { name: 'Oil Can', blurb: 'Clock oil. Smells of rain and pennies.' },
};

/** The win: what the game counts, for the end screen. */
export const WIN_TEXT = 'MIDNIGHT CHIMES';

export const PALETTE = {
  backdrop: '#17100b',
  wall: '#4a3220',
  wallDark: '#3a2718',
  floor: '#2e1f13',
  floorLight: '#4a3018',
  beam: '#241608',
  rug: '#7a2e2e',
  rugEdge: '#c9a35a',
  clockWood: '#5a3a1e',
  clockWoodDark: '#3c2712',
  clockFace: '#f3e3b8',
  brass: '#d9a441',
  brassDark: '#8a6420',
  chestWood: '#6b4423',
  chestIron: '#2b2b30',
  windowNight: '#1d2f52',
  moon: '#f6ead0',
  bench: '#54371c',
  lanternGlass: '#ffd98a',
  lanternOff: '#3a3128',
  wrenCloak: '#4e6b8a',
  wrenCloakDark: '#33465c',
  wrenSkin: '#e8b98a',
  wrenHair: '#5b3a1e',
  moth: '#f2e3b8',
  mothWing: '#e8c96a',
  panel: 'rgba(20, 12, 6, 0.88)',
  panelEdge: '#c9a35a',
  text: '#f5e9cf',
  muted: '#cbb98f',
  gold: '#e8b64c',
  hotspot: '#ffd76a',
  danger: '#e5534b',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
