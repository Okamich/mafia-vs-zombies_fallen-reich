export interface Weapon {
  id: string;
  name: string;
  damage: number;
  fireRate: number;
  spread: number;
  pellets: number;
  speed: number;
  magSize: number;
  reloadTime: number;
  recoil: number;
  auto?: boolean;
  rarity: string;
  tags: string[];
}

export interface PlayerStats {
  dmgMult: number;
  fireRateMult: number;
  moveSpeedMult: number;
  critChance: number;
  pierce: number;
  ricochet: boolean;
  reloadMult: number;
  dashCdMult: number;
}

export interface ActiveEffects {
  slowMoT: number;
  shieldT: number;
  rageT: number;
}

export interface Player {
  x: number;
  y: number;
  r: number;
  ang: number;
  hp: number;
  maxHp: number;
  dashEnergy: number;
  maxDashEnergy: number;
  dashRegenDelay: number;
  wepIdx: number;
  unlocked: boolean[];
  mags: number[];
  reserves: number[];
  boostT: number;
  reloadT: number;
  maxReloadT: number;
  fireCd: number;
  flash: number;
  vx: number;
  vy: number;
  inv: number;
  dashT: number;
  dashCd: number;
  dashX: number;
  dashY: number;
  bob: number;
  stats: PlayerStats;
  actives: [string, string];
  activeCds: [number, number];
  activeEffects: ActiveEffects;
  grenades: number;
  maxGrenades: number;
}

export interface EnemyTypeConfig {
  hp: number;
  speed: number;
  r: number;
  dmg: number;
  pts: number;
  coat: string;
  skin: string;
}

export interface Enemy {
  active: boolean;
  type: string;
  isElite?: boolean;
  x: number;
  y: number;
  r: number;
  hp: number;
  maxhp: number;
  speed: number;
  dmg: number;
  pts: number;
  coat: string;
  skin: string;
  ang: number;
  anim: number;
  flash: number;
  atkCd: number;
  spawn: number;
  amb: boolean;
  tx: number;
  ty: number;
  wt: number;
  dead: boolean;
}

export interface Bullet {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  isCrit: boolean;
  pierceLeft: number;
  bouncesLeft: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  type: string;
  ang: number;
  spin: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  t: string;
  color: string;
  size: number;
  life: number;
}

export interface Portal {
  active: boolean;
  x: number;
  y: number;
  t: number;
  type: string;
}

export interface Pickup {
  active: boolean;
  x: number;
  y: number;
  type: string;
  wepIdx: number;
  rarity: string;
  label: string;
  icon: string;
  life: number;
  anim: number;
}

export interface Ghost {
  active: boolean;
  x: number;
  y: number;
  a: number;
  t: number;
}

export interface Grenade {
  active: boolean;
  x: number;
  y: number;
  z: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  totalLife: number;
  life: number;
  radius: number;
  damage: number;
  vx: number;
  vy: number;
  maxZ: number;
  rot: number;
}

export interface Ability {
  id: string;
  type: 'passive' | 'active';
  name: string;
  desc: string;
  icon: string;
  rarity: string;
  cd?: number;
  apply?: () => void;
  trigger?: () => void;
}

export interface LeaderboardEntry {
  n: string;
  s: number;
  w: number;
}

export type GameState = 'menu' | 'playing' | 'dying' | 'paused' | 'over' | 'victory';
