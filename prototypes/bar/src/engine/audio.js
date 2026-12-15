import { rnd } from '../utils/math.js';

                              
                          
                         
                           
                    
                     
                  
                   
                   
                    
                   
                    
                    
                    
                    
                     
 

let AC                      = null;
let master                  = null;
export let muted = false;
let noiseBuf                     = null;

try {
  muted = localStorage.getItem('drMute') === '1';
} catch (e) {
  // Ignore
}

/**
 * Инициализирует веб-аудио контекст (Web Audio API) и генератор шума для синтеза звуков
 */
export function initAudio()       {
  if (AC) {
    if (AC.state === 'suspended') {
      AC.resume();
    }
    return;
  }
  try {
    const AudioCtx = window.AudioContext || (window                                                          ).webkitAudioContext;
    AC = new AudioCtx();
    master = AC.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(AC.destination);

    noiseBuf = AC.createBuffer(1, AC.sampleRate * 1, AC.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = Math.random() * 2 - 1;
    }
  } catch (e) {
    // Ignore audio error
  }
}

/**
 * Переключает режим без звука (Mute) и сохраняет настройку в локальном хранилище
 */
export function setMuted(value         )       {
  muted = value;
  if (master) {
    master.gain.value = muted ? 0 : 0.5;
  }
  try {
    localStorage.setItem('drMute', muted ? '1' : '0');
  } catch (e) {
    // Ignore
  }
}

/**
 * Синтезирует тональный звук с помощью осциллятора с частотной и амплитудной модуляцией
 */
function tone(type                , f0        , f1        , dur        , vol        , delay         )       {
  if (!AC || muted || !master) return;
  const t = AC.currentTime + (delay || 0);
  const o = AC.createOscillator();
  const g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/**
 * Синтезирует шумовой эффект с фильтрацией (выстрелы, взрывы, шорохи)
 */
function noiseS(dur        , vol        , fc        , type                   , delay         )       {
  if (!AC || muted || !master || !noiseBuf) return;
  const t = AC.currentTime + (delay || 0);
  const s = AC.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = AC.createBiquadFilter();
  f.type = type || 'lowpass';
  f.frequency.value = fc;
  const g = AC.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(master);
  s.start(t);
  s.stop(t + dur + 0.02);
}

/**
 * Объект звукового движка с функциями воспроизведения звуковых эффектов
 */
export const S              = {
  /** Выстрел из пистолета M1911 */
  shootPistol() {
    noiseS(0.07, 0.35, 2200, 'lowpass');
    tone('square', rnd(380, 440), 130, 0.07, 0.2);
  },
  /** Выстрел из автомата Томми-ган */
  shootTommy() {
    noiseS(0.05, 0.3, 2800, 'highpass');
    tone('square', rnd(420, 480), 180, 0.05, 0.18);
  },
  /** Выстрел из дробовика */
  shootShotgun() {
    noiseS(0.18, 0.55, 1200, 'lowpass');
    tone('sawtooth', 160, 45, 0.18, 0.4);
  },
  /** Щелчок пустого магазина */
  empty() {
    tone('square', 900, 600, 0.04, 0.12);
  },
  /** Звук перезарядки оружия */
  reload() {
    noiseS(0.04, 0.3, 3000, 'highpass');
    noiseS(0.05, 0.3, 2600, 'highpass', 0.16);
    noiseS(0.06, 0.35, 3200, 'highpass', 0.62);
  },
  /** Звук попадания по врагу */
  hit() {
    noiseS(0.06, 0.3, 700, 'lowpass');
  },
  /** Звук уничтожения врага */
  kill() {
    noiseS(0.18, 0.45, 500, 'lowpass');
    tone('sine', 200, 55, 0.22, 0.35);
  },
  /** Звук получения урона игроком */
  hurt() {
    tone('sawtooth', 300, 110, 0.2, 0.4);
    noiseS(0.15, 0.35, 900, 'lowpass');
  },
  /** Рык зомби */
  growl() {
    tone('sawtooth', rnd(55, 80), 42, 0.55, 0.3);
  },
  /** Сигнал начала новой волны */
  wave() {
    tone('sawtooth', 196, 196, 0.3, 0.25);
    tone('sawtooth', 147, 147, 0.45, 0.3, 0.28);
  },
  /** Звук совершения рывка (Dodge/Dash) */
  dodge() {
    noiseS(0.18, 0.3, 500, 'bandpass');
  },
  /** Звук клика по кнопке меню */
  click() {
    tone('square', 700, 500, 0.03, 0.15);
  },
  /** Звук биения сердца при низком здоровье */
  heart() {
    tone('sine', 55, 40, 0.12, 0.5);
  },
  bonus() {
    tone('sine', 520, 780, 0.12, 0.2);
    tone('sine', 780, 1040, 0.14, 0.2, 0.12);
  },
  pickup() {
    tone('sine', 440, 880, 0.12, 0.25);
    tone('sine', 880, 1320, 0.16, 0.3, 0.1);
  },
};
