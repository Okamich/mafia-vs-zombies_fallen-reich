import { devMode } from './dev.js';
import {
  player,
  dispScore,
  score,
  setDispScore,
  combo,
  loadLB,
} from './state.js';
import { WEAPONS, getEffectiveWeapon } from '../data/weapons.js';
import { ABILITIES } from '../data/abilities.js';
import { clamp } from '../utils/math.js';

export const $                                     = (id        ) => document.getElementById(id);

/**
 * Переключает видимость модального окна или панели интерфейса по его ID
 */
export function showOv(id        , on         )       {
  const el = $(id);
  if (el) el.classList.toggle('hidden', !on);
}

/**
 * Выводит анимированную плашку уведомления (баннер) вверху экрана
 */
export function banner(t        )       {
  const b = $('banner');
  if (!b) return;
  b.textContent = t;
  b.classList.remove('show');
  void b.offsetWidth;
  b.classList.add('show');
}

/**
 * Формирует и отрисовывает HTML-разметку таблицы лучших результатов (Leaderboard)
 */
export function renderLB(elId        , hiIdx        )       {
  const a = loadLB();
  const el = $(elId);
  if (!el) return;
  if (!a.length) {
    el.innerHTML = '<div class="lbRow"><i>Пока пусто. Мёртвые ждут героя.</i></div>';
    return;
  }
  el.innerHTML = a
    .map(
      (r, i) =>
        '<div class="lbRow' +
        (i === hiIdx ? ' new' : '') +
        '"><span>' +
        ['✦', '1', '2', '3', '4', '5', '6', '7', '8'][i] +
        '. ' +
        (r.n || 'СТРЕЛОК') +
        '</span><span><i>волна ' +
        r.w +
        ' · </i>' +
        r.s +
        '</span></div>'
    )
    .join('');
}

let hudScore = -1;
let hudHp = -1;
let hudDashEnergy = -1;
let hudMag = -1;
let hudReserve = -1;
let hudCombo = '';
let hudRl = -1;
let hudWep = -1;

/**
 * Сбрасывает кэшированное состояние HUD для принудительного обновления
 */
export function resetHUDCache()       {
  hudScore = -1;
  hudHp = -1;
  hudDashEnergy = -1;
  hudMag = -1;
  hudReserve = -1;
  hudCombo = '';
  hudRl = -1;
  hudWep = -1;
  updateWeaponButtonsUI();
}

const WEAPON_IMAGES = [
  './src/assets/images/weapon_pistol_1786276011765.jpg',
  './src/assets/images/weapon_tommy_1786275998642.jpg',
  './src/assets/images/weapon_shotgun_1786276074020.jpg',
];

function ensureSegments(containerId        , count        , segClass        )       {
  const el = $(containerId);
  if (!el) return;
  if (el.children.length !== count) {
    el.innerHTML = Array.from({ length: count })
      .map(() => `<div class="seg ${segClass}"></div>`)
      .join('');
  }
}

function updateSegments(containerId        , count        , activeCount        )       {
  const el = $(containerId);
  if (!el) return;
  ensureSegments(containerId, count, 'hp-seg');
  const segs = el.children;
  for (let i = 0; i < segs.length; i++) {
    segs[i].classList.toggle('active', i < activeCount);
  }
}

/**
 * Обновляет все отображаемые значения на экранном интерфейсе (HUD):
 * здоровье, непрерывную шкалу энергии Dash, патроны, счёт, серию комбо и кулдауны
 */
export function updateHUD()       {
  // Score
  const scoreValEl = $('scoreVal');
  if (dispScore !== hudScore && scoreValEl) {
    hudScore = dispScore;
    scoreValEl.textContent = Math.round(dispScore).toString().padStart(7, '0');
  }
  setDispScore(dispScore + (score - dispScore) * 0.2);
  if (Math.abs(score - dispScore) < 1) setDispScore(score);

  // HP
  const hp = Math.round(player.hp);
  const hpPercent = clamp(player.hp / player.maxHp, 0, 1);
  const hpActiveSegs = Math.ceil(hpPercent * 10);
  updateSegments('hpTrack', 10, hpActiveSegs);

  const dmgEl = $('dmg');
  if (hp !== hudHp) {
    hudHp = hp;
    if (dmgEl) {
      dmgEl.classList.toggle('lowhp', hp > 0 && hp < 28);
      if (hp <= 0) dmgEl.style.opacity = '0.55';
    }
  }

  // Dash Energy (единая шкала энергии рывка)
  const dashPct = clamp((player.dashEnergy / player.maxDashEnergy) * 100, 0, 100);
  if (Math.abs(dashPct - hudDashEnergy) > 0.4) {
    hudDashEnergy = dashPct;
    const dashFillEl = $('dashFill');
    if (dashFillEl) {
      dashFillEl.style.width = dashPct.toFixed(1) + '%';
      dashFillEl.classList.toggle('low', dashPct < 33.3);
    }
  }

  // Ammo & Weapons
  const curAmmo = player.mags[player.wepIdx];
  const curReserve = player.reserves[player.wepIdx];
  const ammoBigEl = $('ammoBig');
  const ammoMaxEl = $('ammoMax');
  if (curAmmo !== hudMag || curReserve !== hudReserve || player.wepIdx !== hudWep) {
    hudMag = curAmmo;
    hudReserve = curReserve;
    hudWep = player.wepIdx;
    if (ammoBigEl) ammoBigEl.textContent = curAmmo.toString();
    if (ammoMaxEl) ammoMaxEl.textContent = devMode ? '∞' : curReserve.toString();
    updateWeaponButtonsUI();
  }

  // Reload progress
  const effWep = getEffectiveWeapon(player, player.wepIdx);
  const totalRlTime = player.maxReloadT > 0 ? player.maxReloadT : (effWep.reloadTime * player.stats.reloadMult);
  const rl = player.reloadT > 0 && totalRlTime > 0 ? clamp(1 - player.reloadT / totalRlTime, 0, 1) : 0;
  const rlKey = player.reloadT > 0 ? 1 : 0;
  const reloadTrackEl = $('reloadTrack');
  const reloadFillEl = $('reloadFill');
  if (rlKey !== hudRl) {
    hudRl = rlKey;
    if (reloadTrackEl) reloadTrackEl.style.opacity = rlKey.toString();
  }
  if (rlKey && reloadFillEl) reloadFillEl.style.width = (rl * 100).toFixed(1) + '%';

  // Combo
  const c = combo > 1 ? 'СЕРИЯ ×' + combo : '';
  const comboEl = $('comboEl');
  if (c !== hudCombo) {
    hudCombo = c;
    if (comboEl) comboEl.textContent = c;
  }

  updateSkillButtonsUI();
}

/**
 * Перерисовывает названия, изображения и блокировку кнопок выбора оружия
 */
export function updateWeaponButtonsUI()       {
  const effWep = getEffectiveWeapon(player, player.wepIdx);
  const wepNameLabel = $('wepNameLabel');
  if (wepNameLabel && effWep) {
    wepNameLabel.textContent = effWep.name;
  }

  const wepImg = $('hudWepImg')                    ;
  if (wepImg && WEAPON_IMAGES[player.wepIdx]) {
    if (wepImg.getAttribute('src') !== WEAPON_IMAGES[player.wepIdx]) {
      wepImg.src = WEAPON_IMAGES[player.wepIdx];
    }
  }

  for (let i = 0; i < WEAPONS.length; i++) {
    const btn = $('wepBtn' + (i + 1));
    if (!btn) continue;
    const isUnlocked = player.unlocked[i];
    const isActive = player.wepIdx === i;
    btn.classList.toggle('active', isActive);
    btn.classList.toggle('locked', !isUnlocked);
    const lbl = btn.querySelector('.lbl');
    if (lbl) {
      lbl.textContent = isUnlocked ? WEAPONS[i].name : '🔒 ЗАБЛОК.';
    }
  }
}

/**
 * Перерисовывает слоты активных способностей [Q] (Граната) и [E] (Замедление времени)
 */
export function updateSkillButtonsUI()       {
  const slots = ['Q', 'E'];
  for (let i = 0; i < 2; i++) {
    const skillId = player.actives[i];
    const slotBox = $('slot' + slots[i] + 'Box');
    const iconEl = $('hudSlot' + slots[i] + 'Icon')                           ;
    const cdEl = $('slot' + slots[i] + 'Cd');
    const skill = ABILITIES.find((a) => a.id === skillId);

    const isUnlocked = Boolean(skillId && skillId.length > 0);
    if (slotBox) {
      slotBox.classList.toggle('locked', !isUnlocked);
      if (!isUnlocked) {
        slotBox.title = i === 0 ? '[Q] Осколочная граната (разблокируется на 3 волне)' : '[E] Замедление времени (разблокируется на 2 волне)';
      } else if (skill) {
        if (skillId === 'grenade') {
          slotBox.title = `[Q] ${skill.name} — Запас: ${player.grenades}/${player.maxGrenades || 5} шт. (КД: 2.0 сек)`;
        } else {
          slotBox.title = `[${slots[i]}] ${skill.name} — ${skill.desc}`;
        }
      }
    }

    if (iconEl) {
      if (skill && skill.icon) {
        if (iconEl.getAttribute('src') !== skill.icon) {
          iconEl.src = skill.icon;
        }
        iconEl.style.display = 'block';
      }
    }

    const cd = player.activeCds[i];
    const maxCd = skill && skill.cd ? skill.cd : 1;
    const pct = isUnlocked ? clamp((cd / maxCd) * 100, 0, 100) : 0;
    if (cdEl) cdEl.style.height = pct + '%';
  }

  // Обновляем счетчик количества гранат над иконкой гранаты
  const countBadge = $('slotQCount');
  const countNum = $('slotQCountNum');
  const countMax = $('slotQCountMax');
  if (countBadge && countNum) {
    const isGrenadeActive = player.actives[0] === 'grenade';
    if (!isGrenadeActive) {
      countBadge.style.display = 'none';
    } else {
      countBadge.style.display = 'flex';
      const cur = player.grenades ?? 0;
      const max = player.maxGrenades ?? 5;
      countNum.textContent = String(cur);
      if (countMax) countMax.textContent = '/' + max;
      countBadge.classList.toggle('empty', cur === 0);
      countBadge.classList.toggle('full', cur >= max);
      countBadge.title = `Запас гранат: ${cur} из ${max} шт.`;
    }
  }
}

/**
 * Создаёт кратковременную красную вспышку виньетки урона на экране
 */
export function flashDmg(o        )       {
  const dmgEl = $('dmg');
  if (!dmgEl) return;
  dmgEl.style.opacity = o.toString();
  setTimeout(() => {
    dmgEl.style.opacity = '0';
  }, 90);
}
