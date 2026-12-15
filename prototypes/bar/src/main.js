import {WEAPONS} from './data/weapons.js'
import {DASH_CONFIG} from './game/combat.js'
import {devMode,setDevMode} from './game/dev.js'
import { prerenderMap, shakeEnabled, setShakeEnabled } from './engine/renderer.js';
import {
  skipLevel, enterBar, startAttract, beginCampaign, retryScene, suspendCombat, campaign,
  startGame,
  pauseGame,
  resumeGame,
  saveScore,
  saveVictoryScore,
  frame,
} from './game/gameLoop.js';
import { initInputListeners } from './engine/input.js';
import { setMuted, muted, initAudio, S } from './engine/audio.js';
import {
  switchWeapon,
  startReload,
  doDodge,
} from './game/combat.js';
import {
  useActiveSkill,
} from './game/abilities.js';
import {
  showOv,
  renderLB,
  $,
} from './game/ui.js';
import { state, player, getBest, loadLB } from './game/state.js';
function toggleMute()       {
  setMuted(!muted);
  const btn = $('muteBtn');
  if (btn) btn.textContent = muted ? '🔇 ЗВУК' : '🔊 ЗВУК';
  const settBtn = $('settMuteBtn');
  if (settBtn) settBtn.textContent = muted ? '🔇 ЗВУК: ВЫКЛ' : '🔊 ЗВУК: ВКЛ';
}

function updateDevUI(){
  const button=$('devMode')
  if(!button)return
  button.setAttribute('aria-checked',String(devMode))
  button.textContent=devMode?'ВКЛ':'ВЫКЛ'
}

function updateSettingsUI()       {
  updateDevUI()
  const settBtn = $('settMuteBtn');
  if (settBtn) settBtn.textContent = muted ? '🔇 ЗВУК: ВЫКЛ' : '🔊 ЗВУК: ВКЛ';
  const shakeBtn = $('settShakeBtn');
  if (shakeBtn) shakeBtn.textContent = shakeEnabled ? 'ТРЯСКА: ВКЛ' : 'ТРЯСКА: ВЫКЛ';
  renderLB('lbMenu', -1);
}

function init()       {
  const toggle=$('devMode')
  if(toggle)toggle.onclick=()=>{
    if(state!=='menu')return
    setDevMode(!devMode)
    updateDevUI()
  }
  updateDevUI()
  const skip=$('devSkip')
  if(skip){
    skip.onmousedown=e=>e.stopPropagation()
    skip.onclick=()=>{skip.blur();skipLevel()}
  }
  window.addEventListener('keydown',e=>{
    if(devMode&&(e.code==='F8'||e.key==='F8')&&!e.repeat){e.preventDefault();skipLevel()}
  },true)
  // Bind event listeners to DOM buttons
  const startBtn = $('startBtn');
  if (startBtn) {
    startBtn.onclick = () => {
      initAudio();
      S.click();
      beginCampaign();
    };
  }

  const enter=$('enterBar')
  if(enter)enter.onclick=enterBar
  const direct=$('directBar')
  if(direct)direct.onclick=()=>{initAudio();startGame(1)}
  const go=$('driveBtn')
  if(go)go.onclick=()=>{
    const entry=campaign.current
    if(state!=='victory'||entry?.id!=='bar'||!campaign.complete(entry))return
    const driving=campaign.current
    const road=document.createElement('iframe')
    if(devMode)road.name='fallen-reich-dev'
    road.title='Чикаго — Индианаполис'
    road.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:99999;border:0;background:#100e14'
    road.onload=()=>road.focus()
    function openDrive(){
      road.dataset.route=campaign.current.id
      road.src='drive.html?v=08b'
    }
    let atTrack=false
    const receive=(e             )=>{
      if(e.source!==road.contentWindow)return
      if(e.data==='indy-finish'&&campaign.current===driving&&campaign.complete(driving)){
        atTrack=true
        road.title='Индианаполис · Автодром'
        road.dataset.loadout=JSON.stringify({
          weapons:WEAPONS,dash:DASH_CONFIG,muted,
          portrait:'./src/assets/images/tommy_portrait_1786275980074.jpg'
        })
        road.src='indy.html'
        return
      }
      if(atTrack&&e.data==='indy-cleared'&&campaign.current?.id==='indy'){
        campaign.complete(campaign.current)
        return
      }
      if(atTrack&&e.data==='leave-indy'&&campaign.current?.id==='drive-ohio'){
        atTrack=false
        road.title='Индианаполис — Колумбус'
        openDrive()
        return
      }
      if(e.data==='ohio-finish'&&road.dataset.route==='drive-ohio'&&campaign.current?.id==='drive-ohio'){
        campaign.complete(campaign.current)
        road.dataset.route='ohio'
        road.title='Колумбус · Поезд надежды'
        road.src='station.html'
        return
      }
      if(e.data==='station-cleared'&&road.dataset.route==='ohio'&&campaign.current?.id==='ohio'){
        campaign.complete(campaign.current)
        return
      }
      if(e.data==='leave-station'&&road.dataset.route==='ohio'&&campaign.current?.id==='drive-pittsburgh'){
        road.title='Колумбус — Питтсбург'
        openDrive()
        return
      }
      if((e.data==='pittsburgh-finish'||e.data==='rescue-ready')&&road.dataset.route==='drive-pittsburgh'&&campaign.current?.id==='drive-pittsburgh'){
        campaign.complete(campaign.current)
        road.dataset.route='rescue'
        road.title='Питтсбург · Путь к апартаментам'
        if(e.data==='pittsburgh-finish')road.src='rescue.html?v=08b'
        return
      }
      if(e.data==='rescue-cleared'&&road.dataset.route==='rescue'&&campaign.current?.id==='rescue'){
        campaign.complete(campaign.current)
        return
      }
      if(e.data!=='indy-menu')return
      window.removeEventListener('message',receive)
      road.remove()
      startAttract()
      suspendCombat(false)
    }
    window.addEventListener('message',receive)
    suspendCombat(true)
    openDrive()
    document.body.appendChild(road)
  }
  const loadGameBtn = $('loadGameBtn');
  if (loadGameBtn) {
    loadGameBtn.onclick = () => {
      initAudio();
      S.click();
      const bestScore = getBest();
      const lb = loadLB();
      const topPlayer = lb.length ? lb[0] : null;
      const loadInfoEl = $('loadGameInfo');
      if (loadInfoEl) {
        loadInfoEl.innerHTML = `
          <div style="margin-bottom:8px"><b style="color:var(--gold)">СТАТУС ДОСЬЕ СПИКИЗИ:</b></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>ЛУЧШИЙ РЕКОРД ОЧКОВ:</span> <b style="color:#fffae0">${bestScore} PTS</b></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>МАКСИМАЛЬНЫЙ РАНГ:</span> <b style="color:#fffae0">${topPlayer ? `${topPlayer.n} (ВОЛНА ${topPlayer.w || 1})` : 'НЕТ ДАННЫХ'}</b></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:8px"><span>ДОСТУПНЫЙ АРСЕНАЛ:</span> <b style="color:#2ec4b6">ПИСТОЛЕТ, ТОММИ-ГАН, ОБРЕЗ</b></div>
          <div style="font-size:11.5px;color:#cbbb92;border-top:1px dashed #4d3b1c;padding-top:8px">
            Готовы вернуться в подпольный бар и продолжить оборону от нежити?
          </div>
        `;
      }
      showOv('loadGameOv', true);
    };
  }

  const confirmLoadBtn = $('confirmLoadBtn');
  if (confirmLoadBtn) {
    confirmLoadBtn.onclick = () => {
      initAudio();
      S.click();
      showOv('loadGameOv', false);
      startGame();
    };
  }

  const closeLoadBtn = $('closeLoadBtn');
  if (closeLoadBtn) {
    closeLoadBtn.onclick = () => {
      S.click();
      showOv('loadGameOv', false);
    };
  }

  const settingsBtn = $('settingsBtn');
  if (settingsBtn) {
    settingsBtn.onclick = () => {
      initAudio();
      S.click();
      updateSettingsUI();
      showOv('settingsOv', true);
    };
  }

  const closeSettingsBtn = $('closeSettingsBtn');
  if (closeSettingsBtn) {
    closeSettingsBtn.onclick = () => {
      S.click();
      showOv('settingsOv', false);
    };
  }

  const settMuteBtn = $('settMuteBtn');
  if (settMuteBtn) {
    settMuteBtn.onclick = () => {
      initAudio();
      toggleMute();
    };
  }

  const settShakeBtn = $('settShakeBtn');
  if (settShakeBtn) {
    settShakeBtn.onclick = () => {
      initAudio();
      S.click();
      setShakeEnabled(!shakeEnabled);
      updateSettingsUI();
    };
  }

  const resumeBtn = $('resumeBtn');
  if (resumeBtn) resumeBtn.onclick = () => resumeGame();

  const restartBtn1 = $('restartBtn1');
  if (restartBtn1) restartBtn1.onclick = retryScene;

  const menuBtn1 = $('menuBtn1');
  if (menuBtn1) menuBtn1.onclick = () => { S.click(); startAttract(); };

  const againBtn = $('againBtn');
  if (againBtn) againBtn.onclick = retryScene;

  const menuBtn2 = $('menuBtn2');
  if (menuBtn2) menuBtn2.onclick = () => { S.click(); startAttract(); };

  // Victory screen buttons
  const replayMissionBtn = $('replayMissionBtn');
  if (replayMissionBtn) {
    replayMissionBtn.onclick = () => {
      initAudio();
      S.click();
      startGame(1);
    };
  }

  const victoryMenuBtn = $('victoryMenuBtn');
  if (victoryMenuBtn) {
    victoryMenuBtn.onclick = () => {
      S.click();
      startAttract();
    };
  }

  const vicSaveNameBtn = $('vicSaveNameBtn');
  if (vicSaveNameBtn) {
    vicSaveNameBtn.onclick = () => {
      saveVictoryScore();
    };
  }

  const pauseBtn = $('pauseBtn');
  if (pauseBtn) pauseBtn.onclick = () => {
    initAudio();
    if (state === 'playing') pauseGame();
    else if (state === 'paused') resumeGame();
  };

  const escBtn = $('escBtn');
  if (escBtn) escBtn.onclick = () => {
    initAudio();
    if (state === 'playing') pauseGame();
    else if (state === 'paused') resumeGame();
  };

  const ammoBox = $('ammoBox');
  if (ammoBox) ammoBox.onclick = () => {
    const nextIdx = (player.wepIdx + 1) % 3;
    switchWeapon(nextIdx);
  };

  const slotQBox = $('slotQBox');
  if (slotQBox) slotQBox.onclick = () => {
    initAudio();
    useActiveSkill(0);
  };

  const slotEBox = $('slotEBox');
  if (slotEBox) slotEBox.onclick = () => {
    initAudio();
    useActiveSkill(1);
  };

  const muteBtn = $('muteBtn');
  if (muteBtn) muteBtn.onclick = () => {
    initAudio();
    toggleMute();
  };

  const saveNameBtn = $('saveNameBtn');
  if (saveNameBtn) saveNameBtn.onclick = () => saveScore();

  const wepBtn1 = $('wepBtn1');
  if (wepBtn1) wepBtn1.onclick = () => switchWeapon(0);

  const wepBtn2 = $('wepBtn2');
  if (wepBtn2) wepBtn2.onclick = () => switchWeapon(1);

  const wepBtn3 = $('wepBtn3');
  if (wepBtn3) wepBtn3.onclick = () => switchWeapon(2);

  // Initialize inputs
  initInputListeners({
    toggleMute,
    switchWeapon,
    useActiveSkill,
    startReload,
    doDodge,
    pauseGame,
    resumeGame,
    startGame: retryScene,
    getState: () => state,
  });

  // Start game engine
  prerenderMap();
  startAttract();
  requestAnimationFrame(frame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
