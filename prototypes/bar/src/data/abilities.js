                                             
import { player } from '../game/state.js';
import { S } from '../engine/audio.js';
import { addPart, addShake } from '../engine/renderer.js';
import { getGrenade } from '../game/pools.js';
import { rnd } from '../utils/math.js';
import { mouse } from '../engine/input.js';
import { worldFromScreen } from '../game/physics.js';

/**
 * Бросает гранату в направлении курсора мыши или взгляда игрока
 */
export function throwGrenade()       {
  const g = getGrenade();
  const startX = player.x + Math.cos(player.ang) * 16;
  const startY = player.y + Math.sin(player.ang) * 16;

  let targetX = startX + Math.cos(player.ang) * 250;
  let targetY = startY + Math.sin(player.ang) * 250;

  if (mouse) {
    const wm = worldFromScreen(mouse.x, mouse.y);
    const d = Math.hypot(wm.x - startX, wm.y - startY);
    const maxD = 320;
    if (d > 0) {
      const clampedD = Math.min(d, maxD);
      targetX = startX + ((wm.x - startX) / d) * clampedD;
      targetY = startY + ((wm.y - startY) / d) * clampedD;
    }
  }

  const dist = Math.hypot(targetX - startX, targetY - startY);
  const totalLife = Math.max(0.55, dist / 320);

  g.startX = startX;
  g.startY = startY;
  g.x = startX;
  g.y = startY;
  g.z = 0;
  g.targetX = targetX;
  g.targetY = targetY;
  g.totalLife = totalLife;
  g.life = totalLife;
  g.maxZ = Math.min(65, 22 + dist * 0.18);
  g.radius = 95;
  g.damage = 120;
  g.rot = rnd(0, Math.PI * 2);
  g.vx = (targetX - startX) / totalLife;
  g.vy = (targetY - startY) / totalLife;
}

/**
 * Активирует замедление времени
 */
export function triggerTimeSlow()       {
  player.activeEffects.slowMoT = 3.5;
  addShake(4);
  S.bonus();
  for (let i = 0; i < 20; i++) {
    addPart(player.x, player.y, rnd(-150, 150), rnd(-150, 150), rnd(0.4, 0.8), rnd(3, 6), '#5bc0be', 'spark');
  }
}

/**
 * Фиксированный набор активных способностей минимального ядра
 */
export const ABILITIES            = [
  {
    id: 'grenade',
    type: 'active',
    name: 'ФРАГ-ГРАНАТА MK II',
    desc: 'Бросок осколочной гранаты по области (макс. 5 шт. в запасе)',
    icon: './src/assets/images/icon_grenade_1786276041556.jpg',
    rarity: 'редкая',
    cd: 2.0,
    trigger() {
      throwGrenade();
      addShake(2.5);
      S.dodge();
    },
  },
  {
    id: 'time_slow',
    type: 'active',
    name: 'ЗАМЕДЛЕНИЕ ВРЕМЕНИ',
    desc: 'Замедляет всех мертвецов вокруг на 60% на 3.5 секунды',
    icon: './src/assets/images/icon_watch_1786276027902.jpg',
    rarity: 'эпическая',
    cd: 18.0,
    trigger() {
      triggerTimeSlow();
    },
  },
  // Сохраняем алиас slow_mo для совместимости
  {
    id: 'slow_mo',
    type: 'active',
    name: 'ЗАМЕДЛЕНИЕ ВРЕМЕНИ',
    desc: 'Замедляет всех мертвецов вокруг на 60% на 3.5 секунды',
    icon: './src/assets/images/icon_watch_1786276027902.jpg',
    rarity: 'эпическая',
    cd: 18.0,
    trigger() {
      triggerTimeSlow();
    },
  },
];
