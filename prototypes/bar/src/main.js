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
  const missions=$('missions')                     
  const picker=$('missionsBtn')
  picker.onclick=()=>{picker.blur();missions.showModal();missions.scrollTop=0}
  $('closeMissions').onclick=()=>missions.close()
  window.addEventListener('keydown',e=>{
    if(missions.open||e.target===picker)e.stopImmediatePropagation()
  },true)
  for(const id of ['alley','bar','drive-indy','indy','drive-ohio','ohio','drive-pittsburgh','rescue','apartments','departure','newark','arrival','chrysler','boss','port']){
    $('pick-'+id).onclick=()=>{
      if(state!=='menu')return
      missions.close()
      picker.blur()
      initAudio()
      beginCampaign(id)
      if(id!=='alley'&&id!=='bar')mountScene()
    }
  }
  const go=$('driveBtn')
  if(go)go.onclick=()=>{
    const entry=campaign.current
    if(state!=='victory'||entry?.id!=='bar'||!campaign.complete(entry))return
    mountScene()
  }
  function mountScene(){
    const road=document.createElement('iframe')
    if(devMode)road.name='fallen-reich-dev'
    road.dataset.loadout=JSON.stringify({
      weapons:WEAPONS,dash:DASH_CONFIG,muted,
      portrait:'./src/assets/images/tommy_portrait_1786275980074.jpg'
    })
    road.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:99999;border:0;background:#100e14'
    road.onload=()=>road.focus()
    function openScene(alreadyLoaded=false){
      const id=campaign.current.id
      road.dataset.route=id
      road.title={
        'drive-indy':'Чикаго — Индианаполис',indy:'Индианаполис · Автодром',
        'drive-ohio':'Индианаполис — Колумбус',ohio:'Колумбус · Поезд надежды',
        'drive-pittsburgh':'Колумбус — Питтсбург',rescue:'Питтсбург · Путь к апартаментам',
        apartments:'Питтсбург · Квартира 501',departure:'Поезд · Отправление',
        newark:'Ньюарк · Посадка пассажиров',arrival:'Нью-Йорк · Прибытие',chrysler:'Крайслер-билдинг · Подъём',boss:'Пентхаус · Дон Солонни',port:'Порт · Мёртвая гавань'
      }[id]
      if(alreadyLoaded)return
      if(id==='indy')road.src='indy.html'
      else if(id==='ohio')road.src='station.html'
      else if(id==='arrival')road.src='arrival.html?v=13'
      else if(id==='chrysler')road.src='chrysler.html?v=14'
      else if(id==='boss')road.src='boss.html?v=0.1.1'
      else if(id==='port')road.src='port.html?v=0.1.1'
      else if(id==='newark')road.src='newark.html?v=12'
      else if(id==='departure')road.src='departure.html?v=11'
      else if(id==='apartments')road.src='apartments.html'
      else if(id==='rescue')road.src='rescue.html?v=09'
      else road.src='drive.html?v=0.1.1'
    }
    const receive=(e             )=>{
      if(e.source!==road.contentWindow)return
      const route=road.dataset.route
      const entry=campaign.current
      if(e.data==='indy-menu'){
        window.removeEventListener('message',receive)
        road.remove()
        startAttract()
        suspendCombat(false)
        return
      }
      if(!entry)return
      if(route==='port'&&entry.id==='escape'&&e.data==='escape-cleared'){campaign.complete(entry);return}
      if(route==='rescue'&&entry.id==='apartments'&&e.data==='enter-building'){
        openScene()
        return
      }
      if(route==='apartments'&&entry.id==='apartments'&&e.data==='start-escort'){
        road.dataset.route='escort'
        road.title='Питтсбург · Эвакуация на вокзал'
        road.src='escort.html?v=10'
        return
      }
      if(route==='escort'&&e.data?.type==='escort-cleared'){
        road.dataset.survivors=JSON.stringify(e.data.survivors)
        if(entry.id==='apartments')campaign.complete(entry)
        return
      }
      if(route==='escort'&&entry.id==='departure'&&e.data==='board-train'){
        openScene()
        return
      }
      if(route==='departure'&&entry.id==='departure'&&e.data==='departure-cleared'){
        campaign.complete(entry)
        return
      }
      if(route==='departure'&&entry.id==='newark'&&e.data==='enter-newark'){
        openScene()
        return
      }
      if(route==='newark'&&e.data?.type==='newark-cleared'){
        road.dataset.boarded=String(e.data.saved)
        if(entry.id==='newark')campaign.complete(entry)
        return
      }
      if(route==='newark'&&entry.id==='arrival'&&e.data==='enter-arrival'){
        openScene()
        return
      }
      if(route==='arrival'&&entry.id==='arrival'&&e.data==='arrival-cleared'){
        campaign.complete(entry)
        return
      }
      if(route==='arrival'&&entry.id==='chrysler'&&e.data==='enter-chrysler'){openScene();return}
      if(route==='chrysler'&&entry.id==='chrysler'&&e.data==='chrysler-cleared'){campaign.complete(entry);return}
      if(route==='chrysler'&&entry.id==='boss'&&e.data==='enter-boss'){openScene();return}
      if(route==='boss'&&entry.id==='boss'&&e.data==='boss-cleared'){campaign.complete(entry);return}
      if(route==='boss'&&entry.id==='port'&&e.data==='enter-port'){openScene();return}
      if(route==='port'&&entry.id==='port'&&e.data==='port-cleared'){campaign.complete(entry);return}
      if(route===entry.id){
        if((route==='drive-indy'&&e.data==='indy-finish')||
           (route==='drive-ohio'&&e.data==='ohio-finish')||
           (route==='drive-pittsburgh'&&['pittsburgh-finish','rescue-ready'].includes(e.data))){
          if(campaign.complete(entry))openScene(e.data==='rescue-ready')
          return
        }
        if((route==='indy'&&e.data==='indy-cleared')||
           (route==='ohio'&&e.data==='station-cleared')||
           (route==='rescue'&&e.data==='rescue-cleared')){
          campaign.complete(entry)
          return
        }
      }
      if((route==='indy'&&entry.id==='drive-ohio'&&e.data==='leave-indy')||
         (route==='ohio'&&entry.id==='drive-pittsburgh'&&e.data==='leave-station')){
        openScene()
        return
      }
    }
    window.addEventListener('message',receive)
    suspendCombat(true)
    openScene()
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
