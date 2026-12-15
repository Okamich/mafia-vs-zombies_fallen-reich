import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const page=readFileSync(new URL('./dist/Millies-Bar.html',import.meta.url),'utf8')
const {imports}=JSON.parse(page.match(/<script type="importmap">(.+?)<\/script>/)[1])
globalThis.barArt=JSON.parse(page.match(/globalThis.barArt=(.+?)<\/script>/)[1])
registerHooks({resolve(name,ctx,next){return next(imports[name]||name,ctx)}})
const stub=new Proxy(function(){return stub},{get:(_,k)=>k==='length'?0:k==='data'?[]:k==='width'?800:k==='height'?600:stub})
const elements=new Map([...page.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,{style:{},getAttribute:stub,setAttribute:stub,appendChild:stub,dataset:{},querySelector:stub,classList:stub,getContext:()=>stub,children:[],querySelectorAll:()=>[],addEventListener:stub}]))
let frames=[]
Object.assign(globalThis,{window:globalThis,innerWidth:1024,innerHeight:768,addEventListener:stub,Image:class{},requestAnimationFrame:fn=>frames.push(fn),document:{addEventListener:stub,getElementById:id=>elements.get(id),createElement:()=>stub,querySelectorAll:()=>[]}})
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
for(let i=0;i<279;i++)loop.update(1/60)
assert.equal(enemyPool.filter(e=>e.active).length,2)
mouse.x=270;mouse.y=384
for(let i=0;i<240&&game.kills<2;i++){
  mouse.down=i%18<9
  loop.update(1/60)
}
assert.ok(game.kills>=2,'tutorial targets: '+game.kills+' kills / '+game.shotsFired+' shots')
mouse.down=false
keys.KeyD=true
for(let i=0;i<180&&game.mission===0;i++)loop.update(1/60)
assert.equal(loop.campaign.current.id,'bar')
assert.equal(game.wave,1)
assert.equal(game.kills,0)
assert.equal(keys.KeyD,false)
for(let i=0;i<10000&&game.state==='playing';i++){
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
const roadWindow={setTimeout:stub,parent:{postMessage:data=>receive({source:mounted.contentWindow,data})},
  addEventListener:(name,fn)=>roadEvents[name]=fn,
  performance,innerWidth:1024,innerHeight:768,
  requestAnimationFrame:fn=>roadFrames.push(fn),
  document:{addEventListener:stub,createElement:()=>({getContext:()=>stub}),
    getElementById:id=>nodes[id]??={style:{},classList:stub,getContext:()=>stub,addEventListener:(k,fn)=>nodes[id][k]=fn}}}
roadWindow.window=roadWindow
runInNewContext(mounted.srcdoc.match(/<script>([\s\S]+?)<\/script>/)[1],roadWindow,{timeout:3000})
for(let i=0;i<90;i++)roadFrames.shift()(performance.now()+i*16)
assert.ok(!nodes.dbg?.textContent,nodes.dbg?.textContent)
roadEvents.keydown({code:'Escape'})
nodes.bMenuP.click()
assert.equal(game.state,'menu')
assert.equal(frames.length,1)
elements.get('directBar').onclick()
assert.equal(game.mission,1)
console.log('PASS: alley retry, aim and fire, exit, five simulated waves, driving frames, menu, direct bar')
