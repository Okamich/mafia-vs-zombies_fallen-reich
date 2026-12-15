                                                    

/**
 * Конфигурация доступного арсенала оружия: пистолет, томми-ган и дробовик
 */
export const WEAPONS           = [
  {
    id: 'pistol',
    name: 'Colt 1911',
    damage: 22,
    fireRate: 0.375,
    spread: 0.04,
    pellets: 1,
    speed: 980,
    magSize: 8,
    reloadTime: 2.5,
    recoil: 1.4,
    auto: false,
    rarity: 'обычное',
    tags: ['полуавтомат', 'Colt 1911'],
  },
  {
    id: 'tommy',
    name: '«Томми-ган»',
    damage: 14,
    fireRate: 0.1,
    spread: 0.12,
    pellets: 1,
    speed: 1050,
    magSize: 30,
    reloadTime: 4.0,
    recoil: 0.8,
    auto: true,
    rarity: 'редкое',
    tags: ['автомат', 'скорострел'],
  },
  {
    id: 'shotgun',
    name: 'Winchester Model 12',
    damage: 18,
    fireRate: 1.167,
    spread: 0.24,
    pellets: 6,
    speed: 880,
    magSize: 6,
    reloadTime: 8.0,
    recoil: 3.8,
    auto: false,
    rarity: 'эпическое',
    tags: ['помповый', 'Winchester Model 12'],
  },
];

/**
 * Рассчитывает текущие ТТХ оружия (фиксированные базовые характеристики)
 */
export function getEffectiveWeapon(p         , wepIdx         = 0)         {
  return WEAPONS[wepIdx] || WEAPONS[0];
}

/**
 * Рассчитывает итоговый множитель скорости перемещения игрока
 */
export function getPlayerSpeedMultiplier(p        )         {
  return p.stats.moveSpeedMult;
}

