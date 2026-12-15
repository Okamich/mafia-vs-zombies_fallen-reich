                                           
import { player, wave } from './state.js';
import { spawnPickup } from './combat.js';

/**
 * Определяет и спаунит трофеи после гибели врага.
 * Выпадают аптечки, осколочные гранаты (начиная с 3 волны) и патроны для оружия.
 */
export function handleEnemyDrop(e       )       {
  // Базовый шанс выпадения трофея (22% для обычных, 60% для громил, 100% для минибоссов)
  let dropChance = 0.22;
  if (e.type === 'brute') dropChance = 0.60;
  if (e.type === 'miniboss') dropChance = 1.00;

  if (Math.random() > dropChance) return;

  // 1. Аптечка при низком уровне здоровья
  const needsHeal = player.hp < player.maxHp * 0.65;
  if (needsHeal && Math.random() < 0.35) {
    spawnPickup(e.x, e.y, 'heal', {
      rarity: 'common',
      label: 'АПТЕЧКА (+35 HP)',
      icon: './src/assets/images/pickup_heal_1786277351715.jpg',
    });
    return;
  }

  // 2. Осколочные гранаты: доступны исключительно начиная с 3 волны (до 3 волны заблокированы)
  const canDropGrenades = wave >= 3;
  if (canDropGrenades) {
    const currentGrenades = player.grenades ?? 0;
    const isElite = e.type === 'brute' || e.type === 'miniboss';
    const grenadeChance = isElite
      ? (currentGrenades < 5 ? 0.50 : 0.20)
      : (currentGrenades === 0 ? 0.38 : currentGrenades < 5 ? 0.25 : 0.08);

    if (Math.random() < grenadeChance) {
      spawnPickup(e.x, e.y, 'grenade', {
        rarity: 'rare',
        label: 'ГРАНАТА (+1)',
        icon: './src/assets/images/icon_grenade_1786276041556.jpg',
      });
      return;
    }
  }

  // 3. Патроны: выбираем среди разблокированного оружия (Кольт, Томми, Дробовик)
  const ammoTypes                                    = [];
  if (player.unlocked[0]) {
    ammoTypes.push({ type: 'ammo_pistol', label: 'ПАТРОНЫ (КОЛЬТ .45)' });
  }
  if (player.unlocked[1]) {
    ammoTypes.push({ type: 'ammo_tommy', label: 'ПАТРОНЫ (ТОММИ-ГАН)' });
  }
  if (player.unlocked[2]) {
    ammoTypes.push({ type: 'ammo_shotgun', label: 'ПАТРОНЫ (ДРОБОВИК)' });
  }

  if (ammoTypes.length > 0) {
    const selected = ammoTypes[(Math.random() * ammoTypes.length) | 0];
    spawnPickup(e.x, e.y, selected.type, {
      rarity: 'common',
      label: selected.label,
      icon: './src/assets/images/pickup_ammo_1786277335428.jpg',
    });
  } else if (canDropGrenades) {
    spawnPickup(e.x, e.y, 'grenade', {
      rarity: 'rare',
      label: 'ГРАНАТА (+1)',
      icon: './src/assets/images/icon_grenade_1786276041556.jpg',
    });
  } else {
    spawnPickup(e.x, e.y, 'ammo_pistol', {
      rarity: 'common',
      label: 'ПАТРОНЫ (КОЛЬТ .45)',
      icon: './src/assets/images/pickup_ammo_1786277335428.jpg',
    });
  }
}

