import { SPAWNS, ETYPES, solid } from '../data/enemies.js';
import {
  wave,
  setWave,
  toSpawn,
  setToSpawn,
  spawnIv,
  setSpawnIv,
  spawnT,
  setSpawnT,
  queue,
  setQueue,
  waveClear,
  setWaveClear,
  clearT,
  setClearT,
  kills,
  player,
} from './state.js';
import { getEnemy, getPortal } from './pools.js';
import { S } from '../engine/audio.js';
import { banner } from './ui.js';
import { rnd, TS } from '../utils/math.js';

/**
 * Выбирает наиболее подходящую безопасную точку спавна врагов на удалении от игрока
 * или циклическую точку по периметру при атаке орды со всех сторон
 */
export function pickSpawn(forceIndex         )                           {
  if (typeof forceIndex === 'number' && SPAWNS.length > 0) {
    const sp = SPAWNS[Math.abs(forceIndex) % SPAWNS.length];
    return { x: sp.x + rnd(-16, 16), y: sp.y + rnd(-16, 16) };
  }

  const minDistance = 200;
  const candidateSpawns = SPAWNS.filter((s) => {
    const d = Math.hypot(s.x - player.x, s.y - player.y);
    return d > minDistance;
  });
  const sp = candidateSpawns.length ? candidateSpawns[(Math.random() * candidateSpawns.length) | 0] : SPAWNS[0];
  return { x: sp.x + rnd(-16, 16), y: sp.y + rnd(-16, 16) };
}

/**
 * Создает врага через кровавый портал спавна с учётом текущей волны и шанса элитности
 */
export function spawnFromPortal(sp                          , type        , entering = true) {
  const cfg = ETYPES[type] || ETYPES.grunt;
  const e = getEnemy();
  e.type = type;
  e.isElite = wave >= 4 && Math.random() < 0.18;
  const isElite = e.isElite;

  e.x = sp.x;
  e.y = sp.y;
  e.r = cfg.r * (isElite ? 1.25 : 1.0);

  const hpScale = 1 + (wave - 1) * 0.18;
  e.hp = Math.round(cfg.hp * hpScale * (isElite ? 1.8 : 1.0));
  e.maxhp = e.hp;

  const spdScale = 1 + (wave - 1) * 0.04;
  e.speed = cfg.speed * spdScale * (isElite ? 1.12 : 1.0);
  e.dmg = Math.round(cfg.dmg * (1 + (wave - 1) * 0.1) * (isElite ? 1.3 : 1.0));
  e.pts = Math.round(cfg.pts * (isElite ? 2.0 : 1.0));

  e.coat = isElite ? '#ffb703' : cfg.coat;
  e.skin = cfg.skin;

  e.ang = rnd(0, Math.PI * 2);
  e.anim = rnd(0, 10);
  e.flash = 0;
  e.atkCd = 0;
  e.spawn = 0.35;
  e.amb = false;
  e.tx = (sp.x / TS) | 0;
  e.ty = (sp.y / TS) | 0;
  e.wt = rnd(1, 3);
  e.dead = false;

  if(!entering){ e.spawn=0; e.ang=0; return e }
  const pt = getPortal();
  pt.x = sp.x;
  pt.y = sp.y;
  pt.t = 0.8;
  pt.type = type;

  S.growl();
  return e;
}

/**
 * Перемешивает массив в случайном порядке
 */
function shuffle   (array     )      {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Инициализирует волну битвы согласно новому боевому плану:
 * 1) Только обычные зомби (Кольт)
 * 2) Больше зомби + быстрые (1/5) (Томми-ган + Замедление времени)
 * 3) Больше зомби + мини-босс толстый зомби (Дробовик + Гранаты)
 * 4) Больше зомби: обычные, быстрые (1/10 обычных), толстые (1/5 обычных)
 * 5) Финал: орда зомби со всех сторон
 */
export function startWave(w        )       {
  setWave(w);
  const q           = [];
  let iv = 1.0;

  if (w === 1) {
    // 1 волна: только обычные зомби
    const count = 10;
    for (let i = 0; i < count; i++) q.push('grunt');
    iv = 1.15;
    banner('ВОЛНА 1 · ОБЫЧНЫЕ ЗОМБИ (КОЛЬТ .45)');
  } else if (w === 2) {
    // 2 волна: больше зомби (20), быстрые зомби составляют 1/5 (4 быстрых, 16 обычных)
    const runnersCount = 4;
    const gruntsCount = 16;
    for (let i = 0; i < runnersCount; i++) q.push('runner');
    for (let i = 0; i < gruntsCount; i++) q.push('grunt');
    shuffle(q);
    iv = 0.88;
    banner('ВОЛНА 2 · БЫСТРЫЕ ЗОМБИ [1/5]');
  } else if (w === 3) {
    // 3 волна: больше зомби (26), появляется мини-босс - толстый зомби!
    const gruntsCount = 20;
    const runnersCount = 5;
    for (let i = 0; i < gruntsCount; i++) q.push('grunt');
    for (let i = 0; i < runnersCount; i++) q.push('runner');
    shuffle(q);
    // Мини-босс появляется в середине волны для драматического напряжения
    q.splice(Math.floor(q.length / 2), 0, 'miniboss');
    iv = 0.78;
    banner('⚠️ ВОЛНА 3 · МИНИ-БОСС: ТОЛСТЯК-ПАЛАЧ');
  } else if (w === 4) {
    // 4 волна: становится больше зомби:
    // обычные (30), быстрые (1/10 от обычных = 3), толстые (1/5 от обычных = 6)
    const gruntsCount = 30;
    const runnersCount = 3;
    const brutesCount = 6;
    for (let i = 0; i < gruntsCount; i++) q.push('grunt');
    for (let i = 0; i < runnersCount; i++) q.push('runner');
    for (let i = 0; i < brutesCount; i++) q.push('brute');
    shuffle(q);
    iv = 0.65;
    banner('ВОЛНА 4 · НАПЛЫВ: ТОЛСТЯКИ [1/5] И БЕГУНЫ [1/10]');
  } else if (w >= 5) {
    // 5 волна: ФИНАЛ — орда зомби со всех сторон!
    const gruntsCount = 30;
    const runnersCount = 12;
    const brutesCount = 8;
    for (let i = 0; i < gruntsCount; i++) q.push('grunt');
    for (let i = 0; i < runnersCount; i++) q.push('runner');
    for (let i = 0; i < brutesCount; i++) q.push('brute');
    shuffle(q);
    // Два финальных элитных мини-босса в составе финальной орды
    q.splice(12, 0, 'miniboss');
    q.splice(35, 0, 'miniboss');
    iv = 0.38;
    banner('🔥 ФИНАЛ: ОРДА СО ВСЕХ СТОРОН!');
  }

  setToSpawn(q.length);
  setSpawnIv(iv);
  setSpawnT(0.4);
  setQueue(q);
  setWaveClear(false);
  setClearT(0);
  S.wave();
}
