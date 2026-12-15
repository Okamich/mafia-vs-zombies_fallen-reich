import {devMode,outgoingDamage} from './dev.js'
                                                   
import {
  player,
  setDieT,
  setState,
  combo,
  setCombo,
  comboT,
  setComboT,
  incKills,
  incShotsHit,
  addScore,
} from './state.js';
import { getBullet, getPickup } from './pools.js';
import { WEAPONS, getEffectiveWeapon } from '../data/weapons.js';
import { S } from '../engine/audio.js';
import { addShake, addPart, addText, stampBlood } from '../engine/renderer.js';
import { flashDmg, updateWeaponButtonsUI, banner } from './ui.js';
import { rnd, TAU } from '../utils/math.js';
import { handleEnemyDrop } from './drops.js';

/**
 * Настройки баланса и регенерации единой шкалы Dash
 */
export const DASH_CONFIG = {
  COST: 33.34, // Расход энергии на один рывок (ровно 3 рывка от 100%)
  SPEED: 480, // Скорость рывка
  DURATION: 0.18, // Длительность рывка (сек)
  BUFFER_CD: 0.22, // Минимальная задержка между последовательными рывками (сек)
  INVULN_TIME: 0.22, // Кадры неуязвимости (сек)
  REGEN_DELAY: 0.9, // Пауза перед стартом восстановления после последнего рывка (сек)
  REGEN_RATE: 16.0, // Скорость восстановления энергии в секунду (~6 сек от 0 до 100%)
};

/**
 * Создает и запускает пулю из точки выстрела с характеристиками текущего оружия игрока
 */
export function spawnBullet(x        , y        , ang        , isCrit          = false)       {
  const b = getBullet();
  const effWep = getEffectiveWeapon(player, player.wepIdx);
  const spd = effWep.speed;

  b.x = x;
  b.y = y;
  b.vx = Math.cos(ang) * spd;
  b.vy = Math.sin(ang) * spd;
  b.damage = Math.round(effWep.damage * player.stats.dmgMult * (isCrit ? 2.0 : 1.0));
  b.life = 1.1;
  b.isCrit = isCrit;
  b.pierceLeft = player.stats.pierce;
  b.bouncesLeft = player.stats.ricochet ? 1 : 0;
}

/**
 * Наносит урон врагу, создаёт всплывающие цифры урона и брызги крови
 */
export function hitEnemy(e       , dmg        , isCrit          = false)       {
  dmg=outgoingDamage(dmg)
  e.hp -= dmg;
  e.flash = 1;
  incShotsHit();
  S.hit();
  const col = isCrit ? '#ff3b2e' : '#e8d9b0';
  addText(e.x + rnd(-8, 8), e.y - 12 + rnd(-6, 6), (isCrit ? 'КРИТ ' : '') + dmg, col, isCrit ? 20 : 13);
  for (let i = 0; i < (isCrit ? 12 : 5); i++) {
    addPart(e.x, e.y, rnd(-90, 90), rnd(-90, 90), rnd(0.2, 0.45), rnd(2, 5), '#8f1d1d', 'blood');
  }
}

/**
 * Обрабатывает уничтожение врага: начисляет очки, увеличивает серийное комбо, оставляет пятна крови и выбивает трофеи
 */
export function killEnemy(e       )       {
  e.dead = true;
  e.active = false;
  incKills();
  const mult = 1 + Math.floor(combo / 5) * 0.2;
  const pts = Math.round(e.pts * mult);
  addScore(pts);
  setCombo(combo + 1);
  setComboT(3.5);

  if (e.type === 'miniboss') {
    banner('ПАЛАЧ ДОНА ПОВЕРЖЕН!');
    addShake(10);
  }

  S.kill();
  addShake(e.type === 'brute' || e.type === 'miniboss' ? 8 : 2.5);
  stampBlood(e.x, e.y, e.r);

  const bloodCount = e.type === 'miniboss' ? 50 : e.type === 'brute' ? 36 : 18;
  for (let i = 0; i < bloodCount; i++) {
    addPart(e.x, e.y, rnd(-180, 180), rnd(-180, 180), rnd(0.3, 0.9), rnd(3, 8), i % 3 ? '#6e1414' : '#3f0b0b', 'blood');
  }

  handleEnemyDrop(e);
}

/**
 * Наносит урон игроку с учётом кадров неуязвимости (i-frames)
 */
export function hurtPlayer(dmg        )       {
  if(devMode)return
  if (player.inv > 0 || (player.activeEffects && player.activeEffects.shieldT > 0)) return;

  const roundedDmg = Math.max(1, Math.round(dmg));
  player.hp -= roundedDmg;
  player.inv = 0.65;
  addShake(8);
  S.hurt();
  flashDmg(0.7);
  for (let i = 0; i < 14; i++) {
    addPart(player.x, player.y, rnd(-140, 140), rnd(-140, 140), rnd(0.3, 0.7), rnd(3, 6), '#a02020', 'blood');
  }
  if (player.hp <= 0) {
    player.hp = 0;
    die();
  }
}

/**
 * Запускает анимацию и состояние гибели персонажа игрока
 */
export function die()       {
  setState('dying');
  setDieT(1.4);
  addShake(14);
  flashDmg(1);
  S.hurt();
  for (let i = 0; i < 40; i++) {
    addPart(player.x, player.y, rnd(-240, 240), rnd(-240, 240), rnd(0.5, 1.2), rnd(4, 9), '#7a1414', 'blood');
  }
}

/**
 * Запускает таймер перезарядки текущего огнестрельного оружия
 */
export function startReload()       {
  if (devMode) return;
  const effWep = getEffectiveWeapon(player, player.wepIdx);
  if (player.mags[player.wepIdx] >= effWep.magSize || player.reloadT > 0) return;
  if (player.reserves[player.wepIdx] <= 0) {
    S.empty();
    banner('НЕТ ПАТРОНОВ В ЗАПАСЕ!');
    return;
  }
  if (player.wepIdx === 2) {
    // Дробовик заряжается по 1 патрону
    const singleShellTime = (effWep.reloadTime / effWep.magSize) * player.stats.reloadMult;
    player.reloadT = singleShellTime;
    player.maxReloadT = singleShellTime;
  } else {
    const total = effWep.reloadTime * player.stats.reloadMult;
    player.reloadT = total;
    player.maxReloadT = total;
  }
  S.reload();
}

/**
 * Переключает выбранное оружие на другой разблокированный слот
 */
export function switchWeapon(idx        )       {
  if (idx < 0 || idx >= WEAPONS.length) return;
  if (!player.unlocked[idx]) {
    S.empty();
    const lockedNames = ['КОЛЬТ 1911', '«ТОММИ-ГАН» (ВОЛНА 2)', 'ДРОБОВИК (ВОЛНА 3)'];
    banner('ОРУЖИЕ ЗАБЛОКИРОВАНО: ' + (lockedNames[idx] || ''));
    return;
  }
  if (player.wepIdx === idx) return;
  player.wepIdx = idx;
  player.reloadT = 0;
  player.maxReloadT = 0;
  S.click();
  updateWeaponButtonsUI();
}

/**
 * Выполняет стремительный рывок уклонения (Dash) с расходом шкалы энергии
 */
export function doDodge()       {
  if (player.dashCd > 0 || player.dashT > 0) return;
  if (!devMode && player.dashEnergy < DASH_CONFIG.COST - 0.5) {
    S.empty();
    return;
  }

  if (!devMode) {
    player.dashEnergy = Math.max(0, player.dashEnergy - DASH_CONFIG.COST);
    player.dashRegenDelay = DASH_CONFIG.REGEN_DELAY;
  }

  let dx = 0;
  let dy = 0;

  if (player.vx !== 0 || player.vy !== 0) {
    const l = Math.hypot(player.vx, player.vy) || 1;
    dx = player.vx / l;
    dy = player.vy / l;
  } else {
    dx = Math.cos(player.ang);
    dy = Math.sin(player.ang);
  }

  player.dashT = DASH_CONFIG.DURATION;
  player.dashCd = DASH_CONFIG.BUFFER_CD;
  player.dashX = dx;
  player.dashY = dy;
  player.inv = DASH_CONFIG.INVULN_TIME;

  S.dodge();
  for (let i = 0; i < 10; i++) {
    addPart(
      player.x + rnd(-8, 8),
      player.y + rnd(-8, 8),
      -dx * rnd(40, 120),
      -dy * rnd(40, 120),
      rnd(0.2, 0.4),
      rnd(3, 6),
      '#c9a24b',
      'smoke'
    );
  }
}

/**
 * Создаёт подбираемый трофей (выпадающий предмет) на поле боя
 */
export function spawnPickup(
  x        ,
  y        ,
  type        ,
  extra                                                                      = {}
)       {
  const pk = getPickup();
  pk.x = x;
  pk.y = y;
  pk.type = type;
  pk.wepIdx = extra.wepIdx || 0;
  pk.rarity = extra.rarity || 'common';
  pk.label = extra.label || '';
  pk.icon = extra.icon || '';
  pk.life = 25;
  pk.anim = rnd(0, TAU);
}
