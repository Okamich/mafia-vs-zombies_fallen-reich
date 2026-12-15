import { TS, MW, MH, WORLD_W, WORLD_H, clamp } from '../utils/math.js';
import { grid } from '../data/enemies.js';
import { camX, camY } from './state.js';
import { renderState } from '../engine/renderer.js';

                                 
            
            
            
 

/**
 * Проверяет и резолвит коллизии физической сущности (игрока или врага) со стенами и укрытиями карты
 */
export function collide(e                )       {
  const r = e.r;
  const x0 = Math.max(0, ((e.x - r) / TS) | 0);
  const x1 = Math.min(MW - 1, ((e.x + r) / TS) | 0);
  const y0 = Math.max(0, ((e.y - r) / TS) | 0);
  const y1 = Math.min(MH - 1, ((e.y + r) / TS) | 0);

  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (!grid[ty * MW + tx]) continue;
      const cx = clamp(e.x, tx * TS, (tx + 1) * TS);
      const cy = clamp(e.y, ty * TS, (ty + 1) * TS);
      const dx = e.x - cx;
      const dy = e.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        if (d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const p = (r - d) / d;
          e.x += dx * p;
          e.y += dy * p;
        } else {
          e.y = ty * TS - r;
        }
      }
    }
  }
  e.x = clamp(e.x, r, WORLD_W - r);
  e.y = clamp(e.y, r, WORLD_H - r);
}

/**
 * Перемещает сущность на вектор (dx, dy) со сдвигом по осям и последовательной проверкой столкновений
 */
export function moveEntity(e                , dx        , dy        )       {
  e.x += dx;
  collide(e);
  e.y += dy;
  collide(e);
}

/**
 * Переводит экранные координаты мыши/касания (sx, sy) в глобальные мировые координаты игрового пространства
 */
export function worldFromScreen(sx        , sy        )                           {
  return {
    x: (sx - renderState.W / 2) / renderState.zoom + camX,
    y: (sy - renderState.H / 2) / renderState.zoom + camY,
  };
}
