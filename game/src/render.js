// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 scene is scaled to fit the window and centred. Everything is
// painted with canvas gradients and shapes — no image files, no network.
import { FIELD, FONT, HOTSPOTS, ITEMS, PALETTE, UI_FONT, WIN_TEXT, WREN } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const INV_Y = 668;
const DLG_Y = 566;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, dpr: 1 };

  // Seeded speckles and dust, fixed for the life of the page.
  const speckles = [];
  const motes = [];
  let seeded = false;

  function seedDecor(random) {
    if (seeded) return;
    seeded = true;
    for (let i = 0; i < 90; i += 1) {
      speckles.push({ x: random.range(0, 1280), y: random.range(0, 560), r: random.range(1, 3), a: random.range(0.04, 0.12) });
    }
    for (let i = 0; i < 46; i += 1) {
      motes.push({ x: random.range(60, 1220), y: random.range(60, 620), r: random.range(1, 2.4), p: random.range(0, Math.PI * 2), s: random.range(0.2, 0.7) });
    }
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    view.dpr = dpr;
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function toScene(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / (rect.width / FIELD.width),
      y: (clientY - rect.top) / (rect.height / FIELD.height),
    };
  }

  function drawWall(s) {
    const g = ctx.createLinearGradient(0, 0, 0, 560);
    g.addColorStop(0, '#5a3d24');
    g.addColorStop(1, PALETTE.wallDark);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 566);
    // Planks.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let x = 80; x < 1280; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 566);
      ctx.stroke();
    }
    // Slanted roof beams.
    ctx.fillStyle = PALETTE.beam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(300, 0);
    ctx.lineTo(0, 150);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1280, 0);
    ctx.lineTo(980, 0);
    ctx.lineTo(1280, 150);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1a0f06';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(300, 0);
    ctx.lineTo(0, 150);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(980, 0);
    ctx.lineTo(1280, 150);
    ctx.stroke();
    // Wall speckles (painted grain).
    for (const sp of speckles) {
      ctx.fillStyle = `rgba(0,0,0,${sp.a})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Floor.
    const fg = ctx.createLinearGradient(0, 566, 0, 720);
    fg.addColorStop(0, PALETTE.floorLight);
    fg.addColorStop(1, PALETTE.floor);
    ctx.fillStyle = fg;
    ctx.fillRect(0, 566, 1280, 154);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let y = 596; y < 720; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1280, y);
      ctx.stroke();
    }
    // Rug.
    ctx.fillStyle = PALETTE.rugEdge;
    ellipse(ctx, 640, 648, 330, 42);
    ctx.fill();
    ctx.fillStyle = PALETTE.rug;
    ellipse(ctx, 640, 648, 312, 34);
    ctx.fill();
    ctx.strokeStyle = 'rgba(233,180,90,0.5)';
    ctx.lineWidth = 2;
    ellipse(ctx, 640, 648, 240, 24);
    ctx.stroke();
    ellipse(ctx, 640, 648, 150, 14);
    ctx.stroke();
  }

  function drawWindow(s) {
    const cx = 640;
    const cy = 168;
    const r = 98;
    // Glow of moonlight spilling onto the floor.
    const spill = ctx.createLinearGradient(cx, cy, cx - 120, 660);
    spill.addColorStop(0, 'rgba(180,200,240,0.14)');
    spill.addColorStop(1, 'rgba(180,200,240,0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.7, cy + r * 0.6);
    ctx.lineTo(cx + r * 0.7, cy + r * 0.6);
    ctx.lineTo(cx - 60, 660);
    ctx.lineTo(cx - 260, 660);
    ctx.closePath();
    ctx.fill();
    // Night sky.
    const sky = ctx.createRadialGradient(cx - 30, cy - 30, 8, cx, cy, r);
    sky.addColorStop(0, '#31497a');
    sky.addColorStop(1, PALETTE.windowNight);
    ctx.fillStyle = sky;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const stars = [[600, 110], [668, 96], [700, 150], [580, 150], [640, 210], [706, 200], [612, 190]];
    for (const [sx, sy] of stars) {
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Moon.
    const mg = ctx.createRadialGradient(668, 128, 4, 668, 128, 34);
    mg.addColorStop(0, '#fff8e2');
    mg.addColorStop(1, PALETTE.moon);
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(668, 128, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,160,110,0.5)';
    ctx.beginPath();
    ctx.arc(660, 122, 5, 0, Math.PI * 2);
    ctx.arc(676, 136, 4, 0, Math.PI * 2);
    ctx.fill();
    // Muntin bars.
    ctx.strokeStyle = '#2a1a0c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();
    ctx.restore();
    // Frame and sill.
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3c2712';
    roundRect(ctx, cx - 118, cy + r + 2, 236, 16, 6);
    ctx.fill();
  }

  function drawClock(s) {
    const x = 104;
    const y = 108;
    const w = 168;
    const h = 472;
    // Case.
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, PALETTE.clockWood);
    g.addColorStop(0.5, '#6d4a26');
    g.addColorStop(1, PALETTE.clockWoodDark);
    ctx.fillStyle = g;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = '#241608';
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();
    // Hood and face.
    ctx.fillStyle = '#2c1c0c';
    roundRect(ctx, x + 12, y + 12, w - 24, 150, 8);
    ctx.fill();
    const face = ctx.createRadialGradient(x + w / 2, y + 88, 6, x + w / 2, y + 88, 62);
    face.addColorStop(0, '#fdf3d0');
    face.addColorStop(1, PALETTE.clockFace);
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 88, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 88, 58, 0, Math.PI * 2);
    ctx.stroke();
    // Numerals as dots.
    ctx.fillStyle = '#3a2a12';
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(x + w / 2 + Math.cos(a) * 46, y + 88 + Math.sin(a) * 46, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hands: stopped at midnight until wound, then they creep on.
    const cx = x + w / 2;
    const cy = y + 88;
    const minA = -Math.PI / 2 + (s.clockWound ? (s.elapsed - s.startedAt) * 0.01 : 0);
    const hrA = -Math.PI / 2 + (s.clockWound ? (s.elapsed - s.startedAt) * 0.001 : 0);
    ctx.strokeStyle = '#241a08';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minA) * 44, cy + Math.sin(minA) * 44);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hrA) * 30, cy + Math.sin(hrA) * 30);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    // Waist glass: pendulum.
    ctx.fillStyle = 'rgba(20,14,6,0.85)';
    roundRect(ctx, x + 22, y + 186, w - 44, 250, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    roundRect(ctx, x + 22, y + 186, w - 44, 250, 8);
    ctx.stroke();
    const swing = s.clockWound ? Math.sin(s.elapsed * 2.4) * 0.32 : 0;
    ctx.save();
    ctx.translate(cx, y + 200);
    ctx.rotate(swing);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 190);
    ctx.stroke();
    const pg = ctx.createRadialGradient(0, 200, 2, 0, 200, 26);
    pg.addColorStop(0, '#f0c35e');
    pg.addColorStop(1, PALETTE.brassDark);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 200, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Base and brass feet.
    ctx.fillStyle = PALETTE.clockWoodDark;
    roundRect(ctx, x - 6, y + h - 26, w + 12, 26, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x + 14, y + h - 6, 16, 8);
    ctx.fillRect(x + w - 30, y + h - 6, 16, 8);
    // A small "12:00" plaque.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, x + 34, y + 448, w - 68, 22, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.clockWound ? 'TICKING' : 'MIDNIGHT', cx, y + 459);
  }

  function drawChest(s) {
    const x = 986;
    const y = 478;
    const w = 204;
    const h = 142;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#7d5230');
    g.addColorStop(1, PALETTE.chestWood);
    ctx.fillStyle = g;
    roundRect(ctx, x, y + 26, w, h - 26, 8);
    ctx.fill();
    ctx.restore();
    // Iron bands.
    ctx.fillStyle = PALETTE.chestIron;
    ctx.fillRect(x + 26, y + 26, 12, h - 26);
    ctx.fillRect(x + w - 38, y + 26, 12, h - 26);
    ctx.fillRect(x, y + 96, w, 10);
    // Lid: closed, or swung open.
    if (s.chestOpen) {
      ctx.save();
      ctx.translate(x + 8, y + 28);
      ctx.rotate(-1.15);
      ctx.fillStyle = '#5a3a1e';
      roundRect(ctx, -6, -34, w - 4, 34, 10);
      ctx.fill();
      ctx.restore();
      // Inside glow: something lived here.
      const ig = ctx.createRadialGradient(x + w / 2, y + 40, 4, x + w / 2, y + 40, 70);
      ig.addColorStop(0, 'rgba(255,220,140,0.35)');
      ig.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = ig;
      ctx.fillRect(x, y, w, 60);
    } else {
      const lg = ctx.createLinearGradient(x, y, x, y + 34);
      lg.addColorStop(0, '#8a5c34');
      lg.addColorStop(1, PALETTE.chestWood);
      ctx.fillStyle = lg;
      roundRect(ctx, x, y, w, 34, 12);
      ctx.fill();
      ctx.fillStyle = PALETTE.chestIron;
      ctx.fillRect(x + 26, y, 12, 34);
      ctx.fillRect(x + w - 38, y, 12, 34);
    }
    // Lock.
    ctx.fillStyle = s.chestOpen ? '#6b5a34' : PALETTE.brass;
    roundRect(ctx, x + w / 2 - 14, y + 22, 28, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#241608';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 34, 4, 0, Math.PI * 2);
    ctx.fill();
    // Dust on the lid.
    ctx.fillStyle = 'rgba(220,200,160,0.16)';
    ctx.beginPath();
    ctx.ellipse(x + 60, y + 8, 40, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBenchAndLantern(s) {
    const x = 800;
    const y = 470;
    // Workbench.
    ctx.fillStyle = PALETTE.bench;
    roundRect(ctx, x, y, 220, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#3c2712';
    ctx.fillRect(x + 16, y + 20, 14, 96);
    ctx.fillRect(x + 190, y + 20, 14, 96);
    // Tools: a hammer and a cog, painted small.
    ctx.strokeStyle = '#8a6420';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(832, 462);
    ctx.lineTo(858, 462);
    ctx.stroke();
    ctx.fillStyle = '#5a5a60';
    ctx.fillRect(852, 454, 16, 14);
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(972, 460, 12, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(972 + Math.cos(a) * 12, 460 + Math.sin(a) * 12);
      ctx.lineTo(972 + Math.cos(a) * 17, 460 + Math.sin(a) * 17);
      ctx.stroke();
    }
    // Lantern.
    const lx = 884;
    const ly = 372;
    if (s.lanternLit) {
      const glow = ctx.createRadialGradient(lx, ly + 40, 6, lx, ly + 40, 260);
      glow.addColorStop(0, 'rgba(255,205,110,0.5)');
      glow.addColorStop(0.5, 'rgba(255,190,90,0.16)');
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 260, ly - 220, 520, 520);
    }
    ctx.fillStyle = '#1c1c20';
    roundRect(ctx, lx - 26, ly + 76, 52, 12, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassDark;
    roundRect(ctx, lx - 22, ly + 64, 44, 14, 4);
    ctx.fill();
    const glass = ctx.createLinearGradient(lx - 20, ly, lx + 20, ly + 64);
    if (s.lanternLit) {
      glass.addColorStop(0, '#ffe9a8');
      glass.addColorStop(1, '#ffb84d');
    } else {
      glass.addColorStop(0, '#4a4034');
      glass.addColorStop(1, PALETTE.lanternOff);
    }
    ctx.fillStyle = glass;
    roundRect(ctx, lx - 20, ly, 40, 64, 8);
    ctx.fill();
    ctx.strokeStyle = '#14100a';
    ctx.lineWidth = 3;
    roundRect(ctx, lx - 20, ly, 40, 64, 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx - 20, ly + 22);
    ctx.lineTo(lx + 20, ly + 22);
    ctx.moveTo(lx - 20, ly + 44);
    ctx.lineTo(lx + 20, ly + 44);
    ctx.stroke();
    // Handle.
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(lx, ly - 2, 16, Math.PI, 0);
    ctx.stroke();
    // Flame, when lit.
    if (s.lanternLit) {
      const fl = 10 + Math.sin(s.elapsed * 9) * 2;
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 46, 6, fl, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 50, 3.5, fl * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMoth(s) {
    if (s.moth === 'chest') return;
    let mx = 700;
    let my = 196;
    if (s.moth === 'lantern') {
      mx = 884;
      my = 348;
    }
    const flap = Math.sin(s.elapsed * 14) * 0.5;
    const bob = Math.sin(s.elapsed * 2.1) * 4;
    ctx.save();
    ctx.translate(mx, my + bob);
    ctx.rotate(Math.sin(s.elapsed * 1.3) * 0.12);
    ctx.fillStyle = PALETTE.mothWing;
    ctx.beginPath();
    ctx.ellipse(-7, -4 + flap * 6, 9, 6, -0.5 - flap * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7, -4 + flap * 6, 9, 6, 0.5 + flap * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.moth;
    ctx.beginPath();
    ctx.ellipse(0, 2, 4, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // A soft glow around the moth when it rests on the lantern.
    if (s.moth === 'lantern') {
      const mg = ctx.createRadialGradient(mx, my, 2, mx, my, 46);
      mg.addColorStop(0, 'rgba(255,230,160,0.5)');
      mg.addColorStop(1, 'rgba(255,230,160,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, 46, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWren(s) {
    const w = s.wren;
    const bob = w.walking ? Math.abs(Math.sin(s.elapsed * 10)) * 4 : Math.sin(s.elapsed * 1.8) * 2;
    const x = w.x;
    const top = WREN.y - WREN.height - bob;
    ctx.save();
    ctx.translate(x, top);
    ctx.scale(w.facing, 1);
    // Cloak.
    const cg = ctx.createLinearGradient(0, 20, 0, 168);
    cg.addColorStop(0, PALETTE.wrenCloak);
    cg.addColorStop(1, PALETTE.wrenCloakDark);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-6, 34);
    ctx.quadraticCurveTo(-34, 90, -30, 166);
    ctx.lineTo(30, 166);
    ctx.quadraticCurveTo(34, 90, 6, 34);
    ctx.closePath();
    ctx.fill();
    // Cloak trim.
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, 166);
    ctx.lineTo(30, 166);
    ctx.stroke();
    // Belt with a brass buckle.
    ctx.fillStyle = '#2a1c10';
    ctx.fillRect(-24, 96, 48, 10);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-6, 96, 12, 10);
    // Arm reaching toward the room.
    ctx.strokeStyle = PALETTE.wrenCloakDark;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, 52);
    ctx.lineTo(30, 78);
    ctx.stroke();
    ctx.fillStyle = PALETTE.wrenSkin;
    ctx.beginPath();
    ctx.arc(32, 80, 6, 0, Math.PI * 2);
    ctx.fill();
    // Head.
    ctx.fillStyle = PALETTE.wrenSkin;
    ctx.beginPath();
    ctx.arc(0, 16, 17, 0, Math.PI * 2);
    ctx.fill();
    // Hair and cap.
    ctx.fillStyle = PALETTE.wrenHair;
    ctx.beginPath();
    ctx.arc(0, 12, 17, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.moveTo(-17, 8);
    ctx.quadraticCurveTo(0, -14, 17, 8);
    ctx.lineTo(12, -2);
    ctx.quadraticCurveTo(0, -8, -12, -2);
    ctx.closePath();
    ctx.fill();
    // Eye and smile.
    ctx.fillStyle = '#241608';
    ctx.beginPath();
    ctx.arc(7, 16, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a3a22';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(6, 23, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // Boots.
    ctx.fillStyle = '#2a1c10';
    roundRect(ctx, -26, 162, 20, 10, 3);
    ctx.fill();
    roundRect(ctx, 8, 162, 20, 10, 3);
    ctx.fill();
    ctx.restore();
    // Soft shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ellipse(ctx, x, WREN.y + 6, 46, 9);
    ctx.fill();
  }

  function drawMotes(s) {
    for (const m of motes) {
      const x = m.x + Math.sin(s.elapsed * m.s + m.p) * 12;
      const y = m.y + Math.cos(s.elapsed * m.s * 0.8 + m.p) * 8;
      ctx.fillStyle = `rgba(255,230,170,${0.10 + 0.08 * Math.sin(s.elapsed + m.p)})`;
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function sparkle(x, y, t, size) {
    const tw = 0.55 + 0.45 * Math.sin(t * 3 + x);
    ctx.fillStyle = `rgba(255,215,106,${tw})`;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + size * 0.25, y - size * 0.25, x + size, y);
    ctx.quadraticCurveTo(x + size * 0.25, y + size * 0.25, x, y + size);
    ctx.quadraticCurveTo(x - size * 0.25, y + size * 0.25, x - size, y);
    ctx.quadraticCurveTo(x - size * 0.25, y - size * 0.25, x, y - size);
    ctx.fill();
  }

  function drawHotspotHints(s, screen) {
    if (screen !== SCREEN_PLAY && screen !== SCREEN_TITLE) return;
    const t = s.elapsed;
    for (const h of HOTSPOTS) {
      let hx;
      let hy;
      if (h.shape === 'circle') {
        hx = h.x;
        hy = h.y - h.r - 6;
      } else {
        hx = h.x + h.w / 2;
        hy = h.y - 10;
      }
      const isHover = s.hover === h.id;
      sparkle(hx - 14, hy, t, isHover ? 9 : 6);
      sparkle(hx + 14, hy + 6, t + 1.4, isHover ? 7 : 5);
      if (isHover) {
        ctx.font = `600 15px ${UI_FONT}`;
        const label = h.label;
        const w = ctx.measureText(label).width + 22;
        ctx.fillStyle = 'rgba(20,12,6,0.9)';
        roundRect(ctx, hx - w / 2, hy - 30, w, 24, 7);
        ctx.fill();
        ctx.strokeStyle = PALETTE.brass;
        ctx.lineWidth = 1.5;
        roundRect(ctx, hx - w / 2, hy - 30, w, 24, 7);
        ctx.stroke();
        ctx.fillStyle = PALETTE.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, hx, hy - 18);
      }
    }
  }

  function drawKeyIcon(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = PALETTE.brass;
    ctx.fillStyle = PALETTE.brass;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-6, 0, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16, 0);
    ctx.stroke();
    ctx.fillRect(10, 0, 3, 7);
    ctx.fillRect(15, 0, 3, 5);
    ctx.restore();
  }

  function drawOilIcon(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#8a8f96';
    roundRect(ctx, -10, -8, 18, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#6b6f75';
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.lineTo(16, -12);
    ctx.lineTo(19, -9);
    ctx.lineTo(10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(-4, -12, 8, 5);
    ctx.fillStyle = '#c9a35a';
    ctx.fillRect(-7, -2, 12, 8);
    ctx.restore();
  }

  function drawInventory(s, screen) {
    if (screen === SCREEN_OVER) return;
    ctx.fillStyle = 'rgba(16,10,5,0.92)';
    ctx.fillRect(0, INV_Y, 1280, 52);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, INV_Y);
    ctx.lineTo(1280, INV_Y);
    ctx.stroke();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('INVENTORY', 24, INV_Y + 26);
    s.inventory.forEach((id, i) => {
      const x = 170 + i * 150;
      const selected = s.selected === id;
      ctx.fillStyle = selected ? 'rgba(232,182,76,0.28)' : 'rgba(255,255,255,0.06)';
      roundRect(ctx, x, INV_Y + 7, 132, 38, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : 'rgba(201,163,90,0.55)';
      ctx.lineWidth = selected ? 2.5 : 1.5;
      roundRect(ctx, x, INV_Y + 7, 132, 38, 8);
      ctx.stroke();
      if (id === 'key') drawKeyIcon(x + 26, INV_Y + 26, 1.15);
      else drawOilIcon(x + 26, INV_Y + 26, 1.15);
      ctx.fillStyle = selected ? PALETTE.gold : PALETTE.text;
      ctx.font = `600 15px ${UI_FONT}`;
      ctx.fillText(ITEMS[id].name, x + 48, INV_Y + 26);
    });
    // Progress: four small lantern dots, filled as the chain completes.
    const p = (s.chestOpen ? 1 : 0) + (s.clockOiled ? 1 : 0) + (s.clockWound ? 1 : 0) + (s.lanternLit ? 1 : 0);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${UI_FONT}`;
    ctx.fillText('THE WINDING', 1000, INV_Y + 26);
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = i < p ? PALETTE.gold : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(1030 + i * 26, INV_Y + 26, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'left';
  }

  function drawDialogue(s, screen) {
    if (screen === SCREEN_OVER) return;
    const d = s.dialogue;
    const text = d.text.slice(0, Math.floor(d.shown));
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 24, DLG_Y, 1232, 92, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, 24, DLG_Y, 1232, 92, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 15px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('WREN', 46, DLG_Y + 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `19px ${FONT}`;
    wrapText(text, 46, DLG_Y + 52, 1188, 24);
    if (d.done && screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `12px ${UI_FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('click a glowing hotspot  ·  Tab to cycle  ·  1 / 2 pick an item', 1232, DLG_Y + 82);
      ctx.textAlign = 'left';
    }
  }

  function wrapText(text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let cy = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        line = word;
        cy += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, cy);
  }

  function drawTitle(s) {
    ctx.fillStyle = 'rgba(10,6,3,0.45)';
    ctx.fillRect(0, 0, 1280, 566);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 240, 92, 800, 210, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2.5;
    roundRect(ctx, 240, 92, 800, 210, 16);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 17px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('A POINT-AND-CLICK ADVENTURE', 640, 134);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 54px ${FONT}`;
    ctx.fillText("The Clockmaker's Attic", 640, 196);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `italic 20px ${FONT}`;
    ctx.fillText('Wake the clock. Light the lantern. Mind the moth.', 640, 234);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 19px ${UI_FONT}`;
    const pulse = 0.6 + 0.4 * Math.sin(s.elapsed * 2.4);
    ctx.globalAlpha = pulse;
    ctx.fillText('Click anywhere, or press Enter, to begin', 640, 276);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawWin(s) {
    ctx.fillStyle = 'rgba(10,6,3,0.55)';
    ctx.fillRect(0, 0, 1280, 566);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 260, 96, 760, 220, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    roundRect(ctx, 260, 96, 760, 220, 16);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(WIN_TEXT, 640, 172);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 21px ${FONT}`;
    ctx.fillText('The attic glows gold, and the whole town wakes on time.', 640, 214);
    const seconds = Math.max(0, Math.round(s.wonAt - s.startedAt));
    ctx.font = `600 17px ${UI_FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Solved in ${s.clicks} clicks · ${seconds}s of attic time`, 640, 254);
    ctx.fillStyle = PALETTE.text;
    const pulse = 0.6 + 0.4 * Math.sin(s.elapsed * 2.4);
    ctx.globalAlpha = pulse;
    ctx.fillText('Press R to play again', 640, 292);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawTopBar(s, screen, muted) {
    ctx.fillStyle = 'rgba(16,10,5,0.75)';
    ctx.fillRect(0, 0, 1280, 34);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 14px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText("The Clockmaker's Attic", 16, 18);
    ctx.textAlign = 'right';
    const p = (s.chestOpen ? 1 : 0) + (s.clockOiled ? 1 : 0) + (s.clockWound ? 1 : 0) + (s.lanternLit ? 1 : 0);
    ctx.fillText(`Wound ${p} / 4   ·   ${muted ? 'M — sound off' : 'M — sound on'}`, 1264, 18);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, muted) {
    seedDecor(state.random);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale * view.dpr, 0, 0, view.scale * view.dpr, view.x, view.y);
    drawWall(state);
    drawWindow(state);
    drawClock(state);
    drawChest(state);
    drawBenchAndLantern(state);
    drawMoth(state);
    drawWren(state);
    drawMotes(state);
    drawHotspotHints(state, screen);
    drawTopBar(state, screen, muted);
    if (screen === SCREEN_TITLE) drawTitle(state);
    if (screen === SCREEN_OVER) drawWin(state);
    drawDialogue(state, screen);
    drawInventory(state, screen);
    // Vignette.
    const v = ctx.createRadialGradient(640, 330, 300, 640, 360, 900);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, 1280, 720);
  }

  return { draw, toScene, resize };
}
