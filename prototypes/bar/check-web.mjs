import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const dedicated=process.argv[2]==='dedicated'
const page=readFileSync(new URL(dedicated?'./transitions.html':'./dist/Millies-Bar.html',import.meta.url),'utf8')
const {imports}=JSON.parse(page.match(/<script type="importmap">(.+?)<\/script>/)[1])
globalThis.barArt=JSON.parse(page.match(/globalThis.barArt=(.+?)<\/script>/)[1])
registerHooks({resolve(name,ctx,next){return next(imports[name]||name,ctx)}})
const stub=new Proxy(function(){return stub},{get:(_,k)=>k==='length'?0:k==='data'?[]:k==='width'?800:k==='height'?600:stub})
const elements=new Map([...page.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,{style:{},getAttribute:stub,setAttribute:stub,appendChild:stub,dataset:{},querySelector:stub,classList:stub,getContext:()=>stub,children:[],querySelectorAll:()=>[],addEventListener:stub}]))
let frames=[]
Object.assign(globalThis,{window:globalThis,innerWidth:1024,innerHeight:768,addEventListener:stub,Image:class{},requestAnimationFrame:fn=>frames.push(fn),document:{addEventListener:stub,getElementById:id=>elements.get(id),createElement:()=>stub,querySelectorAll:()=>[]}})
const mode=dedicated?'bar':['bar','1'].includes(process.argv[2])?process.argv[2]:''
globalThis.location={search:dedicated?'':'?test='+mode}
document.documentElement={dataset:{transitions:page.match(/data-transitions="([^"]+)"/)?.[1]}}
const handlers={}
globalThis.addEventListener=(name,fn)=>{if(name==='keydown')(handlers[name]??=[]).push(fn)}
const skip=()=>handlers.keydown.forEach(fn=>fn({target:{tagName:'BODY'},code:'F8',preventDefault:stub}))
await import('bar/src/main.js')
const game=await import('bar/src/game/state.js')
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
loop.gameOver()
elements.get('againBtn').onclick()
assert.equal(game.mission,0)
assert.equal(game.player.hp,100)
const alley=await import('bar/src/game/alley.js')
const renderer=await import('bar/src/engine/renderer.js')
const advance=n=>{for(let i=0;i<n;i++)loop.update(1/60)}
if(mode){
  skip()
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
assert.equal(game.wave,mode==='bar'?5:1)
assert.equal(game.kills,0)
assert.ok(!keys.KeyD)
if(mode==='bar'){
  assert.equal(game.state,'victory')
  assert.equal(game.toSpawn,0)
  assert.ok(!enemyPool.some(e=>e.active))
  for(let i=0;i<60;i++)frames.shift()(performance.now()+16*i)
  assert.ok(!enemyPool.some(e=>e.active))
  assert.equal(game.kills,0)
}else if(mode==='1'){
  loop.pauseGame()
  skip()
  assert.equal(game.kills,0)
}else for(let i=0;i<10000&&game.state==='playing';i++){
  loop.update(1/60)
  for(const enemy of enemyPool)if(enemy.active&&!enemy.dead)combat.killEnemy(enemy)
}
assert.equal(game.state,'victory')
let mounted,receive
document.body={appendChild:f=>mounted=f}
document.createElement=()=>({style:{},remove(){mounted=null}})
globalThis.addEventListener=(name,fn)=>{if(name==='message')receive=fn}
globalThis.removeEventListener=()=>{}
elements.get('driveBtn').onclick()
assert.equal(loop.campaign.current.id,'drive-indy')
assert.ok(mounted.srcdoc.includes('INDIANAPOLIS'))
frames.shift()(performance.now())
assert.equal(frames.length,0)
const {runInNewContext}=await import('node:vm')
const roadFrames=[],roadEvents={},nodes={}
const roadWindow={name:mounted.name,setTimeout:stub,parent:{postMessage:data=>receive({source:mounted.contentWindow,data})},
  addEventListener:(name,fn)=>roadEvents[name]=fn,
  performance,innerWidth:1024,innerHeight:768,
  requestAnimationFrame:fn=>roadFrames.push(fn),
  document:{addEventListener:stub,createElement:()=>({getContext:()=>stub}),
    getElementById:id=>nodes[id]??={style:{},classList:stub,getContext:()=>stub,addEventListener:(k,fn)=>nodes[id][k]=fn}}}
roadWindow.window=roadWindow
runInNewContext(mounted.srcdoc.match(/<script>([\s\S]+?)<\/script>/)[1],roadWindow,{timeout:3000})
for(let i=0;i<90;i++)roadFrames.shift()(performance.now()+i*16)
assert.ok(!nodes.dbg?.textContent,nodes.dbg?.textContent)
roadEvents.keydown({code:'F8',preventDefault:stub})
if(mode){
  for(let i=90;i<210;i++)roadFrames.shift()(performance.now()+i*16)
  assert.equal(loop.campaign.current.id,'indy')
  nodes.bMenu2.click()
}else{
  roadEvents.keydown({code:'Escape'})
  nodes.bMenuP.click()
}
assert.equal(game.state,'menu')
assert.equal(frames.length,1)
elements.get('directBar').onclick()
assert.equal(game.mission,1)
if(mode==='bar'){
  assert.equal(game.state,'victory')
  assert.ok(!enemyPool.some(e=>e.active))
}else advance(60)
assert.equal(game.state,mode==='bar'?'victory':'playing')
console.log('PASS: transitions and direct bar',mode||'normal')
