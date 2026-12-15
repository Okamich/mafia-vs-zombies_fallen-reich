import type {
  Bullet,
  Enemy,
  Particle,
  FloatingText,
  Portal,
  Pickup,
  Ghost,
  Grenade,
} from '../types/game';

export const bulletPool: Bullet[] = [];
export const enemyPool: Enemy[] = [];
export const partPool: Particle[] = [];
export const textPool: FloatingText[] = [];
export const portalPool: Portal[] = [];
export const pickupPool: Pickup[] = [];
export const ghostPool: Ghost[] = [];
export const grenadePool: Grenade[] = [];

/**
 * Извлекает неактивную пулю из пула объектов (Object Pool) или создает новую при необходимости
 */
export function getBullet(): Bullet {
  for (let i = 0; i < bulletPool.length; i++) {
    if (!bulletPool[i].active) {
      bulletPool[i].active = true;
      return bulletPool[i];
    }
  }
  const b: Bullet = {
    active: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    damage: 0,
    life: 0,
    isCrit: false,
    pierceLeft: 0,
    bouncesLeft: 0,
  };
  bulletPool.push(b);
  return b;
}

/**
 * Извлекает неактивный объект врага из пула или создает новый
 */
export function getEnemy(): Enemy {
  for (let i = 0; i < enemyPool.length; i++) {
    if (!enemyPool[i].active) {
      enemyPool[i].active = true;
      return enemyPool[i];
    }
  }
  const e: Enemy = {
    active: true,
    type: '',
    x: 0,
    y: 0,
    r: 0,
    hp: 0,
    maxhp: 0,
    speed: 0,
    dmg: 0,
    pts: 0,
    coat: '',
    skin: '',
    ang: 0,
    anim: 0,
    flash: 0,
    atkCd: 0,
    spawn: 0,
    amb: false,
    tx: 0,
    ty: 0,
    wt: 0,
    dead: false,
  };
  enemyPool.push(e);
  return e;
}

/**
 * Извлекает неактивный объект частицы из пула
 */
export function getPart(): Particle {
  for (let i = 0; i < partPool.length; i++) {
    if (!partPool[i].active) {
      partPool[i].active = true;
      return partPool[i];
    }
  }
  const p: Particle = {
    active: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    max: 0,
    size: 0,
    color: '',
    type: '',
    ang: 0,
    spin: 0,
  };
  partPool.push(p);
  return p;
}

/**
 * Извлекает неактивный объект всплывающего текста из пула
 */
export function getText(): FloatingText {
  for (let i = 0; i < textPool.length; i++) {
    if (!textPool[i].active) {
      textPool[i].active = true;
      return textPool[i];
    }
  }
  const t: FloatingText = {
    active: true,
    x: 0,
    y: 0,
    t: '',
    color: '',
    size: 0,
    life: 0,
  };
  textPool.push(t);
  return t;
}

/**
 * Извлекает неактивный объект портала спавна из пула
 */
export function getPortal(): Portal {
  for (let i = 0; i < portalPool.length; i++) {
    if (!portalPool[i].active) {
      portalPool[i].active = true;
      return portalPool[i];
    }
  }
  const pt: Portal = {
    active: true,
    x: 0,
    y: 0,
    t: 0,
    type: '',
  };
  portalPool.push(pt);
  return pt;
}

/**
 * Извлекает неактивный предмет выпадающих трофеев из пула
 */
export function getPickup(): Pickup {
  for (let i = 0; i < pickupPool.length; i++) {
    if (!pickupPool[i].active) {
      pickupPool[i].active = true;
      return pickupPool[i];
    }
  }
  const pk: Pickup = {
    active: true,
    x: 0,
    y: 0,
    type: 'weapon',
    wepIdx: 0,
    rarity: 'common',
    label: '',
    icon: '',
    life: 0,
    anim: 0,
  };
  pickupPool.push(pk);
  return pk;
}

/**
 * Извлекает неактивный объект фантомного шлейфа рывка из пула
 */
export function getGhost(): Ghost {
  for (let i = 0; i < ghostPool.length; i++) {
    if (!ghostPool[i].active) {
      ghostPool[i].active = true;
      return ghostPool[i];
    }
  }
  const g: Ghost = {
    active: true,
    x: 0,
    y: 0,
    a: 0,
    t: 0,
  };
  ghostPool.push(g);
  return g;
}

/**
 * Извлекает неактивный объект гранаты из пула
 */
export function getGrenade(): Grenade {
  for (let i = 0; i < grenadePool.length; i++) {
    if (!grenadePool[i].active) {
      grenadePool[i].active = true;
      return grenadePool[i];
    }
  }
  const gr: Grenade = {
    active: true,
    x: 0,
    y: 0,
    z: 0,
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
    totalLife: 0.85,
    life: 0.85,
    radius: 85,
    damage: 110,
    vx: 0,
    vy: 0,
    maxZ: 45,
    rot: 0,
  };
  grenadePool.push(gr);
  return gr;
}

/**
 * Полностью очищает и деактивирует все объекты во всех игровых пулах при перезапуске
 */
export function clearAllPools(): void {
  bulletPool.forEach((o) => (o.active = false));
  enemyPool.forEach((o) => (o.active = false));
  partPool.forEach((o) => (o.active = false));
  textPool.forEach((o) => (o.active = false));
  portalPool.forEach((o) => (o.active = false));
  pickupPool.forEach((o) => (o.active = false));
  ghostPool.forEach((o) => (o.active = false));
  grenadePool.forEach((o) => (o.active = false));
}
