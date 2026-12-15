import {inAlley,drawRide,travelling,locked,paintStreet,drawStreet} from '../game/alley.js'
import { TAU, TS, MW, MH, WORLD_W, WORLD_H, clamp, rnd, sRand } from '../utils/math.js';
import { grid, LAMPS, solid } from '../data/enemies.js';
import { WEAPONS } from '../data/weapons.js';
import {
  player,
  camX,
  camY,
  shake,
  setShake,
  shakeX,
  shakeY,
  animT,
  state,
} from '../game/state.js';
import {
  enemyPool,
  bulletPool,
  partPool,
  textPool,
  portalPool,
  pickupPool,
  ghostPool,
  grenadePool,
  getPart,
  getText,
} from '../game/pools.js';
                                           

                                
            
            
              
               
 

export const renderState                = {
  W: window.innerWidth,
  H: window.innerHeight,
  dpr: 1,
  zoom: 1,
};

export let cv                    = (typeof document !== 'undefined' ? (document.getElementById('cv')                     ) : (null       ));
export let ctx                           = cv ? (cv.getContext('2d')                            ) : (null       );

export function ensureCanvas()          {
  if (!cv && typeof document !== 'undefined') {
    cv = document.getElementById('cv')                     ;
  }
  if (cv && !ctx) {
    ctx = cv.getContext('2d')                            ;
  }
  return !!(cv && ctx);
}

const imgCache                                   = {};
/**
 * Кэширует и возвращает загруженный объект изображения HTMLImageElement
 */
export function getCachedImg(src        )                          {
  if (!src) return null;
  if (!imgCache[src]) {
    const img = new Image();
    img.src = src;
    imgCache[src] = img;
  }
  return imgCache[src].complete && imgCache[src].naturalWidth > 0 ? imgCache[src] : null;
}

export const lightCv = document.createElement('canvas');
export const lctx = lightCv.getContext('2d') ;

export const mapCv = document.createElement('canvas');
export const decalCv = document.createElement('canvas');
export let mctx                          ;
export let dctx                          ;

/**
 * Перерасчитывает размеры холстов и коэффициент масштабирования при изменении размера окна браузера
 */
export function resize()       {
  ensureCanvas();
  renderState.W = window.innerWidth;
  renderState.H = window.innerHeight;
  renderState.dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (renderState.W * renderState.H * renderState.dpr * renderState.dpr > 2.4e6) {
    renderState.dpr = Math.max(1, Math.sqrt(2.4e6 / (renderState.W * renderState.H)));
  }
  if (cv) {
    cv.width = Math.round(renderState.W * renderState.dpr);
    cv.height = Math.round(renderState.H * renderState.dpr);
  }
  lightCv.width = Math.max(2, Math.ceil(renderState.W / 2));
  lightCv.height = Math.max(2, Math.ceil(renderState.H / 2));
  renderState.zoom = clamp(Math.min(renderState.W, renderState.H) / 700, 0.72, 1.08);
}

window.addEventListener('resize', resize);
resize();

/**
 * Предварительно отрисовывает статическую карту, пол, стены, барную стойку и столы на фоновом холсте
 */
export function prerenderMap()       {
  mapCv.width = WORLD_W;
  mapCv.height = WORLD_H;
  mctx = mapCv.getContext('2d') ;
  decalCv.width = WORLD_W;
  decalCv.height = MH * TS;
  dctx = decalCv.getContext('2d') ;
  if(inAlley){paintStreet(mctx);return}
  const g = mctx;

  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const x = tx * TS;
      const y = ty * TS;
      const v = sRand(tx, ty);
      g.fillStyle = v < 0.33 ? '#3a2a1b' : v < 0.66 ? '#352617' : '#402e1d';
      g.fillRect(x, y, TS, TS);
    }
  }

  g.strokeStyle = 'rgba(15,9,4,.55)';
  g.lineWidth = 2;
  for (let y = 0; y < WORLD_H; y += 16) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(WORLD_W, y);
    g.stroke();
  }

  g.strokeStyle = 'rgba(15,9,4,.35)';
  for (let ty = 0; ty < MH * 3; ty++) {
    for (let tx = 0; tx < MW; tx += 2) {
      const off = ty % 2 ? 24 : 0;
      g.beginPath();
      g.moveTo(tx * TS + off, ty * 16);
      g.lineTo(tx * TS + off, ty * 16 + 16);
      g.stroke();
    }
  }

  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const t = grid[ty * MW + tx];
      if (!t) continue;
      const x = tx * TS;
      const y = ty * TS;
      if (t === 2) {
        g.fillStyle = '#5c3f20';
        g.fillRect(x + 3, y + 3, TS - 6, TS - 6);
        g.strokeStyle = '#2e1e0d';
        g.lineWidth = 3;
        g.strokeRect(x + 3, y + 3, TS - 6, TS - 6);
        g.beginPath();
        g.moveTo(x + 3, y + 3);
        g.lineTo(x + TS - 3, y + TS - 3);
        g.moveTo(x + TS - 3, y + 3);
        g.lineTo(x + 3, y + TS - 3);
        g.stroke();
        g.fillStyle = 'rgba(255,220,160,.08)';
        g.fillRect(x + 3, y + 3, TS - 6, 5);
      } else {
        g.fillStyle = sRand(tx * 3, ty * 5) < 0.5 ? '#2a1c15' : '#251912';
        g.fillRect(x, y, TS, TS);
        g.strokeStyle = '#150d08';
        g.lineWidth = 2;
        for (let r = 0; r < 3; r++) {
          g.beginPath();
          g.moveTo(x, y + r * 16 + 8);
          g.lineTo(x + TS, y + r * 16 + 8);
          g.stroke();
          g.beginPath();
          g.moveTo(x + (r % 2 ? 12 : 30), y + r * 16 + 8);
          g.lineTo(x + (r % 2 ? 12 : 30), y + r * 16 + 24);
          g.stroke();
        }
        if (ty + 1 < MH && !grid[(ty + 1) * MW + tx]) {
          g.fillStyle = '#6e5222';
          g.fillRect(x, y + TS - 4, TS, 4);
          g.fillStyle = 'rgba(255,220,150,.12)';
          g.fillRect(x, y + TS - 4, TS, 1);
        }
        if (ty - 1 >= 0 && !grid[(ty - 1) * MW + tx]) {
          g.fillStyle = 'rgba(0,0,0,.4)';
          g.fillRect(x, y, TS, 5);
        }
      }
    }
  }

  // бутылки на стойке бара
  g.fillStyle = '#1d1410';
  g.fillRect(12 * TS, 7 * TS, 6 * TS, TS);
  for (let i = 0; i < 11; i++) {
    const bx = 12 * TS + 8 + i * 24;
    g.fillStyle = ['#3f5a2f', '#5a3a1f', '#2f4a55'][i % 3];
    g.fillRect(bx, 7 * TS + 14, 7, 22);
    g.fillRect(bx + 2, 7 * TS + 8, 3, 7);
  }

  // столы
  [
    [5, 8],
    [24, 8],
    [5, 13],
    [24, 13],
    [14, 18],
  ].forEach((p) => {
    const cx = (p[0] + 0.5) * TS;
    const cy = (p[1] + 0.5) * TS;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.beginPath();
    g.ellipse(cx + 3, cy + 4, 17, 14, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#4a2f18';
    g.beginPath();
    g.arc(cx, cy, 16, 0, TAU);
    g.fill();
    g.strokeStyle = '#241507';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = '#e8d9b0';
    g.fillRect(cx - 4, cy - 4, 8, 6);
  });

  // лампы
  LAMPS.forEach((L) => {
    g.fillStyle = '#0e0905';
    g.beginPath();
    g.arc(L.x, L.y, 7, 0, TAU);
    g.fill();
    g.fillStyle = '#c9a24b';
    g.fillRect(L.x - 1.5, L.y - 16, 3, 10);
  });
}

/**
 * Трассировка луча (Raycasting) DDA алгоритмом для определения точного расстояния до первого препятствия
 */
export function castRay(ox        , oy        , dx        , dy        , maxD        )         {
  let mx = Math.floor(ox / TS);
  let my = Math.floor(oy / TS);
  const sx = dx > 0 ? 1 : -1;
  const sy = dy > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(TS / dx) : 1e9;
  const tdy = dy !== 0 ? Math.abs(TS / dy) : 1e9;
  let tmx = dx !== 0 ? ((sx > 0 ? (mx + 1) * TS : mx * TS) - ox) / dx : 1e9;
  let tmy = dy !== 0 ? ((sy > 0 ? (my + 1) * TS : my * TS) - oy) / dy : 1e9;
  let t = 0;
  for (let i = 0; i < 60; i++) {
    if (tmx < tmy) {
      t = tmx;
      tmx += tdx;
      mx += sx;
    } else {
      t = tmy;
      tmy += tdy;
      my += sy;
    }
    if (t > maxD) return maxD;
    if (solid(mx, my)) return t;
  }
  return maxD;
}

/**
 * Проверяет прямую видимость (Line of Sight) между двумя точками на карте
 */
export function hasLOS(x1        , y1        , x2        , y2        )          {
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (d < 1) return true;
  return castRay(x1, y1, (x2 - x1) / d, (y2 - y1) / d, d) >= d - 2;
}

/**
 * Строит полигон зоны видимости и освещения во все стороны с учетом углов стен
 */
export function visPoly(ox        , oy        , R        )           {
  const angs           = [];
  for (let i = 0; i < 88; i++) angs.push((i / 88) * TAU);
  const tr = Math.ceil(R / TS);
  const cx = (ox / TS) | 0;
  const cy = (oy / TS) | 0;
  let cn = 0;
  for (let ty = Math.max(0, cy - tr); ty <= Math.min(MH - 1, cy + tr) && cn < 320; ty++) {
    for (let tx = Math.max(0, cx - tr); tx <= Math.min(MW - 1, cx + tr) && cn < 320; tx++) {
      if (!grid[ty * MW + tx]) continue;
      const cs = [
        [tx, ty],
        [tx + 1, ty],
        [tx, ty + 1],
        [tx + 1, ty + 1],
      ];
      for (const c of cs) {
        const dx = c[0] * TS - ox;
        const dy = c[1] * TS - oy;
        const d2 = dx * dx + dy * dy;
        if (d2 > R * R) continue;
        const a = Math.atan2(dy, dx);
        angs.push(a - 0.0009, a, a + 0.0009);
        cn++;
      }
    }
  }
  angs.sort((a, b) => a - b);
  const pts           = [];
  for (const a of angs) {
    const d = castRay(ox, oy, Math.cos(a), Math.sin(a), R);
    pts.push(ox + Math.cos(a) * d, oy + Math.sin(a) * d);
  }
  return pts;
}

/**
 * Настраивает трансформацию 2D контекста холста с учетом положения камеры и тряски
 */
export function setCam(c                          , m        )       {
  const s = renderState.zoom * m;
  c.setTransform(s, 0, 0, s, (m * renderState.W) / 2 - (camX + shakeX) * s, (m * renderState.H) / 2 - (camY + shakeY) * s);
}

/**
 * Формирует слой динамического освещения и теней (фонарь игрока, светильники, вспышки)
 */
export function buildLight(lightSrc                                                               )       {
  const lw = lightCv.width;
  const lh = lightCv.height;
  lctx.setTransform(1, 0, 0, 1, 0, 0);
  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(0, 0, lw, lh);
  lctx.fillStyle = 'rgba(3,4,10,.94)';
  lctx.fillRect(0, 0, lw, lh);
  lctx.globalCompositeOperation = 'destination-out';
  setCam(lctx, 0.5);

  const lx = lightSrc.x;
  const ly = lightSrc.y;
  const R = lightSrc.r;
  const pts = visPoly(lx, ly, R);
  const g = lctx.createRadialGradient(lx, ly, 14, lx, ly, R);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.65, 'rgba(255,255,255,.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  lctx.fillStyle = g;
  lctx.beginPath();
  lctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) lctx.lineTo(pts[i], pts[i + 1]);
  lctx.closePath();
  lctx.fill();

  for (const L of LAMPS) {
    if (
      Math.abs(L.x - camX) > renderState.W / renderState.zoom / 2 + L.r ||
      Math.abs(L.y - camY) > renderState.H / renderState.zoom / 2 + L.r
    )
      continue;
    const fl = 0.85 + 0.15 * Math.sin(animT * 7 + L.f) + 0.06 * Math.sin(animT * 23 + L.f * 2);
    const rr = L.r * fl;
    const lg = lctx.createRadialGradient(L.x, L.y, 4, L.x, L.y, rr);
    lg.addColorStop(0, 'rgba(255,255,255,.95)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    lctx.fillStyle = lg;
    lctx.beginPath();
    lctx.arc(L.x, L.y, rr, 0, TAU);
    lctx.fill();
  }

  for (let i = 0; i < pickupPool.length; i++) {
    const pk = pickupPool[i];
    if (!pk.active) continue;
    if (
      Math.abs(pk.x - camX) > renderState.W / renderState.zoom / 2 + 100 ||
      Math.abs(pk.y - camY) > renderState.H / renderState.zoom / 2 + 100
    )
      continue;
    const lg = lctx.createRadialGradient(pk.x, pk.y, 2, pk.x, pk.y, 70);
    lg.addColorStop(0, 'rgba(255,255,255,.9)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    lctx.fillStyle = lg;
    lctx.beginPath();
    lctx.arc(pk.x, pk.y, 70, 0, TAU);
    lctx.fill();
  }

  if (lightSrc.flash > 0) {
    const mx = lx + Math.cos(lightSrc.a) * 26;
    const my = ly + Math.sin(lightSrc.a) * 26;
    const fg = lctx.createRadialGradient(mx, my, 4, mx, my, 190);
    fg.addColorStop(0, 'rgba(255,255,255,' + Math.min(1, lightSrc.flash * 16) + ')');
    fg.addColorStop(1, 'rgba(255,255,255,0)');
    lctx.fillStyle = fg;
    lctx.beginPath();
    lctx.arc(mx, my, 190, 0, TAU);
    lctx.fill();
  }
}

/**
 * Отрисовывает зомби-врага с деталями одежды, свечением глаз и полоской здоровья
 */
export function drawEnemy(e       )       {
  const bob = Math.sin(e.anim * 7) * 1.6;
  const sc = e.spawn > 0 ? 1 - e.spawn / 0.35 : 1;
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + e.r * 0.5, e.r * 1.1, e.r * 0.55, 0, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(e.x, e.y + bob * 0.3);
  ctx.rotate(e.ang);
  ctx.scale(sc, sc);
  const r = e.r;

  ctx.fillStyle = e.skin;
  ctx.beginPath();
  ctx.arc(r * 0.95, -r * 0.55 + Math.sin(e.anim * 9) * 2, r * 0.28, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.95, r * 0.55 - Math.sin(e.anim * 9) * 2, r * 0.28, 0, TAU);
  ctx.fill();

  ctx.fillStyle = e.coat;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  if (e.type === 'grunt') {
    ctx.fillStyle = '#8e2a2a';
    ctx.fillRect(-r * 0.2, -r - 1, r * 0.4, 4);
  }
  if (e.type === 'brute') {
    ctx.fillStyle = '#22262e';
    ctx.fillRect(-r * 0.6, -r * 0.9, r * 0.4, r * 0.5);
    ctx.fillRect(-r * 0.6, r * 0.4, r * 0.4, r * 0.5);
  }

  ctx.fillStyle = e.skin;
  ctx.beginPath();
  ctx.arc(r * 0.25, 0, r * 0.55, 0, TAU);
  ctx.fill();
  ctx.fillStyle = e.type === 'brute' ? '#2c3138' : '#565b52';
  ctx.beginPath();
  ctx.arc(r * 0.12, 0, r * 0.5, Math.PI * 0.45, Math.PI * 1.55);
  ctx.fill();

  ctx.fillStyle = '#ff3b2e';
  ctx.beginPath();
  ctx.arc(r * 0.62, -r * 0.18, 1.6, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.62, r * 0.18, 1.6, 0, TAU);
  ctx.fill();

  if (e.isElite || e.type === 'brute') {
    ctx.strokeStyle = e.type === 'brute' ? 'rgba(224,88,74,0.85)' : 'rgba(255,183,3,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r + 5 + Math.sin(animT * 8) * 1.5, 0, TAU);
    ctx.stroke();
  }
  if (e.flash > 0) {
    ctx.globalAlpha = e.flash * 0.8;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, r + 2, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  if (e.type === 'brute' && e.hp < e.maxhp) {
    ctx.fillStyle = '#220e0a';
    ctx.fillRect(e.x - 20, e.y - e.r - 12, 40, 5);
    ctx.fillStyle = '#b03028';
    ctx.fillRect(e.x - 19, e.y - e.r - 11, 38 * clamp(e.hp / e.maxhp, 0, 1), 3);
  }
}

/**
 * Отрисовывает персонажа игрока, его текущее оружие, вспышку выстрела и силовое поле
 */
export function drawPlayer()       {
  const p = player;
  const wep = WEAPONS[p.wepIdx];
  for (let i = 0; i < ghostPool.length; i++) {
    const g = ghostPool[i];
    if (!g.active) continue;
    ctx.globalAlpha = g.t * 1.6;
    ctx.fillStyle = '#8a7452';
    ctx.beginPath();
    ctx.arc(g.x, g.y, 12, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 8, 14, 7, 0, 0, TAU);
  ctx.fill();
  const blink = p.inv > 0 && Math.sin(animT * 40) > 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.ang);
  if (blink) ctx.globalAlpha = 0.45;
  const bob = Math.sin(p.bob) * 1.2;
  ctx.fillStyle = '#8a7452';
  ctx.beginPath();
  ctx.arc(0, bob * 0.3, 13, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#6d5a3e';
  ctx.beginPath();
  ctx.arc(-4, bob * 0.3, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.fill();

  ctx.fillStyle = '#d8b98e';
  ctx.beginPath();
  ctx.arc(12, -5, 3.4, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(14, 4, 3.4, 0, TAU);
  ctx.fill();

  if (wep.id === 'pistol') {
    ctx.fillStyle = '#2a221b';
    ctx.fillRect(8, -1.5, 10, 3);
    ctx.fillStyle = '#5c4520';
    ctx.fillRect(6, -1, 4, 3);
  } else if (wep.id === 'tommy') {
    ctx.fillStyle = '#1c1712';
    ctx.fillRect(8, -2.5, 18, 5);
    ctx.fillStyle = '#3d2c18';
    ctx.fillRect(4, -3, 6, 6);
    ctx.beginPath();
    ctx.arc(15, 4.5, 4, 0, TAU);
    ctx.fill();
  } else if (wep.id === 'shotgun') {
    ctx.fillStyle = '#1c1712';
    ctx.fillRect(8, -2.5, 22, 4);
    ctx.fillStyle = '#4a351d';
    ctx.fillRect(6, -3, 10, 5);
    ctx.fillStyle = '#8f7c4e';
    ctx.fillRect(14, 2, 6, 3);
  }

  ctx.fillStyle = '#2e2418';
  ctx.beginPath();
  ctx.ellipse(-1, bob * 0.3, 9.5, 8.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#3d3020';
  ctx.beginPath();
  ctx.arc(-1, bob * 0.3, 6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#191208';
  ctx.fillRect(-7, -1.5 + bob * 0.3, 12, 3);
  ctx.globalAlpha = 1;
  ctx.restore();

  if (p.flash > 0) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang);
    const fx = wep.id === 'shotgun' ? 32 : wep.id === 'tommy' ? 28 : 20;
    const fl = (wep.id === 'shotgun' ? 16 : 10) + Math.random() * 10;
    ctx.fillStyle = 'rgba(255,240,180,.95)';
    ctx.beginPath();
    ctx.moveTo(fx - 4, 0);
    ctx.lineTo(fx + fl, -5);
    ctx.lineTo(fx + fl * 1.5, 0);
    ctx.lineTo(fx + fl, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (p.activeEffects && p.activeEffects.shieldT > 0) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.strokeStyle = 'rgba(201,162,75,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 10 + Math.sin(animT * 9) * 2, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(201,162,75,0.18)';
    ctx.fill();
    ctx.restore();
  }
}

const grainCv = document.createElement('canvas');
grainCv.width = grainCv.height = 160;
{
  const g = grainCv.getContext('2d') ;
  const im = g.createImageData(160, 160);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
    im.data[i + 3] = 26;
  }
  g.putImageData(im, 0, 0);
}
let grainPat                       = null;

/**
 * Главный метод отрисовки игрового кадра: собирает все слои (карта, предметы, враги, игрок, пули, свет, частицы, кинозернистость)
 */
export function render(isTouch         , mouseX        , mouseY        )       {
  ensureCanvas();
  if (!ctx) return;
  ctx.setTransform(renderState.dpr, 0, 0, renderState.dpr, 0, 0);
  if(travelling()){drawRide(ctx,renderState.W,renderState.H);return}
  ctx.fillStyle = '#050403';
  ctx.fillRect(0, 0, renderState.W, renderState.H);
  setCam(ctx, renderState.dpr);
  ctx.drawImage(mapCv, 0, 0);
  ctx.drawImage(decalCv, 0, 0);
  if(inAlley)drawStreet(ctx)
  if (player.activeEffects && player.activeEffects.slowMoT > 0) {
    ctx.fillStyle = 'rgba(91,192,190,0.1)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  for (let i = 0; i < grenadePool.length; i++) {
    const g = grenadePool[i];
    if (!g.active) continue;

    const targetX = g.targetX || g.x;
    const targetY = g.targetY || g.y;
    const rad = g.radius || 90;
    const maxZ = g.maxZ || 45;
    const currentZ = g.z || 0;

    ctx.save();

    // 1. Flight Trajectory Arc
    if (g.startX !== undefined && g.startY !== undefined) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(g.startX, g.startY);
      const midX = (g.startX + targetX) / 2;
      const midY = (g.startY + targetY) / 2 - maxZ * 0.9;
      ctx.quadraticCurveTo(midX, midY, targetX, targetY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. Blast Radius Danger Zone ("ЛИНИЯ ВЗРЫВА") on ground plane
    ctx.save();
    ctx.translate(targetX, targetY);

    const total = g.totalLife || 0.85;
    const lifeLeft = Math.max(0, g.life);
    const progress = Math.max(0, Math.min(1, 1 - lifeLeft / total));

    // Color interpolation: Hue moves from 48 (gold/yellow) to 0 (bright red)
    const hue = Math.max(0, Math.round(48 * (1 - Math.pow(progress, 1.2))));
    const strokeR = 255;
    const strokeG = Math.round(200 * (1 - progress));
    const strokeB = Math.round(30 * (1 - progress));

    // Acceleration of pulsation frequency as grenade approaches explosion
    const pulseFreq = 8 + progress * 24; // Increases from 8Hz to 32Hz
    const pulseVal = Math.sin(animT * pulseFreq);
    const pulseScale = 1 + pulseVal * (0.02 + progress * 0.04);
    const currentRad = rad * pulseScale;

    // Translucent warning fill (from yellow tint to danger red tint)
    const fillAlpha = 0.12 + progress * 0.15 + (pulseVal > 0 ? 0.06 : 0);
    ctx.fillStyle = `rgba(${strokeR}, ${strokeG}, ${strokeB}, ${fillAlpha})`;
    ctx.beginPath();
    ctx.arc(0, 0, currentRad, 0, TAU);
    ctx.fill();

    // Outer primary pulsating ring (fading yellow -> intense bright red)
    ctx.strokeStyle = `rgba(${strokeR}, ${strokeG}, ${strokeB}, 0.95)`;
    ctx.lineWidth = 2.5 + progress * 1.5;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -animT * (40 + progress * 60);
    ctx.beginPath();
    ctx.arc(0, 0, currentRad, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // Solid accent outer aura
    ctx.strokeStyle = `hsl(${hue}, 100%, ${60 - progress * 10}%)`;
    ctx.lineWidth = 1 + progress * 1;
    ctx.beginPath();
    ctx.arc(0, 0, currentRad + 3.5, 0, TAU);
    ctx.stroke();

    // Inner expanding shockwave pulse ring
    const waveProgress = (animT * (2.2 + progress * 3)) % 1;
    const waveRadius = currentRad * waveProgress;
    ctx.strokeStyle = `rgba(${strokeR}, ${strokeG}, ${strokeB}, ${(1 - waveProgress) * 0.85})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, waveRadius, 0, TAU);
    ctx.stroke();

    // Secondary pulsating target ring near detonation
    if (progress > 0.5) {
      const warningAlpha = (progress - 0.5) * 2;
      ctx.strokeStyle = `rgba(255, 0, 51, ${warningAlpha * (pulseVal > 0 ? 0.9 : 0.4)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, currentRad * 0.5, 0, TAU);
      ctx.stroke();
    }

    // Center Epicenter Target Crosshair
    ctx.strokeStyle = `rgb(${strokeR}, ${strokeG}, ${strokeB})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, TAU);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-12, 0); ctx.lineTo(-4, 0);
    ctx.moveTo(4, 0);  ctx.lineTo(12, 0);
    ctx.moveTo(0, -12); ctx.lineTo(0, -4);
    ctx.moveTo(0, 4);  ctx.lineTo(0, 12);
    ctx.stroke();

    // "ЛИНИЯ ВЗРЫВА" status text badge
    const statusText = progress > 0.75 ? 'ДЕТОНАЦИЯ!' : 'ЛИНИЯ ВЗРЫВА';
    ctx.fillStyle = `rgb(${strokeR}, ${strokeG}, ${strokeB})`;
    ctx.font = 'bold 10px "Special Elite", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${statusText} • ${Math.round(rad)}M`, 0, -currentRad - 8);

    ctx.restore();

    // 3. Ground Shadow under flying grenade
    const shadowAlpha = Math.max(0.12, 0.5 - (currentZ / maxZ) * 0.25);
    const shadowW = 8 + (currentZ / maxZ) * 4;
    const shadowH = 4 + (currentZ / maxZ) * 2;
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, shadowW, shadowH, 0, 0, TAU);
    ctx.fill();

    // 4. Flying Grenade in 3D Arc Space
    const flyY = g.y - currentZ;

    // Glowing aura around airborne grenade
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.beginPath();
    ctx.arc(g.x, flyY, 11, 0, TAU);
    ctx.fill();

    // Rotating Grenade Body
    ctx.save();
    ctx.translate(g.x, flyY);
    ctx.rotate(g.rot || 0);

    // Main grenade body
    ctx.fillStyle = '#263321';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = '#3e5237';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    ctx.stroke();

    // Pin & Fuse Cap
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(-2, -8, 4, 3);

    // Blinking Fuse Light LED
    const blink = Math.sin(animT * 30) > 0;
    ctx.fillStyle = blink ? '#ff2222' : '#ffcc00';
    ctx.beginPath();
    ctx.arc(0, -7, 2, 0, TAU);
    ctx.fill();

    ctx.restore();

    ctx.restore();
  }

  for (let i = 0; i < portalPool.length; i++) {
    const p = portalPool[i];
    if (!p.active) continue;
    const k = p.t / 0.8;
    ctx.fillStyle = 'rgba(60,8,12,.75)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 14 + 6 * k, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,50,40,' + (0.4 + 0.6 * k) + ')';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -animT * 40;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16 + 8 * k, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (let i = 0; i < pickupPool.length; i++) {
    const pk = pickupPool[i];
    if (!pk.active) continue;
    const bob = Math.sin(pk.anim) * 4;
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath();
    ctx.ellipse(pk.x, pk.y + 12, 16, 7, 0, 0, TAU);
    ctx.fill();

    let col = '#c9a24b';
    let bgCol = 'rgba(201,162,75,0.3)';
    let iconSrc = pk.icon || './src/assets/images/pickup_crate_1786277366582.jpg';
    let label = pk.label || 'ПРЕДМЕТ';

    if (pk.type === 'heal') {
      col = '#43aa8b';
      bgCol = 'rgba(67,170,139,0.35)';
      iconSrc = pk.icon || './src/assets/images/pickup_heal_1786277351715.jpg';
      label = 'АПТЕЧКА';
    } else if (pk.type === 'grenade') {
      col = '#e0584a';
      bgCol = 'rgba(224,88,74,0.4)';
      iconSrc = pk.icon || './src/assets/images/icon_grenade_1786276041556.jpg';
      label = pk.label || 'ГРАНАТА (+1)';
    } else if (pk.type === 'ammo' || pk.type === 'ammo_tommy' || pk.type === 'ammo_shotgun') {
      col = pk.type === 'ammo_shotgun' ? '#e0584a' : '#f9c74f';
      bgCol = pk.type === 'ammo_shotgun' ? 'rgba(224,88,74,0.35)' : 'rgba(249,199,79,0.35)';
      iconSrc = pk.icon || './src/assets/images/pickup_ammo_1786277335428.jpg';
      label = pk.label || (pk.type === 'ammo_shotgun' ? 'ПАТРОНЫ ДРОБОВИКА' : 'ПАТРОНЫ ТОММИ');
    } else if (pk.type === 'weapon') {
      const wep = WEAPONS[pk.wepIdx];
      col = pk.wepIdx === 1 ? '#c9a24b' : '#e0584a';
      bgCol = pk.wepIdx === 1 ? 'rgba(201,162,75,0.3)' : 'rgba(224,88,74,0.35)';
      label = wep ? wep.name : 'ОРУЖИЕ';
      iconSrc = pk.icon || (pk.wepIdx === 1 ? './src/assets/images/weapon_tommy_1786275998642.jpg' : pk.wepIdx === 2 ? './src/assets/images/weapon_shotgun_1786276074020.jpg' : './src/assets/images/weapon_pistol_1786276011765.jpg');
    } else if (pk.type === 'ability') {
      col = '#3a86ff';
      bgCol = 'rgba(58,134,255,0.35)';
      iconSrc = pk.icon || './src/assets/images/icon_rate_1786277198329.jpg';
      label = 'СПОСОБНОСТЬ';
    } else if (pk.type === 'crate') {
      col = '#ffb703';
      bgCol = 'rgba(157,78,221,0.45)';
      iconSrc = pk.icon || './src/assets/images/pickup_crate_1786277366582.jpg';
      label = 'РЕДКИЙ ЯЩИК';
    }

    ctx.fillStyle = bgCol;
    ctx.beginPath();
    ctx.arc(pk.x, pk.y + bob, 18 + Math.sin(pk.anim * 1.5) * 3, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pk.x, pk.y + bob, 14, 0, TAU);
    ctx.stroke();

    const img = getCachedImg(iconSrc);
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(pk.x, pk.y + bob, 12, 0, TAU);
      ctx.clip();
      ctx.drawImage(img, pk.x - 12, pk.y + bob - 12, 24, 24);
      ctx.restore();
    } else {
      ctx.fillStyle = col;
      ctx.fillRect(pk.x - 6, pk.y + bob - 6, 12, 12);
    }

    ctx.font = '11px "Special Elite",monospace';
    ctx.fillStyle = col;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(label, pk.x, pk.y + bob - 20);
  }

  for (let i = 0; i < enemyPool.length; i++) {
    const e = enemyPool[i];
    if (e.active && !e.dead) drawEnemy(e);
  }
  if (state === 'playing' || state === 'paused' || state === 'dying') drawPlayer();

  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < bulletPool.length; i++) {
    const b = bulletPool[i];
    if (!b.active) continue;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.vx * 0.014, b.y - b.vy * 0.014);
    ctx.stroke();
  }

  for (let i = 0; i < partPool.length; i++) {
    const p = partPool[i];
    if (!p.active) continue;
    const k = p.life / p.max;
    ctx.globalAlpha = k;
    if (p.type === 'shell') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.ang);
      ctx.fillStyle = p.color;
      ctx.fillRect(-2.5, -1.2, 5, 2.4);
      ctx.restore();
    } else if (p.type === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.type === 'smoke' ? 1.6 - k * 0.6 : 1), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const src =
    state === 'menu'
      ? { x: camX, y: camY, r: 280, a: 0, flash: 0 }
      : { x: player.x, y: player.y, r: 340, a: player.ang, flash: player.flash };
  buildLight(src);
  ctx.setTransform(renderState.dpr, 0, 0, renderState.dpr, 0, 0);
  ctx.drawImage(lightCv, 0, 0, renderState.W, renderState.H);

  setCam(ctx, renderState.dpr);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < enemyPool.length; i++) {
    const e = enemyPool[i];
    if (!e.active || e.dead) continue;
    if (
      Math.abs(e.x - camX) > renderState.W / renderState.zoom / 2 + 40 ||
      Math.abs(e.y - camY) > renderState.H / renderState.zoom / 2 + 40
    )
      continue;
    ctx.fillStyle = 'rgba(255,60,45,.8)';
    const ex = e.x + Math.cos(e.ang) * e.r * 0.62;
    const ey = e.y + Math.sin(e.ang) * e.r * 0.62;
    ctx.beginPath();
    ctx.arc(ex - Math.sin(e.ang) * 3, ey + Math.cos(e.ang) * 3, 1.4, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + Math.sin(e.ang) * 3, ey - Math.cos(e.ang) * 3, 1.4, 0, TAU);
    ctx.fill();
  }

  for (const L of LAMPS) {
    if (
      Math.abs(L.x - camX) > renderState.W / renderState.zoom / 2 + L.r ||
      Math.abs(L.y - camY) > renderState.H / renderState.zoom / 2 + L.r
    )
      continue;
    const fl = 0.8 + 0.2 * Math.sin(animT * 7 + L.f);
    const gg = ctx.createRadialGradient(L.x, L.y, 2, L.x, L.y, 60 * fl);
    gg.addColorStop(0, 'rgba(255,190,110,.35)');
    gg.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(L.x, L.y, 60 * fl, 0, TAU);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  ctx.textAlign = 'center';
  for (let i = 0; i < textPool.length; i++) {
    const t = textPool[i];
    if (!t.active) continue;
    ctx.globalAlpha = clamp(t.life, 0, 1);
    ctx.font = t.size + 'px "Special Elite",monospace';
    ctx.fillStyle = '#000';
    ctx.fillText(t.t, t.x + 1.5, t.y + 1.5);
    ctx.fillStyle = t.color;
    ctx.fillText(t.t, t.x, t.y);
    ctx.globalAlpha = 1;
  }

  ctx.setTransform(renderState.dpr, 0, 0, renderState.dpr, 0, 0);
  if (!grainPat) grainPat = ctx.createPattern(grainCv, 'repeat');
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.translate((rnd(-160, 0) | 0), (rnd(-160, 0) | 0));
  ctx.fillStyle = grainPat ;
  ctx.fillRect(-160, -160, renderState.W + 320, renderState.H + 320);
  ctx.restore();

  if (state === 'playing' && !isTouch && !locked()) {
    const mx = mouseX;
    const my = mouseY;
    ctx.strokeStyle = 'rgba(232,217,176,.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(mx, my, 9, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx - 14, my);
    ctx.lineTo(mx - 5, my);
    ctx.moveTo(mx + 5, my);
    ctx.lineTo(mx + 14, my);
    ctx.moveTo(mx, my - 14);
    ctx.lineTo(mx, my - 5);
    ctx.moveTo(mx, my + 5);
    ctx.lineTo(mx, my + 14);
    ctx.stroke();
    ctx.fillStyle = '#c9a24b';
    ctx.beginPath();
    ctx.arc(mx, my, 1.6, 0, TAU);
    ctx.fill();
  }
}

export let shakeEnabled = true;
try {
  shakeEnabled = localStorage.getItem('drShake') !== '0';
} catch (e) {}

export function setShakeEnabled(val         )       {
  shakeEnabled = val;
  try {
    localStorage.setItem('drShake', val ? '1' : '0');
  } catch (e) {}
}

/**
 * Добавляет силе текущей тряски экрана дополнительное значение
 */
export function addShake(v        )       {
  if (!shakeEnabled) return;
  setShake(Math.min(14, shake + v));
}

/**
 * Спавнит визуальную частицу (гильза, искра, дым, вспышка) с заданными параметрами
 */
export function addPart(
  x        ,
  y        ,
  vx        ,
  vy        ,
  life        ,
  size        ,
  color         ,
  type         ,
  ang         
)       {
  const p = getPart();
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.life = life;
  p.max = life;
  p.size = size;
  p.color = color || '#fff';
  p.type = type || 'dot';
  p.ang = ang || rnd(0, TAU);
  p.spin = rnd(-8, 8);
}

/**
 * Создает всплывающий текст с уроном или статусной надписью над объектом
 */
export function addText(x        , y        , t        , color         , size         )       {
  const txt = getText();
  txt.x = x;
  txt.y = y;
  txt.t = t;
  txt.color = color || '#fff';
  txt.size = size || 14;
  txt.life = 1;
}

/**
 * Рисует постоянное пятно крови на карте декалей под объектом
 */
export function stampBlood(x        , y        , r        )       {
  for (let i = 0; i < 6; i++) {
    dctx.fillStyle = 'rgba(90,14,18,' + rnd(0.25, 0.5) + ')';
    dctx.beginPath();
    dctx.arc(x + rnd(-r, r), y + rnd(-r, r), rnd(3, r * 0.8), 0, TAU);
    dctx.fill();
  }
}
