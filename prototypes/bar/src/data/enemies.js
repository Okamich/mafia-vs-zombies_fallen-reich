                                                     
import { MW, MH, TS } from '../utils/math.js';

export const ETYPES                                  = {
  grunt: { hp: 34, speed: 58, r: 13, dmg: 12, pts: 100, coat: '#4a4f42', skin: '#7f8f6d' },
  runner: { hp: 16, speed: 118, r: 10, dmg: 8, pts: 150, coat: '#55452f', skin: '#8a9a70' },
  brute: { hp: 150, speed: 40, r: 20, dmg: 28, pts: 400, coat: '#39415a', skin: '#6f7f62' },
  miniboss: { hp: 550, speed: 48, r: 28, dmg: 32, pts: 1500, coat: '#800e13', skin: '#d8e2dc' },
};

export const grid = new Uint8Array(MW * MH);

/**
 * Заполняет прямоугольную область сетки карты определенным типом плитки (по умолчанию 1 - стена)
 */
export function rect(x        , y        , w        , h        , t         = 1)       {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      if (i >= 0 && j >= 0 && i < MW && j < MH) {
        grid[j * MW + i] = t;
      }
    }
  }
}

// Map initialization
rect(0, 0, MW, 1);
rect(0, MH - 1, MW, 1);
rect(0, 0, 1, MH);
rect(MW - 1, 0, 1, MH);

rect(7, 1, 1, 3);
rect(7, 6, 1, 5);
rect(7, 13, 1, 4);
rect(7, 19, 1, 2);

rect(22, 1, 1, 3);
rect(22, 6, 1, 5);
rect(22, 13, 1, 4);
rect(22, 19, 1, 2);

rect(12, 10, 7, 1);
rect(18, 11, 1, 3);
rect(12, 7, 6, 1);
rect(13, 2, 4, 1);

rect(10, 7, 1, 1);
rect(19, 7, 1, 1);
rect(10, 14, 1, 1);
rect(19, 14, 1, 1);

rect(9, 17, 4, 1);
rect(17, 17, 4, 1);

[
  [3, 3],
  [4, 3],
  [3, 4],
  [26, 3],
  [25, 4],
  [3, 18],
  [4, 17],
  [26, 18],
  [25, 18],
  [14, 4],
].forEach((p) => rect(p[0], p[1], 1, 1, 2));

/**
 * Проверяет, является ли плитка с координатами (tx, ty) непроходимым препятствием (стеной или укрытием)
 */
export const solid = (tx        , ty        )          =>
  tx < 0 || ty < 0 || tx >= MW || ty >= MH || grid[ty * MW + tx] > 0;

                       
            
            
            
            
 

export const LAMPS         = [
  [5, 5],
  [14, 3],
  [24, 5],
  [9, 11],
  [20, 11],
  [5, 16],
  [24, 16],
  [14, 15],
].map((p) => ({ x: (p[0] + 0.5) * TS, y: (p[1] + 0.5) * TS, f: Math.random() * 9, r: 115 }));

export const SPAWNS = [
  [2, 10],
  [27, 10],
  [14, 1],
  [14, 20],
  [2, 2],
  [27, 19],
].map((p) => ({ x: (p[0] + 0.5) * TS, y: (p[1] + 0.5) * TS }));
