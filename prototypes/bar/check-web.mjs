import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const page=readFileSync(new URL('./dist/Millies-Bar.html',import.meta.url),'utf8')
const {imports}=JSON.parse(page.match(/<script type="importmap">(.+?)<\/script>/)[1])
globalThis.barArt=JSON.parse(page.match(/globalThis.barArt=(.+?)<\/script>/)[1])
registerHooks({resolve(name,ctx,next){return next(imports[name]||name,ctx)}})
const stub=new Proxy(function(){return stub},{get:(_,k)=>k==='length'?0:k==='data'?[]:k==='width'?800:k==='height'?600:stub})
const elements=new Map([...page.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,{style:{},blur:stub,getAttribute:stub,setAttribute:stub,appendChild:stub,dataset:{},querySelector:stub,classList:stub,getContext:()=>stub,children:[],querySelectorAll:()=>[],addEventListener:stub}]))
let frames=[]
Object.assign(globalThis,{window:globalThis,innerWidth:1024,innerHeight:768,addEventListener:stub,Image:class{},requestAnimationFrame:fn=>frames.push(fn),document:{addEventListener:stub,getElementById:id=>elements.get(id),createElement:()=>stub,querySelectorAll:()=>[]}})
const mode=process.argv.includes('dev')
const storage=new Map()
globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
const handlers={}
globalThis.addEventListener=(name,fn)=>{if(name==='keydown')(handlers[name]??=[]).push(fn)}
const skip=()=>handlers.keydown.forEach(fn=>fn({target:{tagName:'BODY'},code:'F8',preventDefault:stub}))
await import('bar/src/main.js')
const game=await import('bar/src/game/state.js')
const toggle=()=>{
  for(const button of ['settingsBtn','devMode','closeSettingsBtn'])elements.get(button).onclick()
}
assert.equal(elements.get('devMode').textContent,'ВЫКЛ')
if(mode){
  toggle()
  assert.equal(elements.get('devMode').textContent,'ВКЛ')
  assert.equal(storage.get('fallen-reich.dev'),'on')
}
for(const [key,expected] of [['startBtn','playing'],['escBtn','paused'],['resumeBtn','playing'],['escBtn','paused'],['menuBtn1','menu'],['startBtn','playing']]){
  elements.get(key).onclick()
  assert.equal(game.state,expected)
  assert.equal(frames.length,1)
  frames.shift()(performance.now())
}
console.log('PASS: portable modules, menu, pause, resume, re-entry, one frame loop')
const loop=await import('bar/src/game/gameLoop.js')
const {mouse,keys}=await import('bar/src/engine/input.js')
const {enemyPool}=await import('bar/src/game/pools.js')
const combat=await import('bar/src/game/combat.js')
assert.equal(loop.campaign.current.id,'alley')
combat.hurtPlayer(100)
if(mode){
  assert.equal(game.player.hp,100)
  assert.equal(game.state,'playing')
  elements.get('escBtn').onclick()
  elements.get('restartBtn1').onclick()
}else{
assert.equal(game.state,'dying')
loop.gameOver()
elements.get('againBtn').onclick()
}
assert.equal(game.mission,0)
assert.equal(game.player.hp,100)
const alley=await import('bar/src/game/alley.js')
const renderer=await import('bar/src/engine/renderer.js')
const advance=n=>{for(let i=0;i<n;i++)loop.update(1/60)}
if(mode){
  elements.get('devSkip').onclick()
  assert.equal(alley.travelling(),true)
}else{
skip()
assert.equal(alley.travelling(),false)
keys.KeyD=true
mouse.down=true
for(let i=0;i<15;i++){
  advance(60)
  renderer.render(false,0,0)
  assert.equal(game.player.x,720)
  assert.equal(game.shotsFired,0)
  assert.equal(enemyPool.filter(e=>e.active).length,0)
}
advance(63)
assert.equal(alley.locked(),false)
mouse.x=520;mouse.y=48;mouse.down=true
advance(12);mouse.down=false;advance(16)
assert.ok(game.shotsFired>0)
assert.equal(game.kills,0)
assert.equal(enemyPool.filter(e=>e.active).length,2)
for(let i=0;i<230&&game.kills===0;i++){
  const target=enemyPool.find(e=>e.active&&!e.dead)
  mouse.x=512+(target.x-game.player.x)*renderer.renderState.zoom
  mouse.y=384+(target.y-game.player.y)*renderer.renderState.zoom
  mouse.down=i%18<9
  loop.update(1/60)
}
assert.equal(game.kills,1)
assert.ok(enemyPool.filter(e=>e.active&&!e.dead).length>=4)
mouse.down=false
keys.KeyD=true
for(let i=0;i<180&&!alley.travelling();i++)loop.update(1/60)
assert.equal(alley.travelling(),true)
}
advance(120)
renderer.render(false,0,0)
elements.get('enterBar').onclick()
assert.equal(game.mission,0)
assert.equal(alley.arrived(),false)
advance(260)
assert.ok(alley.arrived())
renderer.render(false,0,0)
const hp=game.player.hp
advance(3600)
assert.equal(game.player.hp,hp)
assert.equal(game.mission,0)
elements.get('enterBar').onclick()
elements.get('enterBar').onclick()
assert.equal(loop.campaign.current.id,'bar')
assert.equal(game.wave,1)
assert.equal(game.kills,0)
assert.ok(!keys.KeyD)
if(mode){
  assert.equal(game.state,'playing')
  const p=game.player
  const {WEAPONS}=await import('bar/src/data/weapons.js')
  const {updateHUD}=await import('bar/src/game/ui.js')
  const unlocked=p.unlocked.slice()
  for(const [i,weapon] of WEAPONS.entries()){
    p.unlocked[i]=true
    combat.switchWeapon(i)
    p.mags[i]=weapon.magSize
    p.fireCd=0
    const reserve=p.reserves[i]
    const before=game.shotsFired
    mouse.down=true
    for(let n=0;n<600;n++)loop.updatePlayer(1/60)
    assert.ok(game.shotsFired-before>weapon.magSize,weapon.id)
    assert.equal(p.mags[i],weapon.magSize)
    assert.equal(p.reserves[i],reserve)
    combat.startReload()
    assert.equal(p.reloadT,0)
    updateHUD()
    assert.equal(elements.get('ammoMax').textContent,'∞')
    mouse.down=false
    const stopped=game.shotsFired
    for(let n=0;n<90;n++)loop.updatePlayer(1/60)
    assert.equal(game.shotsFired,stopped)
  }
  p.unlocked=unlocked
  combat.switchWeapon(0)
  for(let i=0;i<8;i++){
    combat.doDodge()
    assert.ok(p.dashT>0)
    assert.equal(p.dashEnergy,p.maxDashEnergy)
    for(let n=0;n<60;n++)loop.updatePlayer(1/60)
  }
  combat.hurtPlayer(9999)
  assert.equal(p.hp,p.maxHp)
  const {getEnemy,getGrenade}=await import('bar/src/game/pools.js')
  const {updateAbilitiesAndEffects}=await import('bar/src/game/abilities.js')
  const enemy=Object.assign(getEnemy(),{x:200,y:200,hp:20000,r:12,dead:false})
  combat.hitEnemy(enemy,4,true)
  assert.equal(enemy.hp,10001)
  Object.assign(getGrenade(),{life:0,startX:200,startY:200,targetX:201,targetY:203,radius:55,damage:80})
  updateAbilitiesAndEffects(.02)
  assert.equal(enemy.hp,2)
  loop.pauseGame()
  elements.get('devSkip').onclick()
  assert.equal(game.state,'victory')
  assert.equal(game.toSpawn,0)
  assert.ok(!enemyPool.some(e=>e.active))
  elements.get('replayMissionBtn').onclick()
  skip()
}else for(let i=0;i<10000&&game.state==='playing';i++){
  loop.update(1/60)
  for(const enemy of enemyPool)if(enemy.active&&!enemy.dead)combat.killEnemy(enemy)
}
assert.equal(game.state,'victory')
let mounted,receive
document.body={appendChild:f=>mounted=f}
document.createElement=()=>({style:{},dataset:{},contentWindow:{},remove(){mounted=null}})
globalThis.addEventListener=(name,fn)=>{if(name==='message')receive=fn}
globalThis.removeEventListener=()=>{}
const audio=await import('bar/src/engine/audio.js')
if(!mode)audio.setMuted(true)
elements.get('driveBtn').onclick()
assert.equal(JSON.parse(mounted.dataset.loadout).muted,!mode)
function checkRoadAudio(w){
 assert.equal(w.isMuted(),!mode)
 assert.equal(nodes.bSound.textContent,mode?'♪':'✕')
 nodes.bSound.click({stopPropagation:stub})
 assert.equal(w.isMuted(),mode)
 nodes.bSound.click({stopPropagation:stub})
}
assert.equal(loop.campaign.current.id,'drive-indy')
assert.ok(mounted.srcdoc.includes('INDIANAPOLIS'))
frames.shift()(performance.now())
assert.equal(frames.length,0)
const {runInNewContext}=await import('node:vm')
const roadFrames=[],roadEvents={},nodes={}
const roadWindow={frameElement:mounted,name:mounted.name,setTimeout:stub,parent:{postMessage:data=>receive({source:mounted.contentWindow,data})},
  addEventListener:(name,fn)=>roadEvents[name]=fn,
  performance,innerWidth:1024,innerHeight:768,
  requestAnimationFrame:fn=>roadFrames.push(fn),
  document:{addEventListener:stub,createElement:()=>({getContext:()=>stub}),
    getElementById:id=>nodes[id]??={style:{},classList:stub,getContext:()=>stub,addEventListener:(k,fn)=>nodes[id][k]=fn}}}
roadWindow.window=roadWindow
const driveCode=mounted.srcdoc.match(/<script>([\s\S]+?)<\/script>/)[1]
runInNewContext(driveCode.replace('reset();renderBoards();fit();',`
  window.isMuted=()=>muted;window.forceWin=winGame;window.collide=()=>{const z={x:10,y:10};zombies.push(z);zombieHit(z);crash();return [hp,state]}
  reset();renderBoards();fit();`),roadWindow,{timeout:3000})
for(let i=0;i<90;i++)roadFrames.shift()(performance.now()+i*16)
checkRoadAudio(roadWindow)
assert.ok(!nodes.dbg?.textContent,nodes.dbg?.textContent)
if(mode){
  assert.deepEqual([...roadWindow.collide()],[3,'playing'])
  nodes.testFinish.click()
}else{
  roadEvents.keydown({code:'F8',preventDefault:stub})
  assert.equal(loop.campaign.current.id,'drive-indy')
  roadWindow.forceWin()
}
for(let i=90;i<210;i++)roadFrames.shift()(performance.now()+i*16)
assert.equal(nodes.bIndy.hidden,false)
assert.equal(loop.campaign.current.id,'drive-indy')
nodes.bIndy.click()
assert.equal(loop.campaign.current.id,'indy')
assert.ok(mounted.srcdoc.includes('НА АВТОДРОМ'))
const trackEls={},trackEvents={},trackFrames=[]
const trackWindow={...roadWindow,frameElement:mounted,navigator:{maxTouchPoints:0},localStorage,
  requestAnimationFrame:fn=>trackFrames.push(fn),
  addEventListener:(name,fn)=>trackEvents[name]=fn,
  document:{...roadWindow.document,getElementById:id=>trackEls[id]??={
    style:{},classList:stub,clientWidth:1280,clientHeight:720,
    getContext:()=>stub,addEventListener:(k,fn)=>trackEls[id][k]=fn}}}
trackWindow.window=trackWindow
const trackScript=mounted.srcdoc.match(/<script>([\s\S]+?)<\/script>/)[1]
runInNewContext(trackScript+`
window.testTrack={finish,
  status:()=>({state,phase,partIdx,repStage,hp:player.hp,boxHp,ammo:player.weapons[player.wpn].mag}),
  hurt:()=>damagePlayer(1000),breakBox:()=>shakeBox(999),
  step(n){for(let i=0;i<n&&state==='play';i++)update(.05);hudSync(.2);render()},
  search(){
    const part=PARTS[partIdx]
    const pt=part.pts.find(x=>!x.used)
    player.x=pt.x+(part.kind==='car'?77:0);player.y=pt.y
  },
  deliver(){player.x=MECH.x;player.y=MECH.y+136},
  quiet(){zombies=[];mouse.down=0},
  shoot(){mouse.down=1}
}`,trackWindow,{timeout:5000})
const tr=trackWindow.testTrack
assert.equal(tr.status().state,'menu')
trackEls.startBtn.click()
assert.equal(tr.status().state,'play')
tr.hurt()
tr.step(30)
if(!mode){
  assert.equal(tr.status().state,'over')
  trackEls.againBtn.click()
}else{
  assert.equal(tr.status().hp,100)
  tr.shoot();tr.step(80);assert.equal(tr.status().ammo,30)
}
trackEvents.keydown({code:'Escape'})
assert.equal(tr.status().state,'pause')
trackEls.restartBtn.click()
for(let i=0;i<15&&tr.status().phase==='parts';i++){
  tr.quiet();tr.search();tr.step(62)
}
assert.equal(tr.status().phase,'deliver')
tr.quiet();tr.deliver();tr.step(2)
assert.equal(tr.status().phase,'defend')
if(mode){
  tr.breakBox()
  assert.equal(tr.status().boxHp,60)
  tr.step(450);assert.equal(tr.status().repStage,2)
  tr.step(420);assert.equal(tr.status().repStage,3)
  tr.step(400)
  assert.equal(tr.status().state,'over')
  assert.equal(loop.campaign.current.id,'drive-ohio')
  trackEls.againBtn.click();trackEls.skipIndy.onclick();tr.step(30)
  assert.equal(tr.status().state,'over')
}else{
  tr.breakBox();tr.step(30)
  assert.equal(tr.status().state,'over')
  assert.equal(loop.campaign.current.id,'indy')
}
if(!mode){
 trackEls.leaveIndy.onclick()
 assert.equal(loop.campaign.current.id,'indy')
 trackEls.againBtn.click();tr.finish();tr.step(30)
}
trackEls.leaveIndy.onclick()
assert.equal(mounted.dataset.route,'drive-ohio')
assert.equal(loop.campaign.current.id,'drive-ohio')
roadFrames.length=0
const ohioWindow={...roadWindow,frameElement:mounted}
ohioWindow.window=ohioWindow
runInNewContext(mounted.srcdoc.match(/<script>([\s\S]+?)<\/script>/)[1].replace('reset();renderBoards();fit();',
 'window.isMuted=()=>muted;window.finish=winGame;window.fail=()=>die("car");reset();renderBoards();fit();'),ohioWindow)
checkRoadAudio(ohioWindow)
assert.match(nodes.routeLabel.textContent,/COLUMBUS/)
let t=performance.now()
function advanceRoad(){for(let i=0;i<180;i++)roadFrames.shift()(t+=16)}
if(!mode){
 ohioWindow.fail();advanceRoad()
 assert.equal(loop.campaign.current.id,'drive-ohio')
 assert.equal(nodes.bIndy.hidden,true)
 nodes.bAgain.click()
 ohioWindow.finish()
}else nodes.testFinish.click()
advanceRoad()
assert.equal(nodes.overTitle.textContent,'КОЛУМБУС')
assert.equal(nodes.bIndy.hidden,false)
assert.equal(loop.campaign.current.id,'drive-ohio')
nodes.bIndy.click()
assert.equal(loop.campaign.current.id,'ohio')
assert.equal(mounted.dataset.route,'ohio')
const stationNodes={},stationEvents={}
const stationWindow={...roadWindow,frameElement:mounted,matchMedia:()=>({matches:false}),
 addEventListener:(k,f)=>stationEvents[k]=f,
 document:{...roadWindow.document,getElementById:id=>stationNodes[id]??={classList:stub,style:{},value:'Tommy',getContext:()=>stub,addEventListener:stub}}}
stationWindow.window=stationWindow
const stationCode=mounted.srcdoc.match(/<script>([\s\S]+?)<\/script>/)[1]
runInNewContext(stationCode+`
window.station={
 step(n){for(let i=0;i<n&&state==='play';i++){zR=[];update(.033)}render()},
 info:()=>({state,trainX,missionDone,workCount,returned,LOCO,CARS,STACK,DOORS}),
 lose(){engs.forEach(e=>e.hp=0)},
 walk(x,y){
   for(let i=0;i<500;i++){
    if(Math.hypot(player.x-x,player.y-y)<8)return true
    keys.KeyA=player.x>x+4;keys.KeyD=player.x<x-4
    keys.KeyW=player.y>y+4;keys.KeyS=player.y<y-4
    zR=[];update(.033)
    keys.KeyA=keys.KeyD=keys.KeyW=keys.KeyS=false
   }
   throw Error('Blocked at '+player.x+','+player.y)
 },
 escort(){this.walk(Math.max(2060,engs[0].x),engs[0].y+60)}
}`,stationWindow)
const station=stationWindow.station
stationNodes.btnStart.onclick()
const {CARS,LOCO,STACK,DOORS}=station.info()
assert.equal(CARS.at(-1).t,'loco')
assert.ok(STACK>LOCO.x&&STACK<CARS.at(-1).x+CARS.at(-1).w)
assert.ok(DOORS.every(d=>CARS.some(c=>c.t==='box'&&d.x>c.x&&d.x<c.x+c.w)))
if(mode)stationEvents.keydown({code:'F8',preventDefault:stub})
else{
 station.lose();station.step(1)
 assert.equal(station.info().state,'over')
 stationNodes.btnRestartO.onclick()
 station.walk(1760,430);station.walk(1760,232);station.walk(2070,232)
 for(let i=0;i<150&&!station.info().missionDone;i++){station.escort();station.step(30)}
 assert.equal(station.info().workCount,6)
 station.walk(3300,232);station.walk(1650,232)
 station.walk(1650,274);station.walk(LOCO.x,LOCO.y)
}
station.step(30)
assert.ok(station.info().trainX>0)
station.step(500)
assert.equal(station.info().state,'win')
assert.equal(loop.campaign.current.id,'drive-pittsburgh')
stationNodes.leaveStation.onclick()
assert.equal(mounted.dataset.route,'drive-pittsburgh')
roadFrames.length=0
const night={...roadWindow,frameElement:mounted,location:{protocol:'about:'}}
night.window=night
runInNewContext(mounted.srcdoc.match(/<script>([\s\S]+?)<\/script>/)[1].replace('reset();renderBoards();fit();',
 'window.isMuted=()=>muted;window.finish=winGame;window.fail=()=>die("car");window.runRace=()=>{for(let i=0;i<9000&&state!=="over";i++)update(1/60)};window.key=boardKey;reset();renderBoards();fit();'),night)
checkRoadAudio(night)
assert.equal(night.key,'td_board_pittsburgh')
assert.match(nodes.routeLabel.textContent,/PITTSBURGH/)
advanceRoad()
if(mode)nodes.testFinish.click()
else{
 night.fail();advanceRoad()
 assert.equal(nodes.bIndy.hidden,true)
 assert.equal(loop.campaign.current.id,'drive-pittsburgh')
 nodes.bAgain.click()
 night.finish()
}
advanceRoad()
assert.equal(nodes.overTitle.textContent,'ПИТТСБУРГ')
if(mode){nodes.bAgain.click();nodes.overTitle.textContent='';night.runRace();assert.equal(nodes.overTitle.textContent,'ПИТТСБУРГ')}
assert.equal(nodes.bIndy.hidden,false)
assert.equal(loop.campaign.current.id,'drive-pittsburgh')
// A hosted drive must open the street even if the parent has an older handler.
let destination
night.location={protocol:'https:',replace:url=>destination=url}
nodes.bIndy.click()
assert.equal(destination,'rescue.html?v=09')
night.location={protocol:'about:'}
nodes.bIndy.click()
assert.equal(loop.campaign.current.id,'rescue')
assert.equal(mounted.dataset.route,'rescue')
const streetEls={},streetEvents={}
const streetWindow={...roadWindow,frameElement:mounted,
 addEventListener:(k,fn)=>streetEvents[k]=fn,
 document:{...roadWindow.document,getElementById:id=>streetEls[id]??={value:'Tommy',classList:stub,style:{},getContext:()=>stub,addEventListener:stub}}}
streetWindow.window=streetWindow
runInNewContext(mounted.srcdoc.match(/<script>([\s\S]+?)<\/script>/)[1]+`
window.testStreet={
 step(n){for(let i=0;i<n&&STATE==='play';i++)step(1/60);render(performance.now())},
 info:()=>({state:STATE,x:player.x,hp:player.hp,ammo:player.ammo,door:DOOR_X}),
 fire(){mouse.down=true;mouse.just=true},
 hit(){hurtPlayer(150)}
}`,streetWindow)
const street=streetWindow.testStreet
const pressStreet=code=>streetEvents.keydown({code,preventDefault:stub})
streetEls.btnStart.onclick()
pressStreet('Escape')
assert.equal(street.info().state,'pause')
streetEls.btnResume.onclick()
street.hit();street.step(90)
if(mode){
 assert.equal(street.info().hp,100)
 for(const i of [1,2,3]){
  pressStreet('Digit'+i);street.fire();street.step(120)
  assert.equal(street.info().ammo[i-1],Infinity)
 }
 pressStreet('F8');street.step(130)
 assert.equal(street.info().state,'end')
 streetEls.btnAgain.onclick()
}else{
 assert.equal(street.info().state,'end')
 assert.equal(loop.campaign.current.id,'rescue')
 streetEls.btnAgain.onclick()
 pressStreet('F8');street.step(5)
 assert.ok(street.info().x<300)
}
pressStreet('KeyD');pressStreet('Digit2');street.fire()
for(let n=0;n<40&&street.info().state==='play';n++){
 pressStreet('Space');street.step(60)
}
assert.ok(street.info().x>=street.info().door-14,JSON.stringify(street.info()))
assert.equal(street.info().state,'end')
assert.equal(loop.campaign.current.id,'apartments')
streetEls.enterBuilding.onclick()
assert.equal(mounted.dataset.route,'apartments')
function scene9(extra){
 const el={},events={}
 const w={...roadWindow,navigator:{},matchMedia:()=>({matches:false}),CanvasRenderingContext2D:class{},frameElement:mounted,localStorage,Image:class{},
 addEventListener:(k,fn)=>events[k]=fn,
 document:{...roadWindow.document,addEventListener:(k,fn)=>events[k]=fn,body:{classList:stub},getElementById:id=>el[id]??={children:Array.from({length:5},()=>({style:{},dataset:{}})),firstElementChild:{style:{}},value:'Tommy',blur:stub,style:{},classList:stub,getContext:()=>stub,addEventListener:stub}}}
 w.window=w
 runInNewContext(mounted.srcdoc.match(/<script>([\s\S]+?)<\/script>/)[1]+extra,w)
 return {el,events,test:w.test}
}
const building=scene9(`
window.test={
 run(n){for(let i=0;i<n;i++){if(state===ST.PLAY)update(1/60);else updateFxOnly(1/60)}render()},
 hurt(){hurt(999,{x:10,y:10})},
 walk(x){
  for(let i=0;i<1200&&state===ST.PLAY;i++){
   if(Math.abs(x-P.x)<6)break
   keys.KeyD=P.x<x;keys.KeyA=P.x>x
   if(P.hitWall&&P.grounded){P.jbuf=.12;jumpHeld=true}
   ZOM=[];update(1/60)
  }
  keys.KeyD=keys.KeyA=false
  if(Math.abs(x-P.x)>10&&state===ST.PLAY)throw Error('Blocked at '+[P.x,P.y,maxFloor,x])
 },
 status:()=>[state,maxFloor,P.x,P.y]
}`)
building.el.bstart.onclick()
building.test.run(5)
if(mode)building.events.keydown({code:'F8',preventDefault:stub})
else{
 building.test.hurt();building.test.run(90)
 assert.equal(building.el.escort.hidden,true)
 building.el.bagain.onclick()
 for(const x of [2938,36,2938,36,2850])building.test.walk(x)
}
building.test.run(100)
assert.equal(building.el.escort.hidden,false,JSON.stringify(building.test.status()))
building.el.escort.onclick()
assert.equal(mounted.dataset.route,'escort')
const convoy=scene9(`
window.test={
 step(n){for(let i=0;i<n;i++){
 if(state==='play')update(1/60)
 else if(state==='dying')updateDying(1/60)
 else if(state==='win'&&(winT-=1/60)<=0)showEnd(true)
 }render();if(fatalMsg)throw Error(fatalMsg)},
 travel(){
  for(let i=0;i<8000&&state==='play';i++){
   mouse.wx=player.x+300;mouse.wy=player.y
   keys.KeyW=player.x<11690&&player.y>724;keys.KeyS=player.x>=11690&&player.y<900;keys.KeyD=!keys.KeyW&&!keys.KeyS&&i%2===0
   zombies=[];update(1/60)
  }
  if(state!=='win')throw Error('Escort stalled '+[player,...allies].map(a=>[a.x,a.y]))
 },
 die(){damagePlayer(1000)},
 reach(){player.x=EXIT.x+160;player.y=900},
 join(){for(const a of allies){a.x=player.x-90;a.y=player.y}damageAlly(allies[2],1000)},
 status:()=>state
}`)
convoy.el.btnStart.onclick()
convoy.test.step(10)
if(mode)convoy.events.keydown({code:'F8',preventDefault:stub})
else{
 convoy.test.die();convoy.test.step(130)
 assert.equal(convoy.test.status(),'over')
 convoy.el.btnRestart.onclick()
 convoy.test.reach();convoy.test.step(5)
 assert.equal(convoy.test.status(),'play')
 convoy.el.btnRestartP.onclick()
 convoy.test.travel()
 convoy.test.step(140)
 assert.equal(JSON.parse(mounted.dataset.survivors).length,3)
 convoy.el.btnRestart.onclick()
 convoy.test.reach();convoy.test.join()
}
convoy.test.step(140)
assert.equal(convoy.test.status(),'over')
assert.equal(loop.campaign.current.id,'departure')
assert.equal(JSON.parse(mounted.dataset.survivors).length,mode?3:2)
assert.equal(convoy.el.boardTrain.hidden,false)
convoy.el.boardTrain.onclick()
assert.equal(mounted.dataset.route,'departure')
const roster=mounted.dataset.survivors
for(const [list,line] of [[null,/Я уж думал/],[[],/один/],[['ОХРАННИК 1'],/рассказала/],[['СЕНАТОР КРЕЙН'],/семьям/]]){
 if(list===null)delete mounted.dataset.survivors
 else mounted.dataset.survivors=JSON.stringify(list)
 const preview=scene9('')
 assert.match(preview.el.line.textContent,line)
 assert.equal(loop.campaign.current.id,'departure')
}
mounted.dataset.survivors=roster
const train=scene9('')
assert.match(train.el.party.textContent,mode?/2\/2/:/1\/2/)
if(mode)train.events.keydown({code:'F8',preventDefault:stub})
else{
 for(let i=0;i<4;i++)train.el.next.onclick()
 assert.equal(train.el.next.textContent,'ПО РУКАМ')
 train.el.next.onclick()
 assert.equal(train.el.speaker.textContent,'Томми')
 train.el.next.onclick()
}
assert.equal(loop.campaign.current.id,'newark')
assert.equal(train.el.count.textContent,'СТАНЦИЯ')
train.el.next.onclick()
assert.equal(mounted.dataset.route,'newark')
const nw=scene9(`
let tick=performance.now()
window.test={
 run(n,quiet=false){for(let i=0;i<n;i++){
   if(quiet)zombies=[]
   if(G.state==='playing'&&P.hp>0)update(.05)
   else loop(tick+=50)
 }draw()},
 info:()=>[G.state,G.saved,G.dead,G.wave,G.endPhase,P.hp,P.st],
 die(){P.hp=0},
 casualty(){spawnPassenger();passengers[0].state='dead';G.dead++;checkEnd()},
 board(){
  for(let i=0;i<200&&G.state==='playing';i++){
    keys.KeyD=P.x<BOARD_PT.x-5;keys.KeyW=P.y>BOARD_PT.y+5
    update(.033)
  }
  if(G.state!=='winAnim')throw Error('Boarding marker unreachable')
 },
 waiting(){return passengers.some(p=>p.state==='wait'||p.state==='board')},
 combat(){keys.ShiftLeft=keys.KeyD=keys.Space=true;for(let i=0;i<3;i++){switchW(i);this.run(30);if(dev&&P.mag[i]!==WPN[i].mag)throw Error('ammo')}keys.ShiftLeft=keys.KeyD=keys.Space=false}
}`)
nw.el.btnStart.onclick()
nw.test.combat()
nw.events.keydown({code:'Escape'})
assert.equal(nw.test.info()[0],'paused')
nw.el.btnResume.onclick()
if(mode){
 assert.equal(nw.test.info()[6],100)
 nw.events.keydown({code:'F8',preventDefault:stub})
 nw.test.run(80)
 assert.equal(mounted.dataset.boarded,'0')
}else{
 nw.test.die();nw.test.run(35)
 assert.equal(nw.el.arrive.hidden,true)
 assert.equal(nw.test.info()[0],'over')
 assert.equal(loop.campaign.current.id,'newark')
}
nw.el.btnRestartO.onclick()
if(!mode)nw.test.casualty()
nw.test.run(268,true)
assert.ok(nw.test.waiting())
assert.equal(nw.test.info()[1],0)
nw.test.run(3700,!mode)
assert.deepEqual([...nw.test.info()].slice(0,5),['playing',mode?20:19,mode?0:1,3,true])
nw.test.board();nw.test.run(85)
assert.equal(nw.test.info()[0],'over')
assert.equal(mounted.dataset.boarded,mode?'20':'19')
assert.equal(loop.campaign.current.id,'arrival')
assert.equal(nw.el.arrive.hidden,false)
nw.el.arrive.onclick()
assert.equal(mounted.dataset.route,'arrival')
const total=mounted.dataset.boarded
delete mounted.dataset.boarded
assert.match(scene9('').el.result.textContent,/МАНХЭТТЕН/)
mounted.dataset.boarded='0'
assert.match(scene9('').el.line.textContent,/перчатка/)
mounted.dataset.boarded=total
const ny=scene9('')
assert.match(ny.el.result.textContent,new RegExp(total+' / 20'))
if(mode)ny.events.keydown({code:'F8',preventDefault:stub})
else{
 ny.el.next.onclick()
 ny.el.next.onclick()
 assert.match(ny.el.line.textContent,/77-М/)
 ny.el.next.onclick()
 ny.el.next.onclick()
 assert.equal(loop.campaign.current.id,'arrival')
 ny.el.next.onclick()
}
assert.equal(loop.campaign.current.id,'chrysler')
assert.equal(ny.el.count.textContent,'ВЕСТИБЮЛЬ')
ny.el.next.onclick()
assert.equal(mounted.dataset.route,'chrysler')
const tower=scene9(`
window.test={
 step(n){while(n--&&state==='playing')update(1/60);render();syncHud();return state},
 jump(){jumpPressed();this.step(5);return [P.y<0,P.stam===STAM_MAX].join(',')},
 protect(){damagePlayer(150,0);landImpact(800);fireGun();return P.hp===100&&WPS[0].mag===30&&bullets.at(-1).dmg===9999},
 die(){P.dead=true;P.hp=0;endT=.1},
 land(){P.x=worldW/2;P.y=PENT_Y-10;P.vy=100;P.onGround=false;P.fallApex=null}
}`)
tower.el.bStart.onclick()
assert.equal(tower.test.step(3),'playing')
tower.events.keydown({code:'Escape',preventDefault:stub})
assert.equal(tower.test.step(1),'paused')
tower.el.bResume.onclick()
assert.equal(tower.test.jump(),'true,'+!!mode)
if(mode)assert.ok(tower.test.protect())
if(mode)tower.events.keydown({code:'F8',preventDefault:stub})
else{
 tower.test.die()
 assert.equal(tower.test.step(20),'over')
 tower.el.bRetry.onclick()
 tower.test.land()
}
assert.equal(tower.test.step(90),'win')
assert.equal(loop.campaign.current.id,'boss')
tower.el.enterBoss.onclick()
assert.equal(mounted.dataset.route,'boss')
const don=scene9(`
window.test={
 step(n){while(n--)update(STEP);render();return S.mode},
 hide(){document.hidden=true;mouse.down=true},
 status(){return [S.paused,!!keys.KeyD,mouse.down,S.t].join('/')},
 die(){hurtPlayer(150);return S.player.hp},
 wave(){
  hitBoss(400,'body',500,120);update(STEP)
  if(!S.wave.active||!S.enemies.some(e=>!e.dead))return 0
  for(const e of S.enemies)if(!e.dead)killEnemy(e)
  this.step(82)
  return S.boss.phase
 },
 beat(){hitBoss(9999,'body',500,120)},
 collapse(){for(const c of S.columns.slice(0,3))dmgColumn(c,c.hp,c.x,240)}
}`)
don.el.btnStart.onclick()
assert.equal(don.test.step(3),'play')
don.events.keydown({code:'KeyD'})
don.test.hide()
don.events.blur()
don.events.visibilitychange()
const frozen=don.test.status()
assert.match(frozen,/^true\/false\/false\//)
don.test.step(30)
assert.equal(don.test.status(),frozen)
don.el.btnResume.onclick()
don.events.visibilitychange()
assert.match(don.test.status(),/^true\//)
don.el.btnResume.onclick()
don.events.keydown({code:'Escape'})
don.el.btnResume.onclick()
if(mode){
 assert.equal(don.test.die(),100)
 don.events.keydown({code:'F8',preventDefault:stub})
}else{
 don.test.die()
 assert.equal(don.test.step(100),'over')
 assert.equal(loop.campaign.current.id,'boss')
 don.el.btnRetry.onclick()
 assert.equal(don.test.wave(),2)
 assert.equal(don.test.wave(),3)
 don.test.beat()
 assert.equal(don.test.step(1100),'win')
 assert.equal(don.el.winTitle.textContent,'ДОН ПОВЕРЖЕН')
}
assert.equal(loop.campaign.current.id,'port')
don.events.blur()
assert.equal(don.test.step(1),'win')
don.el.btnNext.onclick()
don.test.collapse()
assert.equal(don.test.step(1150),'win')
assert.equal(don.el.winTitle.textContent,'ДОМ ДОНА РУХНУЛ')
assert.equal(loop.campaign.current.id,'port')
don.el.port.onclick()
assert.equal(mounted.dataset.route,'port')
const dock=scene9(`
window.test={
 step(n){while(n--&&state==='playing')update(1/60);render();syncHUD(false);return state},
 voyage(n){while(n--&&state==='escape')voyage(.05);return state},
 fail(){timeGame=179.99;playerDead=true;player.hp=0},
 last(){timeGame=179.95;hordeFlags=[];spawnT=5},
 fire(){firing=true;shove()},
 protected(){return player.hp===100&&player.stamina===STAM_MAX&&player.weapons[0].mag===30}
}`)
dock.el.btnStart.onclick()
dock.el.btnPause.onclick()
assert.equal(dock.test.step(1),'paused')
dock.el.btnResume.onclick()
if(mode){
 dock.test.fire()
 assert.equal(dock.test.step(300),'playing')
 assert.ok(dock.test.protected())
 assert.equal(dock.test.step(10530),'playing')
 assert.ok(dock.test.protected())
 dock.events.keydown({code:'F8',preventDefault:stub})
}else{
 dock.test.fail()
 assert.equal(dock.test.step(90),'over')
 assert.equal(dock.el.embark.hidden,true)
 dock.el.embark.onclick()
 assert.equal(loop.campaign.current.id,'port')
 dock.el.btnRestart2.onclick()
 dock.test.last()
 dock.test.step(1)
 assert.equal(dock.el.timer.textContent,'0:01')
 assert.equal(dock.test.step(29),'playing')
 assert.equal(dock.el.timer.textContent,'0:00')
 assert.equal(dock.test.step(300),'over')
}
assert.equal(dock.el.stTime.textContent,'3:00')
assert.equal(loop.campaign.current.id,'escape')
assert.equal(dock.el.embark.hidden,false)
dock.el.embark.onclick()
assert.equal(dock.test.voyage(40),'escape')
if(mode)dock.el.finish.onclick()
assert.equal(dock.test.voyage(350),'credits')
assert.equal(dock.el.credits.hidden,false)
assert.equal(loop.campaign.current,null)
dock.el.home.onclick()
assert.equal(game.state,'menu')
assert.equal(frames.length,1)
const dialog=elements.get('missions')
dialog.showModal=()=>dialog.open=true
dialog.close=()=>dialog.open=false
function pick(id){
 elements.get('missionsBtn').onclick()
 assert.equal(dialog.open,true)
 elements.get('pick-'+id).onclick()
 assert.equal(dialog.open,false)
 assert.equal(loop.campaign.current.id,id)
}
elements.get('missionsBtn').onclick()
elements.get('closeMissions').onclick()
assert.equal(dialog.open,false)
for(const id of ['drive-indy','indy','drive-ohio','ohio','drive-pittsburgh','rescue','apartments','departure','newark','arrival','chrysler','boss','port']){
 pick(id)
 assert.equal(mounted.dataset.route,id)
 assert.equal(JSON.parse(mounted.dataset.loadout).weapons.length,3)
 assert.equal(mounted.name==='fallen-reich-dev',mode)
 frames.shift()(performance.now())
 assert.equal(frames.length,0)
 if(id==='indy'||id==='ohio'){
  const send=data=>receive({source:mounted.contentWindow,data})
  send(id==='indy'?'indy-cleared':'station-cleared')
  send(id==='indy'?'leave-indy':'leave-station')
  assert.equal(mounted.dataset.route,id==='indy'?'drive-ohio':'drive-pittsburgh')
 }
 receive({source:mounted.contentWindow,data:'indy-menu'})
 assert.equal(mounted,null)
 assert.equal(frames.length,1)
}
pick('alley')
assert.equal(game.mission,0)
elements.get('escBtn').onclick()
elements.get('menuBtn1').onclick()
if(mode){
  assert.deepEqual([...storage.keys()],['fallen-reich.dev'])
  toggle()
  assert.equal(elements.get('devMode').textContent,'ВЫКЛ')
  assert.equal(storage.get('fallen-reich.dev'),'off')
}
pick('bar')
console.log('PASS: all fifteen mission picks, onward routes, return to menu')
assert.equal(game.mission,1)
skip()
assert.equal(game.state,'playing')
combat.hurtPlayer(10)
assert.equal(game.player.hp,90)
const startAmmo=game.player.mags[0]
const startShots=game.shotsFired
mouse.down=true
for(let n=0;n<90;n++)loop.updatePlayer(1/60)
mouse.down=false
assert.equal(game.shotsFired-startShots,1)
assert.equal(game.player.mags[0],startAmmo-1)
combat.doDodge()
assert.ok(game.player.dashEnergy<game.player.maxDashEnergy)
const foe={hp:100,x:0,y:0}
combat.hitEnemy(foe,5)
assert.equal(foe.hp,95)
console.log('PASS: transitions, combat and direct bar',mode?'DEV + reset':'normal')
