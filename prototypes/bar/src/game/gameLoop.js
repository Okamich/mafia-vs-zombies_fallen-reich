import {selectMap,inAlley,locked,arrived,travelling,leaveAlley,tickAlley} from './alley.js'
import {prerenderMap} from '../engine/renderer.js'
import {createCampaign} from './campaign.js'
import {devMode} from './dev.js'
export function skipLevel(){
  if(!devMode||travelling())return
  if(state==='paused')resumeGame()
  if(state!=='playing')return
  if(inAlley)leaveAlley()
  else if(mission===1){
    setWave(5);setWaveClear(false);setClearT(0)
    $('banner')?.classList.remove('show')
    showVictoryScreen()
  }
}
export let campaign=createCampaign()
export function beginCampaign(id='alley'){
  campaign=createCampaign(id)
  if(id==='alley'||id==='bar')startGame(id==='bar'?1:0)
}
export function retryScene(){
  if(state==='menu')return beginCampaign()
  campaign.retry(campaign.current)
  startGame(mission)
}
import {
  state,
  setState,
  player,
  camX,
  setCamX,
  camY,
  setCamY,
  shake,
  setShake,
  shakeX,
  setShakeX,
  shakeY,
  setShakeY,
  hitStop,
  setHitStop,
  score,
  setScore,
  dispScore,
  setDispScore,
  best,
  setBest,
  combo,
  setCombo,
  comboT,
  setComboT,
  kills,
  setKills,
  shotsFired,
  setShotsFired,
  incShotsFired,
  shotsHit,
  setShotsHit,
  wave,
  setWave,
  toSpawn,
  setToSpawn,
  spawnIv,
  spawnT,
  setSpawnT,
  queue,
  setQueue,
  waveClear,
  setWaveClear,
  clearT,
  setClearT,
  dieT,
  setDieT,
  addAnimT,
  computeFlow,
  lastPTile,
  setLastPTile,
  heartT,
  setHeartT,
  menuT,
  setMenuT,
  loadLB,
  saveLB,
  getBest,
  flowDirX,
  flowDirY,
  mission,
  setMission,
  isVictory,
  setIsVictory,
} from './state.js';
import {
  bulletPool,
  enemyPool,
  partPool,
  textPool,
  portalPool,
  pickupPool,
  ghostPool,
  clearAllPools,
  getGhost,
} from './pools.js';
import { WEAPONS, getEffectiveWeapon, getPlayerSpeedMultiplier } from '../data/weapons.js';
import { S } from '../engine/audio.js';
import { keys, mouse } from '../engine/input.js';
import {
  render,
  addShake,
  addPart,
  addText,
  hasLOS,
  dctx,
} from '../engine/renderer.js';
import { moveEntity, worldFromScreen } from './physics.js';
import {
  banner,
  renderLB,
  updateHUD,
  updateWeaponButtonsUI,
  updateSkillButtonsUI,
  showOv,
  resetHUDCache,
  $,
} from './ui.js';
import {
  spawnBullet,
  hitEnemy,
  killEnemy,
  hurtPlayer,
  startReload,
  switchWeapon,
  DASH_CONFIG,
} from './combat.js';
import { startWave, pickSpawn, spawnFromPortal } from './waveManager.js';
import { updateAbilitiesAndEffects } from './abilities.js';
import { WORLD_W, WORLD_H, TS, MW, MH, clamp, rnd, roman, TAU } from '../utils/math.js';
import { solid, ETYPES } from '../data/enemies.js';

let triggerReleased = true;
let holdFireTime = 0;

/**
 * Обновляет позицию, поворот, кулдауны, перезарядку и управление персонажем игрока на ПК
 */
export function updatePlayer(dt        )       {
  const p = player;
  if (devMode) {
    p.hp = p.maxHp;
    p.dashEnergy = p.maxDashEnergy;
    p.dashRegenDelay = 0;
  }
  p.inv = Math.max(0, p.inv - dt);
  p.boostT = Math.max(0, p.boostT - dt);
  p.flash = Math.max(0, p.flash - dt * 20);

  // Регенерация шкалы энергии Dash (с задержкой после последнего рывка)
  if (p.dashRegenDelay > 0) {
    p.dashRegenDelay = Math.max(0, p.dashRegenDelay - dt);
  } else if (p.dashEnergy < p.maxDashEnergy) {
    p.dashEnergy = Math.min(p.maxDashEnergy, p.dashEnergy + DASH_CONFIG.REGEN_RATE * dt);
  }

  if (p.dashCd > 0) p.dashCd -= dt;

  if (p.dashT > 0) {
    p.dashT -= dt;
    moveEntity(p, p.dashX * DASH_CONFIG.SPEED * dt, p.dashY * DASH_CONFIG.SPEED * dt);
    if (Math.random() < 0.6) {
      const g = getGhost();
      g.x = p.x;
      g.y = p.y;
      g.a = p.ang;
      g.t = 0.18;
    }
  } else {
    // Движение клавиатурой (WASD / стрелки)
    let mx = 0;
    let my = 0;
    if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) my += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

    const l = Math.hypot(mx, my);
    if (l > 0) {
      mx /= l;
      my /= l;
    }

    const spdMult = getPlayerSpeedMultiplier(p) * (p.boostT > 0 ? 1.3 : 1.0);
    const spd = 185 * spdMult;
    p.vx = mx * spd;
    p.vy = my * spd;
    moveEntity(p, p.vx * dt, p.vy * dt);

    if (mx || my) p.bob += dt * 11;
    else p.bob = 0;
  }

  // Прицеливание курсором мыши
  if (mouse) {
    const w = worldFromScreen(mouse.x, mouse.y);
    p.ang = Math.atan2(w.y - p.y, w.x - p.x);
  }

  p.fireCd = Math.max(0, p.fireCd - dt);
  const rawWantFire = mouse.down && !locked();

  if (rawWantFire) {
    holdFireTime += dt;
  } else {
    holdFireTime = 0;
    triggerReleased = true;
  }

  const isSlamFire = p.wepIdx === 2 && rawWantFire && (holdFireTime >= 0.20 || !triggerReleased);
  const effWep = getEffectiveWeapon(p, p.wepIdx);

  // Перезарядка
  if (p.reloadT > 0) {
    if (p.wepIdx === 2 && rawWantFire && p.mags[2] > 0) {
      p.reloadT = 0;
      p.maxReloadT = 0;
    } else {
      p.reloadT -= dt;
      if (p.reloadT <= 0) {
        if (p.wepIdx === 2) {
          p.mags[2]++;
          p.reserves[2]--;
          S.reload();
          const cur = p.mags[2];
          const needMore = cur < effWep.magSize && p.reserves[2] > 0;
          if (needMore && !rawWantFire) {
            const singleShellTime = (effWep.reloadTime / effWep.magSize) * p.stats.reloadMult;
            p.reloadT = singleShellTime;
            p.maxReloadT = singleShellTime;
          } else {
            p.reloadT = 0;
            p.maxReloadT = 0;
          }
        } else {
          p.reloadT = 0;
          p.maxReloadT = 0;
          const cur = p.mags[p.wepIdx];
          const need = effWep.magSize - cur;
          const take = Math.min(need, p.reserves[p.wepIdx]);
          p.mags[p.wepIdx] += take;
          p.reserves[p.wepIdx] -= take;
          S.reload();
        }
      }
    }
  }

  const wantFire = rawWantFire && (devMode || effWep.auto !== false || triggerReleased);

  if (wantFire && p.fireCd <= 0 && p.dashT <= 0) {
    triggerReleased = false;
    if (p.reloadT > 0) {
      // Идет перезарядка
    } else if (!devMode && p.mags[p.wepIdx] <= 0) {
      startReload();
    } else {
      if (!devMode) p.mags[p.wepIdx]--;
      p.fireCd = effWep.fireRate / p.stats.fireRateMult;
      p.flash = 1;
      incShotsFired();

      if (effWep.id === 'pistol') S.shootPistol();
      else if (effWep.id === 'tommy') S.shootTommy();
      else S.shootShotgun();

      addShake(effWep.recoil * 1.8);

      const isCrit = Math.random() < p.stats.critChance;
      for (let i = 0; i < effWep.pellets; i++) {
        const spread = (Math.random() - 0.5) * effWep.spread * 2;
        const bx = p.x + Math.cos(p.ang) * 16;
        const by = p.y + Math.sin(p.ang) * 16;
        spawnBullet(bx, by, p.ang + spread, isCrit);
      }

      for (let i = 0; i < 3; i++) {
        const sa = p.ang + Math.PI * 0.5 + (Math.random() - 0.5) * 0.8;
        addPart(p.x, p.y, Math.cos(sa) * rnd(40, 90), Math.sin(sa) * rnd(40, 90), rnd(0.3, 0.6), 3, '#c9a24b', 'shell');
      }

      p.ang += (Math.random() - 0.5) * 0.04;
    }
  }

  const curTile = clamp(p.y / TS | 0, 0, MH - 1) * MW + clamp(p.x / TS | 0, 0, MW - 1);
  if (curTile !== lastPTile) {
    setLastPTile(curTile);
    computeFlow();
  }

  if (p.hp < 28) {
    setHeartT(heartT + dt);
    if (heartT > 0.6) {
      setHeartT(0);
      S.heart();
    }
  }
}

/**
 * Вычисляет перемещение, навигацию (Flow Field), столкновения и атаки всех зомби
 */
export function updateEnemies(dt        )       {
  const timeStep = player.activeEffects && player.activeEffects.slowMoT > 0 ? dt * 0.4 : dt;

  for (let i = 0; i < enemyPool.length; i++) {
    const e = enemyPool[i];
    if (!e.active || e.dead) continue;

    if (e.spawn > 0) {
      e.spawn -= timeStep;
      continue;
    }

    e.flash = Math.max(0, e.flash - dt * 8);
    e.atkCd = Math.max(0, e.atkCd - timeStep);

    const dPlayer = Math.hypot(player.x - e.x, player.y - e.y);

    if (hasLOS(e.x, e.y, player.x, player.y)) {
      e.amb = true;
      e.ang = Math.atan2(player.y - e.y, player.x - e.x);
    }

    let dirX = 0;
    let dirY = 0;

    if (e.amb) {
      const ex = clamp((e.x / TS) | 0, 0, MW - 1);
      const ey = clamp((e.y / TS) | 0, 0, MH - 1);
      const idx = ey * MW + ex;
      dirX = flowDirX[idx];
      dirY = flowDirY[idx];

      if (!dirX && !dirY && dPlayer > 1) {
        dirX = (player.x - e.x) / dPlayer;
        dirY = (player.y - e.y) / dPlayer;
      }
    } else {
      e.wt -= timeStep;
      if (e.wt <= 0) {
        e.wt = rnd(2, 5);
        e.tx = clamp(((e.x + rnd(-120, 120)) / TS) | 0, 1, MW - 2);
        e.ty = clamp(((e.y + rnd(-120, 120)) / TS) | 0, 1, MH - 2);
      }
      const targetX = e.tx * TS + TS / 2;
      const targetY = e.ty * TS + TS / 2;
      const dtg = Math.hypot(targetX - e.x, targetY - e.y);
      if (dtg > 4) {
        dirX = (targetX - e.x) / dtg;
        dirY = (targetY - e.y) / dtg;
      }
    }

    if (dirX !== 0 || dirY !== 0) {
      e.ang = Math.atan2(dirY, dirX);
      e.anim += timeStep * 8;
      moveEntity(e, dirX * e.speed * timeStep, dirY * e.speed * timeStep);
    }

    // Разделение скоплений зомби
    for (let j = i + 1; j < enemyPool.length; j++) {
      const e2 = enemyPool[j];
      if (!e2.active || e2.dead || e2.spawn > 0) continue;
      const dx = e2.x - e.x;
      const dy = e2.y - e.y;
      const d2 = dx * dx + dy * dy;
      const minDist = e.r + e2.r;
      if (d2 < minDist * minDist && d2 > 0.001) {
        const d = Math.sqrt(d2);
        const overlap = (minDist - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        e.x -= nx * overlap;
        e.y -= ny * overlap;
        e2.x += nx * overlap;
        e2.y += ny * overlap;
      }
    }

    if (dPlayer < e.r + player.r + 2 && e.atkCd <= 0 && state === 'playing') {
      e.atkCd = 0.8;
      hurtPlayer(e.dmg);
    }

    if (e.hp <= 0) {
      killEnemy(e);
    }
  }
}

/**
 * Обрабатывает полет пуль, рикошеты от стен и попадания по врагам
 */
export function updateBullets(dt        )       {
  const timeStep = player.activeEffects && player.activeEffects.slowMoT > 0 ? dt * 0.4 : dt;

  for (let i = 0; i < bulletPool.length; i++) {
    const b = bulletPool[i];
    if (!b.active) continue;

    b.life -= dt;
    if (b.life <= 0) {
      b.active = false;
      continue;
    }

    const nx = b.x + b.vx * timeStep;
    const ny = b.y + b.vy * timeStep;

    const tx = (nx / TS) | 0;
    const ty = (ny / TS) | 0;

    if (solid(tx, ty)) {
      if (b.bouncesLeft > 0) {
        b.bouncesLeft--;
        const otx = (b.x / TS) | 0;
        const oty = (b.y / TS) | 0;
        if (otx !== tx) b.vx = -b.vx;
        if (oty !== ty) b.vy = -b.vy;
        b.x += b.vx * timeStep;
        b.y += b.vy * timeStep;
        for (let k = 0; k < 4; k++) {
          addPart(b.x, b.y, rnd(-60, 60), rnd(-60, 60), rnd(0.1, 0.3), rnd(2, 4), '#ffe9a8', 'spark');
        }
        continue;
      }

      b.active = false;
      for (let k = 0; k < 6; k++) {
        addPart(nx, ny, rnd(-80, 80), rnd(-80, 80), rnd(0.1, 0.3), rnd(2, 4), '#c9a24b', 'spark');
      }
      continue;
    }

    b.x = nx;
    b.y = ny;

    for (let j = 0; j < enemyPool.length; j++) {
      const e = enemyPool[j];
      if (!e.active || e.dead || e.spawn > 0) continue;
      const d = Math.hypot(e.x - b.x, e.y - b.y);
      if (d < e.r + 4) {
        hitEnemy(e, b.damage, b.isCrit);
        const kb = e.type === 'brute' ? 1.5 : 4;
        e.x += (b.vx / Math.hypot(b.vx, b.vy)) * kb;
        e.y += (b.vy / Math.hypot(b.vx, b.vy)) * kb;

        if (b.pierceLeft > 0) {
          b.pierceLeft--;
        } else {
          b.active = false;
          break;
        }
      }
    }
  }
}

/**
 * Проверяет подбор аптечек и патронов игроком
 */
export function updatePickups(dt        )       {
  for (let i = 0; i < pickupPool.length; i++) {
    const pk = pickupPool[i];
    if (!pk.active) continue;

    pk.life -= dt;
    pk.anim += dt * 3;

    if (pk.life <= 0) {
      pk.active = false;
      continue;
    }

    const d = Math.hypot(player.x - pk.x, player.y - pk.y);
    if (d < 36 && state === 'playing') {
      if (pk.type === 'grenade' && (player.grenades ?? 0) >= (player.maxGrenades ?? 5)) {
        // Запас гранат полон (максимум 5 шт.), трофей остается на земле
        continue;
      }

      pk.active = false;
      S.pickup();
      addShake(2);

      if (pk.type === 'heal') {
        player.hp = Math.min(player.maxHp, player.hp + 35);
        addText(player.x, player.y - 20, '+35 HP', '#43aa8b', 16);
        banner('ПОДОБРАНА АПТЕЧКА (+35 HP)');
      } else if (pk.type === 'grenade') {
        const maxGr = player.maxGrenades ?? 5;
        player.grenades = Math.min(maxGr, (player.grenades ?? 0) + 1);
        addText(player.x, player.y - 20, `+1 ГРАНАТА (${player.grenades}/${maxGr})`, '#e0584a', 16);
        banner(`ПОДОБРАНА ГРАНАТА (${player.grenades}/${maxGr})`);
        updateSkillButtonsUI();
      } else if (pk.type === 'ammo_pistol') {
        player.reserves[0] = Math.min(80, player.reserves[0] + 16);
        addText(player.x, player.y - 20, '+ПАТРОНЫ (КОЛЬТ)', '#ffd166', 16);
        banner('ПОДОБРАНЫ ПАТРОНЫ (КОЛЬТ .45)');
      } else if (pk.type === 'ammo' || pk.type === 'ammo_tommy') {
        player.reserves[1] = Math.min(300, player.reserves[1] + 60);
        addText(player.x, player.y - 20, '+ПАТРОНЫ (ТОММИ)', '#f9c74f', 16);
        banner('ПОДОБРАНЫ ПАТРОНЫ (ТОММИ-ГАН)');
      } else if (pk.type === 'ammo_shotgun') {
        player.reserves[2] = Math.min(48, player.reserves[2] + 12);
        addText(player.x, player.y - 20, '+ПАТРОНЫ (ДРОБОВИК)', '#e0584a', 16);
        banner('ПОДОБРАНЫ ПАТРОНЫ (ДРОБОВИК)');
      }

      for (let k = 0; k < 12; k++) {
        addPart(pk.x, pk.y, rnd(-80, 80), rnd(-80, 80), rnd(0.3, 0.6), rnd(3, 6), '#c9a24b', 'spark');
      }
    }
  }
}

/**
 * Обновляет анимацию частиц, гильз и всплывающего текста
 */
export function updateFX(dt        )       {
  for (let i = 0; i < partPool.length; i++) {
    const p = partPool[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.ang += p.spin * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
  }

  for (let i = 0; i < ghostPool.length; i++) {
    const g = ghostPool[i];
    if (!g.active) continue;
    g.t -= dt;
    if (g.t <= 0) g.active = false;
  }

  for (let i = 0; i < textPool.length; i++) {
    const t = textPool[i];
    if (!t.active) continue;
    t.life -= dt * 1.2;
    t.y -= dt * 24;
    if (t.life <= 0) t.active = false;
  }

  for (let i = 0; i < portalPool.length; i++) {
    const pt = portalPool[i];
    if (!pt.active) continue;
    pt.t -= dt;
    if (pt.t <= 0) pt.active = false;
  }
}

/**
 * Фоновое движение камеры и спавн зомби для главного меню
 */
export function updateAttract(dt        )       {
  setMenuT(menuT + dt);
  const R = 320;
  setCamX(WORLD_W / 2 + Math.cos(menuT * 0.15) * R);
  setCamY(WORLD_H / 2 + Math.sin(menuT * 0.22) * (R * 0.6));

  if (enemyPool.filter((e) => e.active && !e.dead).length < 6 && Math.random() < dt * 1.2) {
    const sp = pickSpawn();
    const t = ['grunt', 'runner', 'brute'][(Math.random() * 3) | 0];
    const cfg = (ETYPES                                                             )[t];
    const e = enemyPool.find((x) => !x.active);
    if (e) {
      e.active = true;
      e.type = t;
      e.x = sp.x;
      e.y = sp.y;
      e.r = cfg.r;
      e.coat = cfg.coat;
      e.skin = cfg.skin;
      e.ang = rnd(0, TAU);
      e.anim = rnd(0, 10);
      e.flash = 0;
      e.spawn = 0.3;
      e.amb = false;
      e.tx = (sp.x / TS) | 0;
      e.ty = (sp.y / TS) | 0;
      e.wt = rnd(2, 5);
      e.dead = false;
    }
  }

  updateEnemies(dt * 0.6);
  updateFX(dt);
}

/**
 * Инициализирует сцену главного меню с фоновой анимацией
 */
export function startAttract()       {
  if(inAlley){ selectMap(false);prerenderMap() }
  setState('menu');
  clearAllPools();

  setCamX(WORLD_W / 2);
  setCamY(WORLD_H / 2);
  setBest(getBest());

  const bestScoreEl = $('bestScore');
  if (bestScoreEl) bestScoreEl.textContent = best.toString();

  renderLB('lbMenu', -1);
  showOv('overOv', false);
  showOv('victoryOv', false);
  showOv('pauseOv', false);
  showOv('settingsOv', false);
  showOv('loadGameOv', false);
  showOv('hud', false);
  showOv('menu', true);
}

/**
 * Запускает игру: сбрасывает все пулы, параметры игрока, счёт и запускает первую волну.
 * Принимает номер миссии (1 — Спикизи, 2 — Портовые склады).
 */
export function startGame(missionNum         = 1)       {
  setState('playing');
  setMission(missionNum);

  if(missionNum===1&&campaign.current?.id!=='bar'){
    campaign=createCampaign()
    campaign.complete(campaign.current)
    campaign.complete(campaign.current)
  }
  const redraw=(missionNum===0)!==inAlley
  selectMap(missionNum===0)
  if(redraw)prerenderMap()
  setIsVictory(false);
  clearAllPools();
  dctx.clearRect(0, 0, WORLD_W, WORLD_H);

  player.x = WORLD_W / 2;
  player.y = WORLD_H / 2;
  player.hp = 100;
  player.maxHp = 100;
  player.dashEnergy = 100;
  player.maxDashEnergy = 100;
  player.dashRegenDelay = 0;
  player.boostT = 0;
  player.reloadT = 0;
  player.maxReloadT = 0;
  player.fireCd = 0;
  player.flash = 0;
  player.inv = 0;
  player.dashT = 0;
  player.dashCd = 0;
  player.stats = {
    dmgMult: 1.0,
    fireRateMult: 1.0,
    moveSpeedMult: 1.0,
    critChance: 0.05,
    pierce: 0,
    ricochet: false,
    reloadMult: 1.0,
    dashCdMult: 1.0,
  };
  player.activeEffects = { slowMoT: 0, shieldT: 0, rageT: 0 };

  if (missionNum <= 1) {
    // Миссия 1 (Спикизи 1932):
    // 1 волна - Кольт (гранаты заблокированы до 3 волны, слоу-мо заблокировано до 2 волны)
    player.wepIdx = 0;
    player.unlocked = [true, false, false];
    player.mags = [8, 0, 0];
    player.reserves = [48, 0, 0];
    player.actives = ['', ''];
    player.activeCds = [0, 0];
    player.grenades = 0;
    player.maxGrenades = 5;
  } else {
    // Миссия 2 (Портовые склады):
    // Игрок сохраняет весь разблокированный арсенал и обе способности
    player.wepIdx = 1;
    player.unlocked = [true, true, true];
    player.mags = [8, 30, 6];
    player.reserves = [64, 180, 36];
    player.actives = ['grenade', 'time_slow'];
    player.activeCds = [0, 0];
    player.grenades = 3;
    player.maxGrenades = 5;
  }

  setCamX(player.x);
  setCamY(player.y);
  setShake(0);
  setShakeX(0);
  setShakeY(0);
  setHitStop(0);

  setScore(0);
  setDispScore(0);
  setCombo(0);
  setComboT(0);
  setKills(0);
  setShotsFired(0);
  setShotsHit(0);

  setLastPTile(-1);
  computeFlow();

  resetHUDCache();
  updateWeaponButtonsUI();
  updateSkillButtonsUI();

  showOv('menu', false);
  showOv('settingsOv', false);
  showOv('loadGameOv', false);
  showOv('pauseOv', false);
  showOv('overOv', false);
  showOv('victoryOv', false);
  showOv('hud', !inAlley);

  if(inAlley){
    setWave(1);setWaveClear(false);setToSpawn(0);setQueue([]);setClearT(0)
    return
  }
  if (missionNum === 2) {
    banner('МИССИЯ II · ПОРТОВЫЕ СКЛАДЫ · ОБОРОНА НАЧАЛАСЬ!');
    startWave(1);
  } else {
    startWave(1);
  }
}

/**
 * Приостанавливает игровой процесс и открывает окно паузы
 */
export function pauseGame()       {
  if (state !== 'playing') return;
  setState('paused');
  showOv('pauseOv', true);
}

/**
 * Снимает игру с паузы и возобновляет бой
 */
export function resumeGame()       {
  if (state !== 'paused') return;
  setState('playing');
  showOv('pauseOv', false);
}

/**
 * Вызывается при поражении игрока: выводит финальную статистику и таблицу лидеров
 */
export function gameOver()       {
  setState('over');
  const stScoreEl = $('stScore');
  if (stScoreEl) stScoreEl.textContent = score.toString();
  const stWaveEl = $('stWave');
  if (stWaveEl) stWaveEl.textContent = roman(wave);
  const stKillsEl = $('stKills');
  if (stKillsEl) stKillsEl.textContent = kills.toString();
  const stAccEl = $('stAcc');
  if (stAccEl) stAccEl.textContent = (shotsFired ? Math.round((shotsHit / shotsFired) * 100) : 0) + '%';

  setBest(getBest());
  const bestScore2El = $('bestScore2');
  if (bestScore2El) bestScore2El.textContent = best.toString();

  const lb = loadLB();
  const qual = !devMode && score > 0 && (lb.length < 8 || score > lb[lb.length - 1].s);
  const nameRowEl = $('nameRow');
  if (nameRowEl) {
    nameRowEl.style.display = qual ? 'block' : 'none';
    if (qual) nameRowEl.dataset.pending = '1';
  }
  renderLB('lbOver', -1);
  showOv('overOv', true);
}

/**
 * Сохраняет имя и текущие очки игрока в локальную таблицу лидеров
 */
export function saveScore()       {
  if(devMode)return
  const lb = loadLB();
  const nameInputEl = $('nameInput')                    ;
  const name = ((nameInputEl ? nameInputEl.value : '').trim() || 'СТРЕЛОК').toUpperCase().slice(0, 14);
  lb.push({ n: name, s: score, w: wave });
  lb.sort((a, b) => b.s - a.s);
  lb.length = Math.min(lb.length, 8);
  saveLB(lb);

  const idx = lb.findIndex((r) => r.s === score && r.n === name);
  const nameRowEl = $('nameRow');
  if (nameRowEl) nameRowEl.style.display = 'none';
  S.bonus();
  renderLB('lbOver', idx);
  setBest(lb[0].s);
  const bestScore2El = $('bestScore2');
  if (bestScore2El) bestScore2El.textContent = best.toString();
}

/**
 * Вызывается при победе игрока после отражения всех 5 волн
 */
export function showVictoryScreen()       {
  setState('victory');
  setIsVictory(true);

  // Остановить спавн и завершить/очистить оставшихся противников
  setToSpawn(0);
  setQueue([]);
  enemyPool.forEach((e) => {
    e.active = false;
    e.dead = true;
  });
  portalPool.forEach((pt) => {
    pt.t = 0;
  });
  bulletPool.forEach((b) => {
    b.active = false;
  });

  const vicScoreEl = $('vicScore');
  if (vicScoreEl) vicScoreEl.textContent = score.toString();
  const vicWaveEl = $('vicWave');
  if (vicWaveEl) vicWaveEl.textContent = '5 / 5 (ФИНАЛ)';
  const vicKillsEl = $('vicKills');
  if (vicKillsEl) vicKillsEl.textContent = kills.toString();
  const vicAccEl = $('vicAcc');
  if (vicAccEl) vicAccEl.textContent = (shotsFired ? Math.round((shotsHit / shotsFired) * 100) : 0) + '%';
  const vicShotsEl = $('vicShots');
  if (vicShotsEl) vicShotsEl.textContent = shotsFired.toString();

  setBest(getBest());
  const vicBestScoreEl = $('vicBestScore');
  if (vicBestScoreEl) vicBestScoreEl.textContent = Math.max(score, best).toString();

  const lb = loadLB();
  const qual = !devMode && score > 0 && (lb.length < 8 || score > lb[lb.length - 1].s);
  const vicNameRowEl = $('vicNameRow');
  if (vicNameRowEl) {
    vicNameRowEl.style.display = qual ? 'block' : 'none';
    if (qual) vicNameRowEl.dataset.pending = '1';
  }
  renderLB('vicLbOver', -1);
  showOv('victoryOv', true);
  S.bonus();
}

/**
 * Сохраняет рекорд победы в таблицу лидеров
 */
export function saveVictoryScore()       {
  if(devMode)return
  const lb = loadLB();
  const nameInputEl = $('vicNameInput')                    ;
  const name = ((nameInputEl ? nameInputEl.value : '').trim() || 'ВЕТЕРАН').toUpperCase().slice(0, 14);
  lb.push({ n: name, s: score, w: 5 });
  lb.sort((a, b) => b.s - a.s);
  lb.length = Math.min(lb.length, 8);
  saveLB(lb);

  const idx = lb.findIndex((r) => r.s === score && r.n === name);
  const vicNameRowEl = $('vicNameRow');
  if (vicNameRowEl) vicNameRowEl.style.display = 'none';
  S.bonus();
  renderLB('vicLbOver', idx);
  setBest(lb[0].s);
  const vicBestScoreEl = $('vicBestScore');
  if (vicBestScoreEl) vicBestScoreEl.textContent = best.toString();
}

/**
 * Проверяет прогрессию фиксированной выдачи оружия и способностей:
 * 1 волна - Кольт (выдан на старте)
 * 2 волна - Томми-Ган + способность 1 "Замедление времени" [E]
 * 3 волна - Дробовик Winchester + способность 2 "Гранаты" [Q]
 */
function checkWeaponProgression(nextWave        )       {
  if (nextWave === 2) {
    // 2 волна - выдается Томми-Ган
    if (!player.unlocked[1]) {
      player.unlocked[1] = true;
      player.reserves[1] = Math.max(player.reserves[1], 150);
      player.mags[1] = WEAPONS[1].magSize;
      switchWeapon(1);
    }
    // 2 волна - игрок получает 1 способность: быстрая реакция "замедление времени" [E]
    player.actives[1] = 'time_slow';
    player.activeCds[1] = 0;
    banner('НАГРАДА: «ТОММИ-ГАН» И СЛОУ-МО [E]!');
    addText(player.x, player.y - 35, '+ ТОММИ-ГАН & СЛОУ-МО [E]', '#ffd166', 22);
    S.bonus();
    updateWeaponButtonsUI();
    updateSkillButtonsUI();
  }

  if (nextWave === 3) {
    // 3 волна - выдается Дробовик Winchester
    if (!player.unlocked[2]) {
      player.unlocked[2] = true;
      player.reserves[2] = Math.max(player.reserves[2], 24);
      player.mags[2] = WEAPONS[2].magSize;
      switchWeapon(2);
    }
    // 3 волна - пополнение гранат до максимума (5 шт.)
    player.actives[0] = 'grenade';
    player.activeCds[0] = 0;
    player.grenades = 5;
    banner('НАГРАДА: ДРОБОВИК WINCHESTER И ЗАПАС ГРАНАТ (5/5)!');
    addText(player.x, player.y - 35, '+ ДРОБОВИК & 5 ГРАНАТ [Q]', '#e0584a', 22);
    S.bonus();
    updateWeaponButtonsUI();
    updateSkillButtonsUI();
  }
}

/**
 * Выполняет регулярное обновление всех систем игры за шаг времени dt
 */
export function update(dt        )       {
  addAnimT(dt);

  if (combo > 0) {
    setComboT(comboT - dt);
    if (comboT <= 0) setCombo(0);
  }

  if(inAlley&&locked()){
    tickAlley(dt)
    return
  }
  updatePlayer(dt);
  updateEnemies(dt);
  updateBullets(dt);
  updatePickups(dt);
  updateFX(dt);
  updateAbilitiesAndEffects(dt);

  if(inAlley){
    tickAlley(dt)
  }else{
  // Спавн очереди текущей волны
  if (toSpawn > 0) {
    setSpawnT(spawnT - dt);
    if (spawnT <= 0 && queue.length) {
      setSpawnT(spawnIv);
      const type = queue.shift() ;
      setToSpawn(toSpawn - 1);
      // В финале (5 волна) спавним по периметру со всех сторон!
      const sp = wave === 5 ? pickSpawn(toSpawn) : pickSpawn();
      spawnFromPortal(sp, type);
    }
  }

  // Проверка зачистки волны
  const activeEnemiesCount = enemyPool.filter((e) => e.active && !e.dead).length;
  if (toSpawn <= 0 && activeEnemiesCount === 0 && !waveClear) {
    setWaveClear(true);
    if (wave >= 5) {
      // После последней волны:
      // остановить спавн; уничтожить / завершить оставшихся; показать победу; дать небольшую паузу!
      setClearT(2.5);
      banner('🏆 ПОБЕДА! ВСЕ 5 ВОЛН ОТРАЖЕНЫ!');
      S.bonus();
      // Золотые искры победного салюта
      for (let k = 0; k < 50; k++) {
        addPart(player.x, player.y, rnd(-180, 180), rnd(-180, 180), rnd(0.8, 1.8), rnd(4, 8), '#ffd166', 'spark');
      }
    } else {
      setClearT(2.0);
      banner('ВОЛНА ' + wave + ' ОЧИЩЕНА!');
      S.bonus();
    }
  }

  // Автоматический переход к следующей волне или к экрану победы
  if (waveClear) {
    setClearT(clearT - dt);
    if (clearT <= 0) {
      setWaveClear(false);
      if (wave >= 5) {
        showVictoryScreen();
      } else {
        const nextWave = wave + 1;
        checkWeaponProgression(nextWave);
        startWave(nextWave);
      }
    }
  }

  }
  setCamX(camX + (player.x - camX) * (1 - Math.exp(-dt * 9)));
  setCamY(camY + (player.y - camY) * (1 - Math.exp(-dt * 9)));

  setShake(Math.max(0, shake - dt * 22));
  setShakeX(rnd(-1, 1) * shake);
  setShakeY(rnd(-1, 1) * shake);

  updateSkillButtonsUI();
}

let last = performance.now();

/**
 * Главный цикл кадров (Animation Frame Loop): отслеживает dt, обновляет состояние и отрисовывает холст
 */
let suspended=false
export function suspendCombat(value        ){
  if(value===suspended)return
  suspended=value
  if(!value){last=performance.now();requestAnimationFrame(frame)}
}
export function frame(now        )       {
  if(suspended)return
  const button=$('devSkip')
  if(button){
    const visible=devMode&&!travelling()&&(state==='playing'||state==='paused')
    button.classList.toggle('hidden',!visible)
    const text=inAlley?'DEV · К машине  [F8]':'DEV · Победа  [F8]'
    if(visible&&button.textContent!==text)button.textContent=text
  }
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (hitStop > 0) {
    setHitStop(hitStop - dt);
    render(false, mouse.x, mouse.y);
    return;
  }

  if (state === 'playing') update(dt);
  else if (state === 'menu') updateAttract(dt);
  else if (state === 'dying') {
    setDieT(dieT - dt);
    const sdt = dt * 0.35;
    updateEnemies(sdt);
    updateFX(sdt);
    updateBullets(sdt);
    setShake(Math.max(0, shake - dt * 22));
    setShakeX(rnd(-1, 1) * shake);
    setShakeY(rnd(-1, 1) * shake);
    const dmgEl = $('dmg');
    if (dieT <= 0) {
      if (dmgEl) dmgEl.style.opacity = '0';
      gameOver();
    }
  }

  if (state === 'playing' || state === 'dying') updateHUD();
  render(false, mouse.x, mouse.y);
}

export function enterBar(){
  const entry=campaign.current
  if(state!=='playing'||!arrived()||entry?.id!=='alley'||!campaign.complete(entry))return
  startGame(1)
  banner('БАР МИЛЛИ · НАЙДИ КЛЮЧИ ДОНА')
}
