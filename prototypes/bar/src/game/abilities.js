import {outgoingDamage} from './dev.js'
import { player } from './state.js';
import { ABILITIES } from '../data/abilities.js';
import { updateSkillButtonsUI, banner } from './ui.js';
import { S } from '../engine/audio.js';
import { addPart, addText, addShake } from '../engine/renderer.js';
import { grenadePool, enemyPool } from './pools.js';
import { rnd } from '../utils/math.js';

/**
 * Активирует способность из указанного слота [0 - Q (Граната), 1 - E (Замедление времени)]
 */
export function useActiveSkill(slotIdx        )       {
  const skillId = player.actives[slotIdx];
  if (!skillId) {
    S.empty();
    const lockedMsg = slotIdx === 0 ? 'ГРАНАТЫ [Q] РАЗБЛОКИРУЮТСЯ НА 3 ВОЛНЕ!' : 'ЗАМЕДЛЕНИЕ [E] РАЗБЛОКИРУЕТСЯ НА 2 ВОЛНЕ!';
    banner(lockedMsg);
    return;
  }

  // Проверка запаса гранат (ограничены максимум 5 шт.)
  if (skillId === 'grenade') {
    if ((player.grenades ?? 0) <= 0) {
      S.empty();
      banner('НЕТ ГРАНАТ! (0/5) ИЩИТЕ В ТРОФЕЯХ С ВРАГОВ');
      return;
    }
  }

  if (player.activeCds[slotIdx] > 0) {
    S.empty();
    return;
  }

  const skill = ABILITIES.find((a) => a.id === skillId);
  if (!skill) return;

  if (skillId === 'grenade') {
    player.grenades = Math.max(0, (player.grenades ?? 0) - 1);
  }

  if (skill.trigger) skill.trigger();
  player.activeCds[slotIdx] = skill.cd || 2.0;
  updateSkillButtonsUI();
}

/**
 * Обновляет кулдауны способностей, эффект Slow-Mo и полет гранат
 */
export function updateAbilitiesAndEffects(dt        )       {
  // Update cooldowns
  for (let i = 0; i < 2; i++) {
    if (player.activeCds[i] > 0) {
      player.activeCds[i] = Math.max(0, player.activeCds[i] - dt);
    }
  }

  // Update active slow-mo
  if (player.activeEffects && player.activeEffects.slowMoT > 0) {
    player.activeEffects.slowMoT = Math.max(0, player.activeEffects.slowMoT - dt);
  }

  // Update grenades flight
  const timeStep = player.activeEffects && player.activeEffects.slowMoT > 0 ? dt * 0.4 : dt;
  for (let i = 0; i < grenadePool.length; i++) {
    const g = grenadePool[i];
    if (!g.active) continue;
    g.life -= timeStep;
    const total = g.totalLife || 0.85;
    const progress = Math.max(0, Math.min(1, 1 - g.life / total));

    g.x = g.startX + (g.targetX - g.startX) * progress;
    g.y = g.startY + (g.targetY - g.startY) * progress;
    g.z = Math.sin(progress * Math.PI) * (g.maxZ || 45);
    g.rot = (g.rot || 0) + timeStep * 12;

    // Sparks and smoke in air from grenade altitude
    addPart(g.x, g.y - g.z, rnd(-15, 15), rnd(-15, 15), rnd(0.15, 0.35), rnd(2, 4), '#ffb703', 'spark');
    if (Math.random() < 0.35) {
      addPart(g.x, g.y - g.z, rnd(-6, 6), rnd(-6, 6), rnd(0.2, 0.4), rnd(3, 5), 'rgba(80,80,80,0.4)', 'smoke');
    }

    if (g.life <= 0) {
      g.active = false;
      g.x = g.targetX;
      g.y = g.targetY;
      g.z = 0;
      explodeGrenade(g);
    }
  }
}

function explodeGrenade(g                                                          )       {
  addShake(8);
  S.kill();
  for (let i = 0; i < 32; i++) {
    addPart(g.x, g.y, rnd(-220, 220), rnd(-220, 220), rnd(0.4, 0.8), rnd(3, 7), i % 2 === 0 ? '#e0584a' : '#c9a24b', 'spark');
    addPart(g.x, g.y, rnd(-100, 100), rnd(-100, 100), rnd(0.5, 1.0), rnd(4, 8), '#333', 'smoke');
  }
  addText(g.x, g.y - 10, 'БАМ!', '#e0584a', 22);

  for (let j = 0; j < enemyPool.length; j++) {
    const e = enemyPool[j];
    if (!e.active || e.dead) continue;
    const d = Math.hypot(e.x - g.x, e.y - g.y);
    if (d < g.radius + e.r) {
      const dmg = Math.round(g.damage * player.stats.dmgMult * (1 - (d / (g.radius + e.r)) * 0.4));
      e.hp -= outgoingDamage(dmg);
      e.flash = 1;
      const kb = e.type === 'brute' ? 2 : 6;
      e.x += ((e.x - g.x) / (d || 1)) * kb;
      e.y += ((e.y - g.y) / (d || 1)) * kb;
      if (e.hp <= 0) {
        e.dead = true;
        e.active = false;
        S.kill();
      }
    }
  }
}
