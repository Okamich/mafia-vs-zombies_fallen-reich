import { registerHooks } from 'node:module'
import assert from 'node:assert/strict'
registerHooks({resolve(name, context, next) {
  return next(name.startsWith('.') && !name.endsWith('.ts') ? name+'.ts' : name, context)
}})
const blank = new Proxy(function(){return blank}, {get:(obj,key)=>key==='length'?0:key==='data'?[]:key==='width'?800:key==='height'?600:blank})
globalThis.window = globalThis
globalThis.addEventListener = ()=>{}
globalThis.document = {getElementById:()=>blank, createElement:()=>blank, querySelectorAll:()=>[]}
globalThis.Image = class {}
globalThis.requestAnimationFrame = ()=>{}
globalThis.innerWidth = 1024
globalThis.innerHeight = 768
const loop = await import('./src/game/gameLoop.ts')
const state = await import('./src/game/state.ts')
const combat = await import('./src/game/combat.ts')
const {enemyPool} = await import('./src/game/pools.ts')
const renderer = await import('./src/engine/renderer.ts')
renderer.prerenderMap()
loop.startGame()
assert.equal(state.state,'playing')
assert.equal(state.wave,1)
assert.equal(state.state,'playing')
combat.hurtPlayer(100)
assert.equal(state.state,'dying')
for(let i=1;i<=100 && state.state==="dying";i++) loop.frame(performance.now()+i*50)
assert.equal(state.state,'over')
loop.startGame()
assert.equal(state.player.hp,100)
loop.pauseGame()
assert.equal(state.state,"paused")
loop.resumeGame()
assert.equal(state.state,"playing")
let seen = new Set()
for(let i=0;i<10000 && state.state==='playing';i++){
  seen.add(state.wave)
  loop.update(1/60)
  for(const e of enemyPool) if(e.active&&!e.dead) combat.killEnemy(e)
}
assert.deepEqual([...seen],[1,2,3,4,5])
assert.equal(state.state,'victory')
loop.startGame()
assert.equal(state.wave,1)
assert.equal(state.state,'playing')
assert.equal(state.isVictory,false)
console.log('PASS: start, defeat, retry, five waves, victory, restart')
