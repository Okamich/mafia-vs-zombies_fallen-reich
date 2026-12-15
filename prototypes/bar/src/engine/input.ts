import {locked} from '../game/alley'
import { initAudio } from './audio';

export interface MouseState {
  x: number;
  y: number;
  down: boolean;
}

export const keys: Record<string, boolean> = {};
export const mouse: MouseState = {
  x: typeof window !== 'undefined' ? window.innerWidth / 2 : 400,
  y: typeof window !== 'undefined' ? window.innerHeight / 2 : 300,
  down: false,
};

/**
 * Инициализирует все обработчики событий ввода для PC (клавиатура и мышь)
 */
export function initInputListeners(callbacks: {
  toggleMute: () => void;
  switchWeapon: (idx: number) => void;
  useActiveSkill: (idx: number) => void;
  startReload: () => void;
  doDodge: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  startGame: () => void;
  getState: () => string;
}): void {
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === 'INPUT') return;
    if(locked()&&callbacks.getState()==='playing'&&!['Escape','KeyP','KeyM'].includes(e.code))return
    keys[e.code] = true;

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === 'KeyM') callbacks.toggleMute();
    if (e.code === 'Digit1' || e.code === 'Numpad1' || e.code === 'Key1') callbacks.switchWeapon(0);
    if (e.code === 'Digit2' || e.code === 'Numpad2' || e.code === 'Key2') callbacks.switchWeapon(1);
    if (e.code === 'Digit3' || e.code === 'Numpad3' || e.code === 'Key3') callbacks.switchWeapon(2);
    if (e.code === 'KeyQ') callbacks.useActiveSkill(0);
    if (e.code === 'KeyE') callbacks.useActiveSkill(1);

    const st = callbacks.getState();
    if (st === 'playing') {
      if (e.code === 'KeyR') callbacks.startReload();
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') callbacks.doDodge();
      if (e.code === 'KeyP' || e.code === 'Escape') callbacks.pauseGame();
    } else if (st === 'paused') {
      if (e.code === 'KeyP' || e.code === 'Escape') {
        callbacks.resumeGame();
      }
    } else if (st === 'menu') {
      const settOv = document.getElementById('settingsOv');
      const loadOv = document.getElementById('loadGameOv');
      const isSettOpen = settOv && !settOv.classList.contains('hidden');
      const isLoadOpen = loadOv && !loadOv.classList.contains('hidden');

      if (e.code === 'Escape') {
        if (isSettOpen && settOv) settOv.classList.add('hidden');
        if (isLoadOpen && loadOv) loadOv.classList.add('hidden');
        return;
      }

      if ((e.code === 'Enter' || e.code === 'Space') && !isSettOpen && !isLoadOpen) {
        initAudio();
        callbacks.startGame();
      }
    } else if (st === 'over' && (e.code === 'KeyR' || e.code === 'Enter')) {
      callbacks.startGame();
    }
  });

  window.addEventListener('keyup', (e: KeyboardEvent) => {
    keys[e.code] = false;
  });

  window.addEventListener('mousemove', (e: MouseEvent) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener('mousedown', (e: MouseEvent) => {
    if (e.button === 0 && !locked()) {
      initAudio();
      mouse.down = true;
    }
  });

  window.addEventListener('mouseup', (e: MouseEvent) => {
    if (e.button === 0) {
      mouse.down = false;
    }
  });

  window.addEventListener('blur', () => {
    mouse.down = false;
    if (callbacks.getState() === 'playing') callbacks.pauseGame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && callbacks.getState() === 'playing') callbacks.pauseGame();
  });
}
