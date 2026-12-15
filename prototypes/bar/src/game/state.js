                                                                         
import { WORLD_W, WORLD_H, MW, MH, TS, clamp } from '../utils/math.js';
import { solid } from '../data/enemies.js';

// ==========================================
// ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ И СОСТОЯНИЕ ИГРЫ
// ==========================================

export let state            = 'menu';

/** Устанавливает текущее экранное состояние игры (menu, playing, gameover и т.д.) */
export function setState(s           )       {
  state = s;
}

export const player         = {
  x: 0,
  y: 0,
  r: 13,
  ang: 0,
  hp: 100,
  maxHp: 100,
  dashEnergy: 100,
  maxDashEnergy: 100,
  dashRegenDelay: 0,
  wepIdx: 0,
  unlocked: [true, false, false],
  mags: [8, 30, 6],
  reserves: [48, 0, 0],
  boostT: 0,
  reloadT: 0,
  maxReloadT: 0,
  fireCd: 0,
  flash: 0,
  vx: 0,
  vy: 0,
  inv: 0,
  dashT: 0,
  dashCd: 0,
  dashX: 0,
  dashY: 0,
  bob: 0,
  stats: {
    dmgMult: 1.0,
    fireRateMult: 1.0,
    moveSpeedMult: 1.0,
    critChance: 0.05,
    pierce: 0,
    ricochet: false,
    reloadMult: 1.0,
    dashCdMult: 1.0,
  },
  actives: ['', ''],
  activeCds: [0, 0],
  activeEffects: { slowMoT: 0, shieldT: 0, rageT: 0 },
  grenades: 0,
  maxGrenades: 5,
};

export let mission = 1;
/** Устанавливает номер текущей миссии */
export function setMission(v        )       { mission = v; }

export let isVictory = false;
/** Устанавливает флаг завершения миссии победой */
export function setIsVictory(v         )       { isVictory = v; }

export let camX = WORLD_W / 2;
export let camY = WORLD_H / 2;
/** Устанавливает координату X камеры */
export function setCamX(v        )       { camX = v; }
/** Устанавливает координату Y камеры */
export function setCamY(v        )       { camY = v; }

export let shake = 0;
export let shakeX = 0;
export let shakeY = 0;
/** Задает интенсивность тряски экрана */
export function setShake(v        )       { shake = v; }
/** Устанавливает смещение тряски по X */
export function setShakeX(v        )       { shakeX = v; }
/** Устанавливает смещение тряски по Y */
export function setShakeY(v        )       { shakeY = v; }

export let hitStop = 0;
/** Задает время заморозки кадров (HitStop) при сильных ударах или взрывах */
export function setHitStop(v        )       { hitStop = v; }

export let score = 0;
/** Задает значение текущих очков */
export function setScore(v        )       { score = v; }
/** Прибавляет очки к текущему счету игрока */
export function addScore(v        )       { score += v; }

export let dispScore = 0;
/** Устанавливает отображаемое плавно анимированное значение очков */
export function setDispScore(v        )       { dispScore = v; }

export let best = 0;
/** Устанавливает рекордное значение очков */
export function setBest(v        )       { best = v; }

export let combo = 0;
/** Задает значение серии убийств (комбо) */
export function setCombo(v        )       { combo = v; }
/** Увеличивает счетчик комбо на 1 */
export function incCombo()       { combo++; }

export let comboT = 0;
/** Устанавливает оставшееся время действия текущего комбо */
export function setComboT(v        )       { comboT = v; }

export let kills = 0;
/** Задает общее количество уничтоженных врагов */
export function setKills(v        )       { kills = v; }
/** Увеличивает счетчик убийств на 1 */
export function incKills()       { kills++; }

export let shotsFired = 0;
/** Устанавливает общее количество произведенных выстрелов */
export function setShotsFired(v        )       { shotsFired = v; }
/** Увеличивает счетчик произведенных выстрелов на 1 */
export function incShotsFired()       { shotsFired++; }

export let shotsHit = 0;
/** Устанавливает количество точных попаданий по врагам */
export function setShotsHit(v        )       { shotsHit = v; }
/** Увеличивает счетчик точных попаданий на 1 */
export function incShotsHit()       { shotsHit++; }

export let wave = 0;
/** Устанавливает номер текущей волны */
export function setWave(v        )       { wave = v; }

export let toSpawn = 0;
/** Устанавливает число врагов, которых осталось заспавнить в текущей волне */
export function setToSpawn(v        )       { toSpawn = v; }
/** Уменьшает число остающихся для спавна врагов на 1 */
export function decToSpawn()       { toSpawn--; }

export let spawnIv = 1;
/** Устанавливает интервал спавна врагов (в секундах) */
export function setSpawnIv(v        )       { spawnIv = v; }

export let spawnT = 0;
/** Устанавливает таймер до следующего спавна врага */
export function setSpawnT(v        )       { spawnT = v; }

export let queue           = [];
/** Задает очередь типов врагов для появления в волне */
export function setQueue(q          )       { queue = q; }

export let waveClear = false;
/** Устанавливает флаг зачистки текущей волны */
export function setWaveClear(v         )       { waveClear = v; }

export let clearT = 0;
/** Устанавливает таймер паузы после завершения волны */
export function setClearT(v        )       { clearT = v; }

export let dieT = 0;
/** Устанавливает таймер анимации гибели игрока */
export function setDieT(v        )       { dieT = v; }

export let animT = 0;
/** Устанавливает счетчик глобального времени анимаций */
export function setAnimT(v        )       { animT = v; }
/** Добавляет дельту времени к глобальному таймеру анимаций */
export function addAnimT(v        )       { animT += v; }

export const flowDist = new Int32Array(MW * MH);
export const flowDirX = new Float32Array(MW * MH);
export const flowDirY = new Float32Array(MW * MH);

export let flowTimer = 0;
/** Устанавливает таймер обновления векторов поиска пути (Flow Field) */
export function setFlowTimer(v        )       { flowTimer = v; }

export let lastPTile = -1;
/** Запоминает тайл карты, на котором последний раз находился игрок */
export function setLastPTile(v        )       { lastPTile = v; }

export let heartT = 0;
/** Устанавливает таймер пульсации индикатора здоровья */
export function setHeartT(v        )       { heartT = v; }

export let menuT = 0;
/** Устанавливает таймер фоновых анимаций главного меню */
export function setMenuT(v        )       { menuT = v; }

/**
 * Рассчитывает векторное поле навигации (Flow Field) методом волнового алгоритма BFS
 * для эффективного поиска пути всеми зомби к позиции игрока через препятствия.
 */
export function computeFlow()       {
  flowDist.fill(-1);
  const pt = clamp(player.y / TS | 0, 0, MH - 1) * MW + clamp(player.x / TS | 0, 0, MW - 1);
  flowDist[pt] = 0;
  const q = [pt];
  let head = 0;
  while (head < q.length) {
    const c = q[head++];
    const cx = c % MW;
    const cy = (c / MW) | 0;
    const d = flowDist[c] + 1;
    if (cx > 0 && !solid(cx - 1, cy) && flowDist[c - 1] < 0) {
      flowDist[c - 1] = d;
      q.push(c - 1);
    }
    if (cx < MW - 1 && !solid(cx + 1, cy) && flowDist[c + 1] < 0) {
      flowDist[c + 1] = d;
      q.push(c + 1);
    }
    if (cy > 0 && !solid(cx, cy - 1) && flowDist[c - MW] < 0) {
      flowDist[c - MW] = d;
      q.push(c - MW);
    }
    if (cy < MH - 1 && !solid(cx, cy + 1) && flowDist[c + MW] < 0) {
      flowDist[c + MW] = d;
      q.push(c + MW);
    }
  }
  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const i = ty * MW + tx;
      let bx = 0;
      let by = 0;
      let bd = flowDist[i];
      if (bd < 0) {
        flowDirX[i] = 0;
        flowDirY[i] = 0;
        continue;
      }
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          const nx = tx + ox;
          const ny = ty + oy;
          if (solid(nx, ny)) continue;
          if (ox && oy && (solid(tx + ox, ty) || solid(tx, ty + oy))) continue;
          const nd = flowDist[ny * MW + nx];
          if (nd >= 0 && nd < bd) {
            bd = nd;
            bx = ox;
            by = oy;
          }
        }
      }
      const l = Math.hypot(bx, by) || 1;
      flowDirX[i] = bx / l;
      flowDirY[i] = by / l;
    }
  }
}

/**
 * Загружает таблицу рекордов и лучших результатов из локального хранилища браузера (localStorage)
 */
export function loadLB()                     {
  try {
    return JSON.parse(localStorage.getItem('drLB') || '[]');
  } catch (e) {
    return [];
  }
}

/**
 * Сохраняет обновленный список лучших результатов в локальное хранилище браузера (localStorage)
 */
export function saveLB(a                    )       {
  try {
    localStorage.setItem('drLB', JSON.stringify(a));
  } catch (e) {
    // Ignore
  }
}

/**
 * Возвращает наивысший рекорд очков, сохраненный в таблице рекордов
 */
export function getBest()         {
  const a = loadLB();
  return a.length ? a[0].s : 0;
}
